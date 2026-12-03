// Talks to the image models. Two free ways to run FLUX [klein] by Black Forest Labs:
//  - hf: FLUX 3 [klein] on a Hugging Face ZeroGPU Space. Best quality. Every visitor uses their
//        own daily GPU allowance (a few runs without an account, more when signed in).
//  - cf: FLUX.2 [klein] 4B on Cloudflare Workers AI, through our small Worker. Fast, shared free pool.
import { Client, handle_file } from "@gradio/client";
import type { First } from "./prompts";

export type EngineId = "hf" | "cf";

export const ENGINES: Record<EngineId, { name: string; first: First; maxRefs: number; refSide: number }> = {
  hf: { name: "FLUX 3 [klein] on Hugging Face", first: 1, maxRefs: 5, refSide: 1024 },
  cf: { name: "FLUX.2 [klein] 4B on Cloudflare", first: 0, maxRefs: 4, refSide: 512 },
};

export const SPACE = "black-forest-labs/flux-3-image-klein";
export const WORKER = (import.meta.env?.VITE_WORKER_URL as string | undefined) ?? "";

/** The free allowance ran out. `engine` says which one. */
export class QuotaError extends Error {
  constructor(public engine: EngineId, public signedIn: boolean, message: string) {
    super(message);
  }
}

/** The engine didn't answer in time or is down: worth trying the next one. */
export class BusyError extends Error {
  constructor(public engine: EngineId, message: string) {
    super(message);
  }
}

/** How long to wait for one picture before trying the next engine. */
const TIMEOUT = { hf: 150_000, cf: 60_000 };

function withTimeout<T>(engine: EngineId, p: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new BusyError(engine, `${ENGINES[engine].name} took too long`)), TIMEOUT[engine]);
    p.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)));
  });
}

export interface GenRequest {
  /** The prompt, given the number of the first picture for this engine. */
  prompt: (first: First) => string;
  images?: Blob[];
  width?: number;
  height?: number;
  seed?: number;
  /** Hugging Face token of the signed-in visitor. */
  token?: string;
  /** Workers AI credentials, only for the build script; the site goes through the Worker. */
  cf?: { account: string; token: string };
  /** Downscales a picture to fit a square of `side` pixels. The browser default uses a canvas. */
  shrink?: (b: Blob, side: number) => Promise<Blob>;
  /** Told how many try-ons the shared pool has left for this visitor today. */
  onLeft?: (n: number) => void;
}

let conn: { token?: string; client: Promise<Client> } | null = null;
function space(token?: string) {
  if (!conn || conn.token !== token) {
    const c = Client.connect(SPACE, token ? { token: token as `hf_${string}` } : {});
    c.catch(() => (conn = null));
    conn = { token, client: c };
  }
  return conn.client;
}

function asFile(b: Blob, i: number): File {
  const type = b.type && b.type.startsWith("image/") ? b.type : "image/jpeg";
  return new File([b], `image-${i}.${type.split("/")[1]}`, { type });
}

async function runHF(r: GenRequest): Promise<Blob> {
  const app = await space(r.token);
  const input_images = (r.images ?? []).map((b, i) => ({ image: handle_file(asFile(b, i)), caption: null }));
  let result;
  try {
    result = await app.predict("/generate", {
      prompt: r.prompt(ENGINES.hf.first),
      input_images,
      mode_choice: "Distilled (16 steps)",
      seed: r.seed ?? Math.floor(Math.random() * 2 ** 31),
      randomize_seed: false,
      width: r.width ?? 768,
      height: r.height ?? 1024,
      num_inference_steps: 16,
      guidance_scale: 1,
      prompt_upsampling: false,
    });
  } catch (e: any) {
    const msg = String(e?.message ?? e);
    if (/quota|runs limit|exceeded|GPU duration/i.test(msg)) throw new QuotaError("hf", !!r.token, msg);
    throw new Error(msg);
  }
  const out = (result.data as any[])[0];
  const url: string = typeof out === "string" ? out : out?.url;
  if (!url) throw new Error("the model returned no picture");
  const res = await fetch(url, { headers: r.token ? { Authorization: `Bearer ${r.token}` } : {} });
  if (!res.ok) throw new Error(`could not download the picture (${res.status})`);
  return res.blob();
}

async function runCF(r: GenRequest): Promise<Blob> {
  const shrink = r.shrink ?? shrinkInBrowser;
  const form = new FormData();
  form.append("prompt", r.prompt(ENGINES.cf.first));
  form.append("width", String(r.width ?? 768));
  form.append("height", String(r.height ?? 1024));
  if (r.seed !== undefined) form.append("seed", String(r.seed));
  const imgs = r.images ?? [];
  for (let i = 0; i < imgs.length; i++) form.append(`input_image_${i}`, asFile(await shrink(imgs[i], ENGINES.cf.refSide), i));

  const direct = r.cf;
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    res = await fetch(
      direct ? `https://api.cloudflare.com/client/v4/accounts/${direct.account}/ai/run/@cf/black-forest-labs/flux-2-klein-4b` : `${WORKER}/generate`,
      { method: "POST", body: form, headers: direct ? { Authorization: `Bearer ${direct.token}` } : {} },
    );
    // the Worker retries flagged outputs itself; the direct API needs it here
    if (!direct || res.ok || attempt >= 2) break;
    const text = await res.clone().text();
    if (!/3030|flagged/i.test(text)) break;
    form.set("seed", String(Math.floor(Math.random() * 2 ** 31)));
  }
  if (!res.ok) {
    const text = await res.text();
    if (res.status === 422) throw new Error("the model's safety filter refused this picture; try another photo or piece");
    // Workers AI answers 429, or 4xx with "daily free allocation" / code 4006, once the day's neurons are spent
    if (res.status === 429 || /allocation|neurons|4006|quota/i.test(text)) throw new QuotaError("cf", false, text);
    throw new Error(`${res.status} ${text.slice(0, 200)}`);
  }
  const left = res.headers.get("X-Runs-Left");
  if (left !== null) r.onLeft?.(Number(left));
  if (direct) {
    const j = await res.json();
    if (!j.success || !j.result?.image) throw new Error(JSON.stringify(j.errors ?? j).slice(0, 200));
    const bin = Uint8Array.from(atob(j.result.image), (c) => c.charCodeAt(0));
    return new Blob([bin], { type: "image/jpeg" });
  }
  return res.blob();
}

/** One generation on one engine. */
export function generateOn(engine: EngineId, r: GenRequest): Promise<Blob> {
  return withTimeout(engine, engine === "hf" ? runHF(r) : runCF(r));
}

/**
 * Tries the engines in order and falls through to the next when one's free allowance is used up.
 * Returns the picture and the engine that made it.
 */
export async function generate(order: EngineId[], r: GenRequest): Promise<{ blob: Blob; engine: EngineId }> {
  let last: unknown;
  for (const e of order) {
    if (e === "cf" && !WORKER && !r.cf) continue;
    try {
      return { blob: await generateOn(e, r), engine: e };
    } catch (err) {
      last = err;
      if (!(err instanceof QuotaError) && !(err instanceof BusyError)) throw err;
      // a connection that hung is not reused
      if (err instanceof BusyError && e === "hf") conn = null;
    }
  }
  // if any engine was only busy, say so rather than "out of free runs"
  throw last ?? new Error("no engine available");
}

async function shrinkInBrowser(b: Blob, side: number): Promise<Blob> {
  const bmp = await createImageBitmap(b);
  const s = Math.min(1, (side - 1) / Math.max(bmp.width, bmp.height));
  if (s === 1 && b.type === "image/jpeg") return b;
  const c = new OffscreenCanvas(Math.round(bmp.width * s), Math.round(bmp.height * s));
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.convertToBlob({ type: "image/jpeg", quality: 0.92 });
}
