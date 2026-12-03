// Pre-generates the catalog: model bodies (front and back), product photos and one look per style.
// Uses the same prompts as the app. Skips files that exist, stops cleanly when the daily GPU quota runs out.
// Run: npx tsx scripts/generate.ts [engine=cf|hf] [only=items|avatars|looks] [ids...]
// Credentials: ~/.cache/huggingface/token and ~/.config/fitcheck/cf.env, never in the repo.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import sharp from "sharp";
import catalog from "../src/data/catalog.json" with { type: "json" };
import { generate, QuotaError, type EngineId, type GenRequest } from "../src/lib/engine";
import { avatarPrompt, backPrompt, itemPrompt, ordered } from "../src/lib/prompts";
import { backSet, dressBack, dressFront, runner } from "../src/lib/tryon";
import type { Body, Item, Preset, Worn } from "../src/lib/types";

const token = readFileSync(resolve(homedir(), ".cache/huggingface/token"), "utf8").trim();
const env = Object.fromEntries(readFileSync(resolve(homedir(), ".config/fitcheck/cf.env"), "utf8").trim().split(/\s+/).map((l) => l.split("=")));
const cf = { account: env.CLOUDFLARE_ACCOUNT_ID, token: env.CLOUDFLARE_API_TOKEN };
const shrink = async (b: Blob, side: number) =>
  new Blob([await sharp(Buffer.from(await b.arrayBuffer())).resize(side - 1, side - 1, { fit: "inside" }).jpeg({ quality: 92 }).toBuffer()], { type: "image/jpeg" });
const OUT = resolve("public/gen");
for (const d of ["avatars", "items", "looks"]) mkdirSync(resolve(OUT, d), { recursive: true });
const args = process.argv.slice(2);
const engine = (args.find((a) => a.startsWith("engine="))?.slice(7) ?? "cf") as EngineId;
const only = args.find((a) => a.startsWith("only="))?.slice(5);
const ids = args.filter((a) => !a.includes("="));
const want = (group: string, id: string) => (!only || only === group) && (!ids.length || ids.includes(id));

const items = new Map((catalog.items as Item[]).map((i) => [i.id, i]));
const presets = catalog.avatars as Preset[];
const file = (p: string) => new Blob([readFileSync(p)], { type: "image/webp" });
const run = async (r: Omit<GenRequest, "token" | "cf" | "shrink">) => (await generate([engine], { ...r, token, cf, shrink })).blob;

async function save(blob: Blob, path: string, w: number, h: number) {
  const buf = Buffer.from(await blob.arrayBuffer());
  await sharp(buf).resize(w, h, { fit: "cover" }).webp({ quality: 86 }).toFile(path);
}

let made = 0;
async function job(path: string, run: () => Promise<Blob>, w: number, h: number) {
  if (existsSync(path)) return;
  const t = Date.now();
  const blob = await run();
  await save(blob, path, w, h);
  made++;
  console.log(`${path.split(/[\/]/).slice(-2).join("/")}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
}

function presetBody(p: Preset): Body {
  return { sex: p.sex, height: p.height, weight: p.weight, age: 22, skin: "", hair: "" };
}

try {
  for (const p of presets) {
    if (!want("avatars", p.id)) continue;
    const front = resolve(OUT, `avatars/${p.id}-front.webp`);
    await job(front, () => run({ prompt: () => avatarPrompt(p.desc), seed: 7 }), 768, 1024);
    await job(resolve(OUT, `avatars/${p.id}-back.webp`), () => run({ prompt: (n) => backPrompt(n), images: [file(front)], seed: 7 }), 768, 1024);
  }
  for (const it of items.values()) {
    if (!want("items", it.id)) continue;
    await job(resolve(OUT, `items/${it.id}.webp`), () => run({ prompt: () => itemPrompt(it), width: 640, height: 640, seed: 3 }), 640, 640);
  }
  for (const s of catalog.styles) {
    if (!want("looks", s.id)) continue;
    const p = presets.find((x) => x.id === s.avatar)!;
    const outfit: Worn[] = ordered(s.look.map((id) => ({ item: items.get(id)! })));
    const pics = outfit.map((w) => file(resolve(OUT, `items/${w.item.id}.webp`)));
    const front = resolve(OUT, `looks/${s.id}-front.webp`);
    const dress = runner([engine], { token, cf, shrink });
    await job(front, async () => (await dressFront(dress, [engine], file(resolve(OUT, `avatars/${p.id}-front.webp`)), outfit, pics, presetBody(p), 11)).blob, 768, 1024);
    const set = backSet(outfit, [engine]);
    await job(resolve(OUT, `looks/${s.id}-back.webp`), async () =>
      (await dressBack(dress, file(resolve(OUT, `avatars/${p.id}-back.webp`)), file(front), set, set.map((w) => file(resolve(OUT, `items/${w.item.id}.webp`))), presetBody(p), 11)).blob, 768, 1024);
  }
  console.log(`done, ${made} new`);
} catch (e) {
  if (e instanceof QuotaError) console.log(`quota used up after ${made} new: ${e.message}`);
  else throw e;
}
process.exit(0);
