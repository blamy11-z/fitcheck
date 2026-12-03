import type { Cut, Item, Kind, Sex, Slot } from "./types";

// Works out what a shop product is from its name and the shop's product type.
const RULES: [Slot, RegExp][] = [
  ["shoes", /sneak|shoe|boot|loafer|flat|heel|derby|derbies|mule|sandal|clog|trainer|footwear|mary jane|runner|geobasket|slide|oxford shoe|ballerina|tabi/],
  ["extra", /\bbag\b|tote|pouch|purse|holdall|backpack|\bhat\b|\bcap\b|beanie|toque|sunglass|eyewear|necklace|bracelet|\bring\b|earring|\bbelt\b|scarf|watch|\btie\b|\bbow\b|wallet|accessor|jewel|glove|sock/],
  ["bottom", /pant|trouser|jean|short|skirt|cargo|legging|jogger|chino|breeches|\bdenim\b(?!.*jacket)/],
  ["outer", /jacket|coat|parka|blazer|bomber|puffer|\bvest\b|gilet|fleece|anorak|\bshell\b|overshirt|blouson|trench|outerwear/],
  ["mid", /hoodie|hooded|sweatshirt|sweater|knit|cardigan|crewneck|quarter zip|half-zip|fullzip|jumper|pullover|turtleneck/],
];

export function guessSlot(title: string, type = ""): Slot {
  const t = `${type} ${title}`.toLowerCase();
  for (const [slot, re] of RULES) if (re.test(t)) return slot;
  return "top";
}

export function guessSex(title: string, shop = ""): Sex | "unisex" {
  const t = title.toLowerCase();
  if (/\bwomen'?s\b|\bwmns\b|\bwomens\b/.test(t) || /princesspolly|edikted|meshki|motelrocks|withjean/.test(shop)) return "woman";
  if (/\bmen'?s\b/.test(t)) return "man";
  return "unisex";
}

export function guessCut(title: string): Cut {
  const t = title.toLowerCase();
  if (/oversize|boxy|baggy|super baggy/.test(t)) return "oversized";
  if (/relaxed|loose|wide|barrel|puffer/.test(t)) return "relaxed";
  if (/slim|skinny|fitted|baby tee|crop|corset|cami/.test(t)) return "slim";
  return "regular";
}

export const KIND_OF: Record<Slot, Kind> = { top: "top", mid: "top", outer: "outer", bottom: "bottom", shoes: "shoes", extra: "acc" };

/** A shop product as the Worker's search returns it. */
export interface Found {
  id: string;
  brand: string;
  title: string;
  image: string;
  link: string;
  price?: string;
  type: string;
  shop: string;
}

export function pieceFrom(f: Found, slot: Slot, fit: Cut, sex: Item["sex"]): Item {
  return {
    id: `own:${f.id}`,
    brand: f.brand,
    name: f.title,
    slot,
    kind: KIND_OF[slot],
    fit,
    sex,
    styles: [],
    img: f.image,
    link: f.link,
    price: f.price,
    desc: `${f.brand} ${f.title}`.trim(),
    own: true,
  };
}
