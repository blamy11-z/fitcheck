import { fitOf } from "./fit";
import { SLOT_ORDER, type Body, type Item, type Slot, type Worn } from "./types";

const STAGE =
  "plain light grey seamless studio background, soft even studio lighting, entire body visible from head to feet with a little space above the head, photorealistic";
const BASE_OUTFIT = "wearing a plain fitted white crew-neck t-shirt, plain grey sweatpants and white socks, no shoes";

/**
 * Pictures are referred to by number. FLUX 3 on Hugging Face counts from 1, Workers AI counts from 0,
 * so every prompt that names pictures takes the number of the first one.
 */
export type First = 0 | 1;

/** Words for a body, for generating a model of the user. */
export function describeBody(b: Body): string {
  const bmi = b.weight / (b.height / 100) ** 2;
  const build =
    bmi < 18.5 ? "very slim, thin build" :
    bmi < 21.5 ? "slim build" :
    bmi < 25 ? (b.sex === "man" ? "average athletic build" : "average build") :
    bmi < 28 ? (b.sex === "man" ? "solid, stocky build with a little belly" : "curvy, full-figured build") :
    bmi < 32 ? "heavy-set, plus-size build with a round belly" :
    "large plus-size build with a big round belly";
  const tall =
    b.height >= (b.sex === "man" ? 188 : 176) ? "tall, long-legged" :
    b.height <= (b.sex === "man" ? 168 : 157) ? "short" : "";
  return [
    `a ${b.age} year old ${b.sex}`,
    `${b.height} cm tall`,
    [tall, build].filter(Boolean).join(", "),
    `${b.skin} skin`,
    b.hair,
  ].join(", ");
}

export function avatarPrompt(desc: string): string {
  return `Full body studio fashion photo of ${desc}, standing straight and facing the camera, arms relaxed at the sides, feet hip-width apart, ${BASE_OUTFIT}, ${STAGE}`;
}

export function backPrompt(n: First = 1): string {
  return `Show the exact same person from image ${n} seen from directly behind: back view, same body shape, same hair, same clothes, same standing pose with arms relaxed at the sides, same background and lighting. ${STAGE}`;
}

const VIEW: Record<Item["kind"], string> = {
  top: "front view, laid flat and neatly arranged, flat lay photo from directly above",
  outer: "front view, laid flat and neatly arranged, flat lay photo from directly above",
  bottom: "front view, laid flat",
  shoes: "three-quarter side view of the pair",
  acc: "front view",
};

export function itemPrompt(item: Pick<Item, "desc" | "kind">): string {
  return `Product photo of ${item.desc}, ${VIEW[item.kind]}, isolated on a plain pure white background, soft even studio light, e-commerce catalog style, no person, no text, no logo`;
}

const ROLE: Record<Slot, string> = {
  top: "as the base layer on the upper body",
  mid: "over the top",
  outer: "as the outer layer, worn open",
  bottom: "on the lower body, replacing the current trousers",
  shoes: "on the feet",
  extra: "",
};

function wornLine(w: Worn, imageNo: number, body: Body | null): string {
  const it = w.item;
  let role = ROLE[it.slot];
  if (it.slot === "extra") role = /bag|tote|pouch/.test(it.desc) ? "carried" : "worn";
  if (it.slot === "outer" && /vest|gilet/.test(it.desc)) role = "as the outer layer";
  const fit = body ? fitOf(body, it, w.size) : null;
  const fitWords = fit ? `, fit: ${fit.prompt}` : it.fit === "oversized" ? ", fit: oversized" : "";
  return `- ${it.desc} from image ${imageNo}, ${role}${fitWords}`;
}

/** Orders an outfit from the skin out, the way it is put on. */
export function ordered(outfit: Worn[]): Worn[] {
  return [...outfit].sort((a, b) => SLOT_ORDER.indexOf(a.item.slot) - SLOT_ORDER.indexOf(b.item.slot));
}

/**
 * The try-on instruction. The first picture is the person, then the garments in the order given.
 * `body` adds fit words from the chosen sizes.
 */
export function tryOnPrompt(outfit: Worn[], body: Body | null, n: First = 1, firstPass = true): string {
  const lines = outfit.map((w, i) => wornLine(w, n + 1 + i, body));
  const hasTop = outfit.some((w) => w.item.slot === "top" || w.item.slot === "mid");
  // later passes add pieces on top of a dressed person: everything else stays as it is
  const keep = !firstPass ? "\nKeep everything else they wear exactly as it is." : hasTop ? "" : "\nKeep the white t-shirt under any jacket.";
  return (
    `Dress the exact person from image ${n} in these clothes, replacing what they wear:\n${lines.join("\n")}${keep}\n` +
    `Copy every garment's colour, fabric, print, length and details exactly from its photo. ` +
    `Keep the person's face, hair, skin tone, body shape and proportions, pose, the background and the lighting exactly as in image ${n}. ` +
    `Full body photo from head to feet, photorealistic.`
  );
}

/** Back view of an outfit: first the person from behind, then the front result, then garments. */
export function tryOnBackPrompt(outfit: Worn[], body: Body | null, n: First = 1): string {
  const lines = outfit.map((w, i) => wornLine(w, n + 2 + i, body));
  return (
    `Image ${n} shows a person from behind. Image ${n + 1} shows the same person from the front in an outfit. ` +
    `Dress the person in image ${n} in exactly the same outfit as in image ${n + 1}, seen from behind:\n${lines.join("\n")}\n` +
    `Same garments, colours, fabrics, lengths and fit as image ${n + 1}. Where the back of a garment is not shown, keep it plain and consistent with its front. ` +
    `Keep the back view, hair, body shape, pose, background and lighting of image ${n}. Full body photo from head to feet, photorealistic.`
  );
}
