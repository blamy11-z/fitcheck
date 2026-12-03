export type Slot = "top" | "mid" | "outer" | "bottom" | "shoes" | "extra";
export type Kind = "top" | "outer" | "bottom" | "shoes" | "acc";
export type Cut = "slim" | "regular" | "relaxed" | "oversized";
export type Sex = "man" | "woman";
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export interface Item {
  id: string;
  brand: string;
  name: string;
  slot: Slot;
  kind: Kind;
  fit: Cut;
  /** Who it's cut for; unisex pieces show for everyone. */
  sex: Sex | "unisex";
  styles: string[];
  /** The product photo, as the shop serves it. */
  img: string;
  /** The shop page. */
  link?: string;
  price?: string;
  /** How the garment is named to the image model. */
  desc: string;
  /** Added by the user from a search or a link. */
  own?: boolean;
}

export interface Style {
  id: string;
  name: string;
  blurb: string;
  rules: string[];
  /** The look for each body; a style may have only one. */
  looks: Partial<Record<Sex, string[]>>;
  /** Which look the Styles page shows first; then it alternates. Default man. */
  lead?: Sex;
}

export type Build = "slim" | "average" | "solid" | "heavy";
export const BUILDS: Build[] = ["slim", "average", "solid", "heavy"];

/** One of the mannequins. `top` and `bottom` are where its head and feet are, as fractions of the picture's height. */
export interface Mannequin {
  id: string;
  sex: Sex;
  build: Build;
  label: string;
  top: number;
  bottom: number;
}

export interface Body {
  sex: Sex;
  height: number; // cm
  weight: number; // kg
  /** Tape measurements in cm; estimated from height and weight when empty. */
  chest?: number;
  waist?: number;
  hips?: number;
}

/** One garment as worn: the item plus the size the user picked. */
export interface Worn {
  item: Item;
  size?: Size;
}

export const SLOT_ORDER: Slot[] = ["top", "mid", "outer", "bottom", "shoes", "extra"];
export const SLOT_NAME: Record<Slot, string> = {
  top: "Tops",
  mid: "Knits and layers",
  outer: "Jackets and coats",
  bottom: "Bottoms",
  shoes: "Shoes",
  extra: "Accessories",
};
/** How many accessories can be worn at once; every other slot holds one piece. */
export const MAX_EXTRAS = 3;
