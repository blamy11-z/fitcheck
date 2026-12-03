import { ENGINES, generate, type EngineId, type GenRequest } from "./engine";
import { tryOnBackPrompt, tryOnPrompt, type Subject } from "./prompts";
import type { Body, Worn } from "./types";

type Run = (r: GenRequest) => Promise<{ blob: Blob; engine: EngineId }>;
export const runner = (order: EngineId[], extra: Partial<GenRequest> = {}): Run => (r) => generate(order, { ...extra, ...r });

/**
 * Dresses the person from the skin out. An engine takes a few pictures at once, so a long outfit
 * goes on in more than one pass, each pass starting from the last result.
 */
export async function dressFront(run: Run, order: EngineId[], person: Blob, outfit: Worn[], pics: Blob[], body: Body | null, seed?: number, subject: Subject = "mannequin") {
  const per = Math.min(...order.map((e) => ENGINES[e].maxRefs)) - 1;
  let cur = person;
  let engine: EngineId = order[0];
  for (let i = 0; i < outfit.length; i += per) {
    const part = outfit.slice(i, i + per);
    const first = i === 0;
    const r = await run({
      prompt: (n) => tryOnPrompt(part, body, n, first, subject),
      images: [cur, ...pics.slice(i, i + per)],
      seed,
    });
    cur = r.blob;
    engine = r.engine;
  }
  return { blob: cur, engine };
}

/** The garments that show from behind, as many as the engines take next to two people. */
export function backSet(outfit: Worn[], order: EngineId[]): Worn[] {
  const room = Math.min(...order.map((e) => ENGINES[e].maxRefs)) - 2;
  return outfit.filter((w) => w.item.slot !== "shoes" && w.item.slot !== "extra").slice(-room);
}

export function dressBack(run: Run, back: Blob, front: Blob, set: Worn[], pics: Blob[], body: Body | null, seed?: number, subject: Subject = "mannequin") {
  return run({ prompt: (n) => tryOnBackPrompt(set, body, n, subject), images: [back, front, ...pics], seed });
}
