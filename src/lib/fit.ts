import { SIZES, type Body, type Cut, type Item, type Size } from "./types";

/**
 * Rough body measurements from height and weight, used when the user has not measured.
 * Linear fits to typical adult proportions; good to about one size.
 */
export function estimate(b: Body): { chest: number; waist: number; hips: number } {
  const w = b.weight;
  const h = b.height;
  const tall = (h - 175) * 0.08; // taller people of the same weight are a little narrower
  if (b.sex === "man") {
    return { chest: round(50 + 0.62 * w - tall), waist: round(35 + 0.62 * w - tall), hips: round(50 + 0.6 * w - tall) };
  }
  return { chest: round(52 + 0.62 * w - tall), waist: round(27 + 0.65 * w - tall), hips: round(55 + 0.62 * w - tall) };
}

export function measures(b: Body) {
  const e = estimate(b);
  return { chest: b.chest || e.chest, waist: b.waist || e.waist, hips: b.hips || e.hips };
}

// Upper bounds (cm) of each size, XS..XXL: chest and waist from typical EU/US letter charts,
// height from the "fits height" column most brands print (Nike, Uniqlo, adidas, H&M).
const CHART = {
  man: { chest: [88, 95, 102, 110, 118, 126], waist: [72, 78, 85, 93, 101, 109], height: [167, 173, 179, 185, 193, 199] },
  woman: { chest: [82, 87, 93, 99, 106, 113], waist: [64, 69, 75, 81, 88, 95], height: [160, 166, 172, 178, 184, 190] },
};

function sizeFor(bounds: number[], cm: number): number {
  const i = bounds.findIndex((max) => cm < max);
  return i === -1 ? bounds.length - 1 : i;
}

/** The size that matches the body for this kind of garment, or null for shoes and accessories. */
export function recommend(b: Body, item: Item): Size | null {
  const m = measures(b);
  const c = CHART[b.sex];
  // a size must be wide enough for the chest and long enough for the body: the larger of the two wins
  const byHeight = sizeFor(c.height, b.height);
  if (item.kind === "top" || item.kind === "outer") return SIZES[Math.max(sizeFor(c.chest, m.chest), byHeight)];
  if (item.kind === "bottom") {
    // hips decide for skirts and slim cuts as often as the waist does; leg length allows one size less
    const byWaist = sizeFor(c.waist, m.waist);
    const byHips = b.sex === "woman" ? sizeFor([89, 94, 100, 106, 113, 120], m.hips) : byWaist;
    return SIZES[Math.max(byWaist, byHips, byHeight - 1)];
  }
  return null;
}

const EASE: Record<Cut, number> = { slim: 0, regular: 1, relaxed: 2, oversized: 3 };

/**
 * How the garment will sit: the cut the maker intended, shifted by every size up or down.
 * Returns a level (below 0 = too tight, 4+ = far too big) and words for the image model and the user.
 */
export function fitOf(b: Body, item: Item, size?: Size) {
  const rec = recommend(b, item);
  if (!rec) return null;
  const chosen = size ?? rec;
  const diff = SIZES.indexOf(chosen) - SIZES.indexOf(rec);
  const level = EASE[item.fit] + diff;
  const legs = item.kind === "bottom";
  const words = legs ? BOTTOM_WORDS : TOP_WORDS;
  const w = words[Math.max(-1, Math.min(4, level)) + 1];
  return { recommended: rec, chosen, diff, level, ...w };
}

const TOP_WORDS = [
  { label: "Too tight", prompt: "a size too small: tight, fabric pulling across the chest and shoulders, sleeves a little short" },
  { label: "Close fit", prompt: "close to the body" },
  { label: "True to size", prompt: "true to size, neither tight nor loose" },
  { label: "Relaxed", prompt: "relaxed and a little loose" },
  { label: "Oversized", prompt: "oversized and roomy, with dropped shoulders" },
  { label: "Far too big", prompt: "far too big: shoulders hang off, sleeves cover the hands, the hem is very long" },
];
const BOTTOM_WORDS = [
  { label: "Too tight", prompt: "a size too small: tight on the thighs and hips, waist straining" },
  { label: "Close fit", prompt: "close to the legs" },
  { label: "True to size", prompt: "true to size" },
  { label: "Relaxed", prompt: "relaxed, with some room in the legs" },
  { label: "Baggy", prompt: "baggy and wide, stacking a little at the ankle" },
  { label: "Far too big", prompt: "far too big: slipping on the waist, pooling over the shoes" },
];

function round(n: number) {
  return Math.round(n);
}
