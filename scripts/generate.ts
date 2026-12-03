// Pre-generates the mannequins (front and back) and one photographed look per style and body.
// Uses the same prompts as the app. Skips files that exist, stops cleanly when the daily GPU quota runs out.
// Run: npx tsx scripts/generate.ts [engine=cf|hf] [only=bodies|looks|measure] [ids...]
// Credentials: ~/.cache/huggingface/token and ~/.config/fitcheck/cf.env, never in the repo.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import sharp from "sharp";
import catalog from "../src/data/catalog.json" with { type: "json" };
import { generate, QuotaError, type EngineId, type GenRequest } from "../src/lib/engine";
import { backPrompt, mannequinPrompt, ordered } from "../src/lib/prompts";
import { backSet, dressBack, dressFront, runner } from "../src/lib/tryon";
import type { Body, Item, Mannequin, Sex, Worn } from "../src/lib/types";

const token = readFileSync(resolve(homedir(), ".cache/huggingface/token"), "utf8").trim();
const env = Object.fromEntries(readFileSync(resolve(homedir(), ".config/fitcheck/cf.env"), "utf8").trim().split(/\s+/).map((l) => l.split("=")));
const cf = { account: env.CLOUDFLARE_ACCOUNT_ID, token: env.CLOUDFLARE_API_TOKEN };
const shrink = async (b: Blob, side: number) =>
  new Blob([await sharp(Buffer.from(await b.arrayBuffer())).resize(side - 1, side - 1, { fit: "inside" }).jpeg({ quality: 92 }).toBuffer()], { type: "image/jpeg" });
const OUT = resolve("public/gen");
for (const d of ["bodies", "looks"]) mkdirSync(resolve(OUT, d), { recursive: true });
const args = process.argv.slice(2);
const engine = (args.find((a) => a.startsWith("engine="))?.slice(7) ?? "cf") as EngineId;
const only = args.find((a) => a.startsWith("only="))?.slice(5);
const ids = args.filter((a) => !a.includes("="));
const want = (group: string, id: string) => (!only || only === group) && (!ids.length || ids.some((x) => id.startsWith(x)));

const items = new Map((catalog.items as Item[]).map((i) => [i.id, i]));
const mannequins = catalog.mannequins as Mannequin[];
const file = (p: string) => new Blob([readFileSync(p)], { type: "image/webp" });
const run = async (r: Omit<GenRequest, "token" | "cf" | "shrink">) => (await generate([engine], { ...r, token, cf, shrink })).blob;
const sizedUrl = (u: string) => (/cdn\.shopify\.com/.test(u) ? `${u}${u.includes("?") ? "&" : "?"}width=1024` : u);
async function fetchBlob(u: string) {
  const r = await fetch(sizedUrl(u), { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!r.ok) throw new Error(`${r.status} ${u}`);
  return r.blob();
}

async function save(blob: Blob, path: string, w: number, h: number) {
  const buf = Buffer.from(await blob.arrayBuffer());
  await sharp(buf).resize(w, h, { fit: "cover" }).webp({ quality: 86 }).toFile(path);
}

let made = 0;
async function job(path: string, make: () => Promise<Blob>, w: number, h: number) {
  if (existsSync(path)) return;
  const t = Date.now();
  const blob = await make();
  await save(blob, path, w, h);
  made++;
  console.log(`${path.split(/[\\/]/).slice(-2).join("/")}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}

/** Where the figure's head and feet are: the first and last rows that differ clearly from the background. */
async function measure(path: string) {
  const { data, info } = await sharp(path).greyscale().raw().toBuffer({ resolveWithObject: true });
  const bg = data[Math.floor(info.width / 2)]; // top-centre pixel is wall
  const rowHas = (y: number) => {
    let n = 0;
    for (let x = Math.floor(info.width * 0.2); x < info.width * 0.8; x++) if (Math.abs(data[y * info.width + x] - bg) > 28) n++;
    return n > info.width * 0.01;
  };
  let top = 0, bottom = info.height - 1;
  while (top < info.height && !rowHas(top)) top++;
  while (bottom > 0 && !rowHas(bottom)) bottom--;
  return { top: +(top / info.height).toFixed(3), bottom: +(bottom / info.height).toFixed(3) };
}

const DEFAULT: Record<Sex, Body> = { man: { sex: "man", height: 180, weight: 75 }, woman: { sex: "woman", height: 168, weight: 60 } };

try {
  for (const m of mannequins) {
    if (!want("bodies", m.id)) continue;
    const front = resolve(OUT, `bodies/${m.id}-front.webp`);
    await job(front, () => run({ prompt: () => mannequinPrompt(m.sex, m.build), seed: 21 }), 768, 1024);
    await job(resolve(OUT, `bodies/${m.id}-back.webp`), () => run({ prompt: (n) => backPrompt(n), images: [file(front)], seed: 21 }), 768, 1024);
  }
  // head and feet lines, for standing each mannequin to scale in the mirror
  if (!only || only === "bodies" || only === "measure") {
    const path = resolve("src/data/catalog.json");
    const cat = JSON.parse(readFileSync(path, "utf8"));
    for (const m of cat.mannequins) {
      const f = resolve(OUT, `bodies/${m.id}-front.webp`);
      if (existsSync(f)) Object.assign(m, await measure(f));
    }
    writeFileSync(path, JSON.stringify(cat, null, 1));
  }
  for (const s of catalog.styles) {
    for (const [sex, look] of Object.entries(s.looks) as [Sex, string[]][]) {
      if (!want("looks", `${s.id}-${sex}`)) continue;
      const m = mannequins.find((x) => x.sex === sex && x.build === "average")!;
      const outfit: Worn[] = ordered(look.map((id) => ({ item: items.get(id)! })));
      const front = resolve(OUT, `looks/${s.id}-${sex}-front.webp`);
      const dress = runner([engine], { token, cf, shrink });
      const pics = () => Promise.all(outfit.map((w) => fetchBlob(w.item.img)));
      await job(front, async () => (await dressFront(dress, [engine], file(resolve(OUT, `bodies/${m.id}-front.webp`)), outfit, await pics(), DEFAULT[sex], 11)).blob, 768, 1024);
      const set = backSet(outfit, [engine]);
      await job(resolve(OUT, `looks/${s.id}-${sex}-back.webp`), async () =>
        (await dressBack(dress, file(resolve(OUT, `bodies/${m.id}-back.webp`)), file(front), set, await Promise.all(set.map((w) => fetchBlob(w.item.img))), DEFAULT[sex], 11)).blob, 768, 1024);
    }
  }
  console.log(`done, ${made} new`);
} catch (e) {
  if (e instanceof QuotaError) console.log(`quota used up after ${made} new: ${e.message.slice(0, 200)}`);
  else throw e;
}
process.exit(0);
