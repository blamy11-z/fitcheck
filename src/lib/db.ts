// Everything the user makes stays in this browser (IndexedDB): their model, own pieces and saved looks.
import { openDB, type DBSchema } from "idb";
import type { Body, Item, Size } from "./types";

export interface ModelRec {
  id: "me";
  source: "preset" | "generated" | "photo";
  presetId?: string;
  front: Blob;
  back?: Blob;
  at: number;
}

export interface LookRec {
  id: string;
  at: number;
  modelKey: string;
  outfit: { itemId: string; size?: Size }[];
  front: Blob;
  back?: Blob;
  /** Per piece: is the user buying it, or did trying it on rule it out? */
  verdict: Record<string, "buy" | "skip" | undefined>;
  note?: string;
}

export interface RenderRec {
  key: string;
  blob: Blob;
  at: number;
}

interface Schema extends DBSchema {
  kv: { key: string; value: unknown };
  model: { key: string; value: ModelRec };
  items: { key: string; value: Item & { blob?: Blob } };
  looks: { key: string; value: LookRec; indexes: { at: number } };
  renders: { key: string; value: RenderRec };
}

const db = openDB<Schema>("fitcheck", 1, {
  upgrade(d) {
    d.createObjectStore("kv");
    d.createObjectStore("model", { keyPath: "id" });
    d.createObjectStore("items", { keyPath: "id" });
    d.createObjectStore("looks", { keyPath: "id" }).createIndex("at", "at");
    d.createObjectStore("renders", { keyPath: "key" });
  },
});

export const kv = {
  get: async <T>(k: string) => (await (await db).get("kv", k)) as T | undefined,
  set: async (k: string, v: unknown) => void (await (await db).put("kv", v, k)),
};

export const store = {
  body: () => kv.get<Body>("body"),
  setBody: (b: Body) => kv.set("body", b),
  model: async () => (await db).get("model", "me"),
  setModel: async (m: ModelRec) => void (await (await db).put("model", m)),
  items: async () => (await db).getAll("items"),
  putItem: async (i: Item & { blob?: Blob }) => void (await (await db).put("items", i)),
  deleteItem: async (id: string) => (await db).delete("items", id),
  looks: async () => (await (await db).getAllFromIndex("looks", "at")).reverse(),
  putLook: async (l: LookRec) => void (await (await db).put("looks", l)),
  deleteLook: async (id: string) => (await db).delete("looks", id),
  render: async (key: string) => (await (await db).get("renders", key))?.blob,
  putRender: async (key: string, blob: Blob) => void (await (await db).put("renders", { key, blob, at: Date.now() })),
};
