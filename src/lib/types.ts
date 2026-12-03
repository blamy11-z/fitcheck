export type Slot = "top" | "mid" | "outer" | "bottom" | "shoes" | "extra";
export type Kind = "top" | "outer" | "bottom" | "shoes" | "acc";
export type Cut = "slim" | "regular" | "relaxed" | "oversized";
export type Sex = "man" | "woman";
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export interface Item {
  id: string;
  name: string;
  slot: Slot;
  kind: Kind;
  fit: Cut;
  styles: string[];
  color: string;
  /** How the garment is described to the image model. */
  desc: string;
  /** Set for pieces the user added: the photo, as a data or blob URL. */
  img?: string;
  own?: boolean;
  /** Where the user found it (a shop link), if they pasted one. */
  link?: string;
}

export interface Style {
  id: string;
  name: string;
  avatar: string;
  blurb: string;
  rules: string[];
  look: string[];
}

export interface Preset {
  id: string;
  label: string;
  sex: Sex;
  height: number;
  weight: number;
  desc: string;
}

export interface Body {
  sex: Sex;
  height: number; // cm
  weight: number; // kg
  age: number;
  skin: string;
  hair: string;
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
  top: "Top",
  mid: "Knit or layer",
  outer: "Jacket or coat",
  bottom: "Bottoms",
  shoes: "Shoes",
  extra: "Extra",
};
