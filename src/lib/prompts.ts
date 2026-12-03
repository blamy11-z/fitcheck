import { fitOf } from "./fit";
import { SLOT_ORDER, type Body, type Build, type Sex, type Slot, type Worn } from "./types";

const STAGE =
  "plain very light grey seamless studio background, soft even studio lighting, the entire figure visible from the top of the head to the feet with clear space above the head and below the feet, photorealistic";

/**
 * Pictures are referred to by number. FLUX 3 on Hugging Face counts from 1, Workers AI counts from 0,
 * so every prompt that names pictures takes the number of the first one.
 */
export type First = 0 | 1;

/** Who stands in the mirror: one of our mannequins, or the user's own photo. */
export type Subject = "mannequin" | "person";

const BUILD_WORDS: Record<Sex, Record<Build, string>> = {
  man: {
    slim: "slim, narrow-shouldered male build with thin arms and legs",
    average: "average male build with medium shoulders",
    solid: "solid, stocky male build with broad shoulders, a thick waist and a slight belly",
    heavy: "heavy plus-size male build with a big round belly, wide hips and thick arms and legs",
  },
  woman: {
    slim: "slim, petite female build with narrow hips",
    average: "average female build",
    solid: "curvy female build with full hips, full thighs and a soft waist",
    heavy: "plus-size female build with a full round belly, wide hips and full arms and thighs",
  },
};

/** A shop mannequin with a body like the user's, for the build script. */
export function mannequinPrompt(sex: Sex, build: Build): string {
  const under = sex === "man" ? "plain fitted dark grey boxer briefs" : "a plain fitted dark grey sports bra and plain fitted dark grey briefs";
  return (
    `Full body studio photo of a realistic life-size shop display mannequin with a ${BUILD_WORDS[sex][build]}. ` +
    `The mannequin is smooth matte light grey all over, with a smooth featureless egg-shaped head: no face, no eyes, no hair. ` +
    `It stands straight facing the camera, arms relaxed at the sides slightly away from the body, feet hip-width apart, no stand, wearing only ${under}. ${STAGE}`
  );
}

export function backPrompt(n: First = 1): string {
  return `Show the exact same mannequin from image ${n} seen from directly behind: back view, same body shape and proportions, same smooth featureless head, same underwear, same standing pose with arms relaxed at the sides, same background and lighting. ${STAGE}`;
}

const ROLE: Record<Slot, string> = {
  top: "as the base layer on the upper body",
  mid: "over the top",
  outer: "as the outer layer, worn open",
  bottom: "on the lower body",
  shoes: "on the feet",
  extra: "",
};

function wornLine(w: Worn, imageNo: number, body: Body | null): string {
  const it = w.item;
  let role = ROLE[it.slot];
  const d = `${it.desc} ${it.name}`.toLowerCase();
  if (it.slot === "extra")
    role = /bag|tote|pouch|purse/.test(d) ? "carried on the shoulder or in the hand" : /cap|hat|beanie|bow|clip|bandana/.test(d) ? "on the head" : /glass/.test(d) ? "on the face" : "worn";
  if (it.slot === "outer" && /vest|gilet/.test(d)) role = "as the outer layer";
  const fit = body ? fitOf(body, it, w.size) : null;
  const fitWords = fit ? `, fit: ${fit.prompt}` : it.fit === "oversized" ? ", fit: oversized" : "";
  return `- the ${it.desc} from image ${imageNo}, ${role}${fitWords}`;
}

/** Orders an outfit from the skin out, the way it is put on. */
export function ordered(outfit: Worn[]): Worn[] {
  return [...outfit].sort((a, b) => SLOT_ORDER.indexOf(a.item.slot) - SLOT_ORDER.indexOf(b.item.slot));
}

function keepLine(subject: Subject, n: number) {
  return subject === "mannequin"
    ? `Keep the mannequin exactly as in image ${n}: the same smooth featureless grey head with no face and no hair, the same grey body shape and proportions, pose, background and lighting.`
    : `Keep the person's face, hair, skin tone, body shape and proportions, pose, the background and the lighting exactly as in image ${n}.`;
}

/**
 * The try-on instruction. The first picture is the figure, then the garments in the order given.
 * `body` adds fit words from the chosen sizes.
 */
export function tryOnPrompt(outfit: Worn[], body: Body | null, n: First = 1, firstPass = true, subject: Subject = "mannequin"): string {
  const lines = outfit.map((w, i) => wornLine(w, n + 1 + i, body));
  const who = subject === "mannequin" ? "mannequin" : "person";
  // later passes add pieces on top of a dressed figure: everything else stays as it is
  const keep = !firstPass ? `\nKeep everything else the ${who} wears exactly as it is.` : "";
  return (
    `Dress the ${who} from image ${n} in these clothes:\n${lines.join("\n")}${keep}\n` +
    `Copy every garment's colour, fabric, print, logo, length and details exactly from its photo; ignore any model or background in the garment photos. ` +
    `${keepLine(subject, n)} Full body photo from head to feet, photorealistic.`
  );
}

/** Back view of an outfit: first the figure from behind, then the front result, then garments. */
export function tryOnBackPrompt(outfit: Worn[], body: Body | null, n: First = 1, subject: Subject = "mannequin"): string {
  const lines = outfit.map((w, i) => wornLine(w, n + 2 + i, body));
  const who = subject === "mannequin" ? "mannequin" : "person";
  return (
    `Image ${n} shows a ${who} from behind. Image ${n + 1} shows the same ${who} from the front in an outfit. ` +
    `Dress the ${who} in image ${n} in exactly the same outfit as in image ${n + 1}, seen from behind:\n${lines.join("\n")}\n` +
    `Same garments, colours, fabrics, lengths and fit as image ${n + 1}. Where the back of a garment is not shown, keep it plain and consistent with its front. ` +
    `Keep the back view, ${subject === "mannequin" ? "the smooth featureless head" : "hair"}, body shape, pose, background and lighting of image ${n}. Full body photo from head to feet, photorealistic.`
  );
}
