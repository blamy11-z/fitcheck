// Fitcheck's only server code: forwards a try-on to FLUX.2 [klein] 4B on Workers AI.
// Keeps the Cloudflare credentials off the page, checks every request, and shares the free
// daily pool fairly: each visitor gets a few runs a day.
export interface Env {
  AI: Ai;
  LIMITS: KVNamespace;
  ALLOWED_ORIGINS: string;
  PER_IP_PER_DAY: string;
}

const MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const MAX_IMAGES = 4;
const MAX_IMAGE_BYTES = 1_500_000;

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get("Origin") ?? "";
    const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
    const ok = allowed.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin);
    const cors: Record<string, string> = ok
      ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Expose-Headers": "X-Runs-Left", Vary: "Origin" }
      : {};
    if (req.method === "OPTIONS") return new Response(null, { status: ok ? 204 : 403, headers: cors });
    const url = new URL(req.url);
    if (url.pathname === "/status") return Response.json({ ok: true, model: MODEL }, { headers: cors });
    if (url.pathname === "/fetch" && req.method === "GET") {
      if (!ok) return new Response("This origin may not use the Fitcheck engine.", { status: 403 });
      return fetchPiece(url, req, env, cors);
    }
    if (url.pathname !== "/generate" || req.method !== "POST") return new Response("Not found", { status: 404, headers: cors });
    if (!ok) return new Response("This origin may not use the Fitcheck engine.", { status: 403 });

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      return new Response("Send the request as multipart form data.", { status: 400, headers: cors });
    }
    const prompt = String(form.get("prompt") ?? "");
    if (!prompt || prompt.length > 4000) return new Response("The prompt is missing or too long.", { status: 400, headers: cors });
    const width = clamp(Number(form.get("width")) || 768, 256, 1024);
    const height = clamp(Number(form.get("height")) || 1024, 256, 1024);
    const out = new FormData();
    out.append("prompt", prompt);
    out.append("width", String(width));
    out.append("height", String(height));
    const seed = form.get("seed");
    if (seed) out.append("seed", String(Number(seed) | 0));
    for (let i = 0; i < MAX_IMAGES; i++) {
      const f = form.get(`input_image_${i}`);
      if (!f) break;
      if (typeof f === "string" || f.size > MAX_IMAGE_BYTES || !/^image\//.test(f.type))
        return new Response(`Picture ${i} is not an image under 1.5 MB.`, { status: 400, headers: cors });
      out.append(`input_image_${i}`, f);
    }

    // fair share of the free pool, per visitor per day
    const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
    const day = new Date().toISOString().slice(0, 10);
    const key = `${day}:${ip}`;
    const used = Number((await env.LIMITS.get(key)) ?? 0);
    const cap = Number(env.PER_IP_PER_DAY) || 20;
    if (used >= cap) return new Response(`You have used today's ${cap} free try-ons on this engine.`, { status: 429, headers: { ...cors, "X-Runs-Left": "0" } });

    let result: { image?: string } | undefined;
    // the provider's safety filter sometimes flags plain clothes (error 3030); a new seed usually passes
    for (let attempt = 0; ; attempt++) {
      try {
        const body = new Response(out);
        result = (await env.AI.run(MODEL as any, {
          multipart: { body: body.body!, contentType: body.headers.get("content-type")! },
        } as any)) as { image?: string };
        break;
      } catch (e) {
        const msg = String((e as Error).message ?? e);
        if (/3030|flagged/i.test(msg) && attempt < 2) {
          out.set("seed", String((Math.random() * 2 ** 31) | 0));
          continue;
        }
        if (/allocation|neurons|4006|limit/i.test(msg)) return new Response("Today's shared free pool is used up. It refills at midnight UTC.", { status: 429, headers: cors });
        if (/3030|flagged/i.test(msg)) return new Response("The model's safety filter refused this picture. Try another photo or piece.", { status: 422, headers: cors });
        return new Response(`The model failed: ${msg.slice(0, 200)}`, { status: 502, headers: cors });
      }
    }
    if (!result?.image) return new Response("The model returned no picture.", { status: 502, headers: cors });
    await env.LIMITS.put(key, String(used + 1), { expirationTtl: 60 * 60 * 26 });
    const bin = Uint8Array.from(atob(result.image), (c) => c.charCodeAt(0));
    return new Response(bin, { headers: { ...cors, "Content-Type": "image/jpeg", "Cache-Control": "no-store", "X-Runs-Left": String(cap - used - 1) } });
  },
};

/**
 * "Add a piece from a shop link": reads a product page and returns its title and main picture,
 * or with raw=1 returns the picture itself. Shops rarely allow this from a browser (CORS), so it runs here.
 */
async function fetchPiece(url: URL, req: Request, env: Env, cors: Record<string, string>): Promise<Response> {
  const target = url.searchParams.get("url") ?? "";
  let t: URL;
  try {
    t = new URL(target);
  } catch {
    return new Response("That doesn't look like a link.", { status: 400, headers: cors });
  }
  if (!/^https?:$/.test(t.protocol)) return new Response("Only web links work here.", { status: 400, headers: cors });

  const ip = req.headers.get("CF-Connecting-IP") ?? "unknown";
  const key = `fetch:${new Date().toISOString().slice(0, 10)}:${ip}`;
  const used = Number((await env.LIMITS.get(key)) ?? 0);
  if (used >= 60) return new Response("Too many links today.", { status: 429, headers: cors });
  await env.LIMITS.put(key, String(used + 1), { expirationTtl: 60 * 60 * 26 });

  const res = await fetch(t.toString(), {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,image/avif,image/webp,image/*;q=0.9,*/*;q=0.8",
      "Accept-Language": "en,*;q=0.5",
    },
    redirect: "follow",
  }).catch(() => null);
  if (!res || !res.ok) return new Response(`The shop didn't answer (${res?.status ?? "no response"}).`, { status: 502, headers: cors });
  const type = res.headers.get("content-type") ?? "";

  if (type.startsWith("image/")) {
    const len = Number(res.headers.get("content-length") ?? 0);
    if (len > 6_000_000) return new Response("That picture is too big.", { status: 413, headers: cors });
    if (url.searchParams.get("raw")) return new Response(res.body, { headers: { ...cors, "Content-Type": type, "Cache-Control": "no-store" } });
    return Response.json({ image: t.toString() }, { headers: cors });
  }
  if (!type.includes("html")) return new Response("That link is neither a page nor a picture.", { status: 415, headers: cors });

  const html = (await res.text()).slice(0, 1_500_000);
  const meta = (prop: string) =>
    html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']+)["']`, "i"))?.[1] ??
    html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${prop}["']`, "i"))?.[1];
  let image = meta("og:image:secure_url") ?? meta("og:image") ?? meta("twitter:image") ?? meta("twitter:image:src");
  if (!image) {
    // JSON-LD product data, used by most shop systems
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      const found = m[1].match(/"image"\s*:\s*(?:\[\s*)?(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"/);
      if (found) { image = found[1]; break; }
    }
  }
  const title = decode(meta("og:title") ?? html.match(/<title[^>]*>([^<]{1,200})<\/title>/i)?.[1] ?? "");
  if (!image) return Response.json({ title }, { headers: cors });
  return Response.json({ title, image: new URL(decode(image), t).toString() }, { headers: cors });
}

function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, Math.round(n / 16) * 16));
}
