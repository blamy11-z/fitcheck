import catalog from "../data/catalog.json";
import { ENGINES, generate, QuotaError, type EngineId } from "./engine";
import { store, type LookRec } from "./db";
import { avatarPrompt, backPrompt, describeBody, itemPrompt, ordered } from "./prompts";
import { backSet, dressBack, dressFront, runner } from "./tryon";
import { SLOT_ORDER, type Body, type Item, type Preset, type Size, type Slot, type Style, type Worn } from "./types";

const BASE = import.meta.env.BASE_URL;
export const gen = (p: string) => `${BASE}gen/${p}`;

export const PRESETS = catalog.avatars as Preset[];
export const STYLES = catalog.styles as Style[];
export const CATALOG: Item[] = (catalog.items as Item[]).map((i) => ({ ...i, img: gen(`items/${i.id}.webp`) }));

export const DEFAULT_BODY: Body = { sex: "man", height: 178, weight: 72, age: 22, skin: "light", hair: "short dark brown hair" };

export interface Model {
  key: string;
  source: "preset" | "generated" | "photo";
  presetId?: string;
  front: string;
  back?: string;
}

function presetModel(id: string): Model {
  return { key: `preset:${id}`, source: "preset", presetId: id, front: gen(`avatars/${id}-front.webp`), back: gen(`avatars/${id}-back.webp`) };
}

export type Busy = { what: "front" | "back" | "model" | "piece"; label: string; started: number } | null;
export type Shown = { sig: string; front?: string; back?: string; engine?: EngineId; secs?: number; ready?: boolean };

class App {
  body = $state<Body>({ ...DEFAULT_BODY });
  model = $state<Model>(presetModel("m1"));
  outfit = $state<Partial<Record<Slot, Worn>>>({});
  own = $state<Item[]>([]);
  looks = $state<LookRec[]>([]);
  view = $state<"front" | "back">("front");
  /** The pictures in the mirror right now, and the outfit they were made for. */
  shown = $state<Shown | null>(null);
  busy = $state<Busy>(null);
  error = $state<{ text: string; quota?: boolean } | null>(null);
  token = $state<string | undefined>(undefined);
  user = $state<{ name: string; picture?: string } | undefined>(undefined);
  /** "best" tries FLUX 3 on Hugging Face first, "fast" starts with Cloudflare. */
  prefer = $state<"best" | "fast">((localStorage.getItem("prefer") as "best" | "fast") ?? "best");
  ready = $state(false);

  get order(): EngineId[] {
    return this.prefer === "best" ? ["hf", "cf"] : ["cf", "hf"];
  }
  get items(): Item[] {
    return [...this.own, ...CATALOG];
  }
  get worn(): Worn[] {
    return ordered(SLOT_ORDER.map((s) => this.outfit[s]).filter(Boolean) as Worn[]);
  }
  /** The body the fit maths uses: the preset's numbers, or the user's own. */
  get fitBody(): Body {
    const p = this.model.presetId ? PRESETS.find((x) => x.id === this.model.presetId) : undefined;
    return p ? { ...this.body, sex: p.sex, height: p.height, weight: p.weight, chest: undefined, waist: undefined, hips: undefined } : this.body;
  }
  get sig(): string {
    return this.model.key + "|" + this.worn.map((w) => `${w.item.id}:${w.size ?? ""}`).join(",");
  }
  /** True when the mirror shows the current outfit. */
  get upToDate(): boolean {
    return !!this.shown && this.shown.sig === this.sig;
  }

  setPrefer(p: "best" | "fast") {
    this.prefer = p;
    localStorage.setItem("prefer", p);
  }

  async load() {
    const [body, m, own, looks] = await Promise.all([store.body(), store.model(), store.items(), store.looks()]);
    if (body) this.body = body;
    if (m) {
      this.model = m.source === "preset" && m.presetId ? presetModel(m.presetId) : {
        key: `${m.source}:${m.at}`, source: m.source, front: URL.createObjectURL(m.front), back: m.back && URL.createObjectURL(m.back),
      };
    }
    this.own = own.map((i) => ({ ...i, img: i.blob ? URL.createObjectURL(i.blob) : i.img, own: true }));
    this.looks = looks;
    this.ready = true;
  }

  isOn(item: Item) {
    return this.outfit[item.slot]?.item.id === item.id;
  }
  toggle(item: Item) {
    if (this.isOn(item)) delete this.outfit[item.slot];
    else this.outfit[item.slot] = { item };
    this.view = "front";
    this.findReady();
  }
  takeOff(slot: Slot) {
    delete this.outfit[slot];
    this.findReady();
  }
  setSize(slot: Slot, size: Size | undefined) {
    const w = this.outfit[slot];
    if (w) this.outfit[slot] = { ...w, size };
    this.findReady();
  }
  wearLook(style: Style) {
    if (this.model.source === "preset") this.usePreset(style.avatar, false);
    const out: Partial<Record<Slot, Worn>> = {};
    for (const id of style.look) {
      const it = CATALOG.find((i) => i.id === id)!;
      out[it.slot] = { item: it };
    }
    this.outfit = out;
    this.view = "front";
    this.findReady();
  }
  clearOutfit() {
    this.outfit = {};
    this.shown = null;
    this.view = "front";
  }

  /** Shows a picture that already exists for this outfit: a style's ready-made look, or an earlier try-on. */
  findReady() {
    if (this.upToDate) return;
    if (!this.worn.length) {
      this.shown = null;
      return;
    }
    const sig = this.sig;
    const ids = this.worn.map((w) => w.item.id).sort().join(",");
    const st = STYLES.find((s) => s.look.slice().sort().join(",") === ids && this.model.presetId === s.avatar);
    if (st && this.worn.every((w) => w.size === undefined)) {
      this.shown = { sig, front: gen(`looks/${st.id}-front.webp`), back: gen(`looks/${st.id}-back.webp`), ready: true };
      return;
    }
    void Promise.all([store.render(sig + "|front"), store.render(sig + "|back")]).then(([f, b]) => {
      if (f && this.sig === sig) this.shown = { sig, front: URL.createObjectURL(f), back: b && URL.createObjectURL(b) };
    });
  }

  usePreset(id: string, persist = true) {
    this.model = presetModel(id);
    this.shown = null;
    if (persist) void store.setModel({ id: "me", source: "preset", presetId: id, front: new Blob(), at: Date.now() });
    this.findReady();
  }

  async setModelBlobs(source: "generated" | "photo", front: Blob, back?: Blob) {
    const at = Date.now();
    await store.setModel({ id: "me", source, front, back, at });
    this.model = { key: `${source}:${at}`, source, front: URL.createObjectURL(front), back: back && URL.createObjectURL(back) };
    this.shown = null;
    this.view = "front";
    this.findReady();
  }

  private async run<T>(busy: NonNullable<Busy>, fn: () => Promise<T>): Promise<T | undefined> {
    if (this.busy) return;
    this.busy = busy;
    this.error = null;
    try {
      return await fn();
    } catch (e) {
      if (e instanceof QuotaError) {
        this.error = {
          quota: true,
          text: this.token
            ? "Today's free allowance on both engines is used up. Hugging Face refills 24 hours after your first run; the shared pool refills at midnight UTC."
            : "Today's free try-ons are used up. Sign in with a free Hugging Face account for about ten more a day, or come back tomorrow.",
        };
      } else {
        this.error = { text: `The model didn't answer (${(e as Error).message}). Try again in a minute.` };
      }
    } finally {
      this.busy = null;
    }
  }

  private dresser() {
    return runner(this.order, { token: this.token });
  }

  async tryOn() {
    const outfit = this.worn;
    if (!outfit.length || this.busy) return;
    const sig = this.sig;
    const body = this.fitBody;
    const t = Date.now();
    await this.run({ what: "front", label: "Trying it on", started: t }, async () => {
      const person = await blobOf(this.model.front);
      const pics = await Promise.all(outfit.map((w) => blobOf(w.item.img!)));
      const r = await dressFront(this.dresser(), this.order, person, outfit, pics, body);
      await store.putRender(sig + "|front", r.blob);
      this.shown = { sig, front: URL.createObjectURL(r.blob), engine: r.engine, secs: Math.round((Date.now() - t) / 1000) };
      this.view = "front";
    });
  }

  async turnAround() {
    if (this.view === "back") {
      this.view = "front";
      return;
    }
    // nothing new to make: the bare model, a ready back view, or no back photo of the person
    if (!this.upToDate || this.shown?.back || !this.model.back) {
      this.view = "back";
      return;
    }
    const sig = this.sig;
    const front = this.shown!.front!;
    const set = backSet(this.worn, this.order);
    const body = this.fitBody;
    const t = Date.now();
    await this.run({ what: "back", label: "Turning around", started: t }, async () => {
      const [b, f, ...pics] = await Promise.all([blobOf(this.model.back!), blobOf(front), ...set.map((w) => blobOf(w.item.img!))]);
      const r = await dressBack(this.dresser(), b, f, set, pics, body);
      await store.putRender(sig + "|back", r.blob);
      if (this.shown?.sig === sig) this.shown = { ...this.shown, back: URL.createObjectURL(r.blob), engine: r.engine, secs: Math.round((Date.now() - t) / 1000) };
      this.view = "back";
    });
  }

  async buildModel(b: Body) {
    this.body = b;
    await store.setBody($state.snapshot(b) as Body);
    await this.run({ what: "model", label: "Building your model", started: Date.now() }, async () => {
      const f = await generate(this.order, { prompt: () => avatarPrompt(describeBody(b)), token: this.token });
      this.busy = { what: "model", label: "Turning your model around", started: Date.now() };
      const k = await generate(this.order, { prompt: (n) => backPrompt(n), images: [f.blob], token: this.token });
      await this.setModelBlobs("generated", f.blob, k.blob);
    });
  }

  async saveBody(b: Body) {
    this.body = b;
    await store.setBody($state.snapshot(b) as Body);
  }

  async makePiece(desc: string, kind: Item["kind"]): Promise<Blob | undefined> {
    const r = await this.run({ what: "piece", label: "Photographing the piece", started: Date.now() }, () =>
      generate(this.order, { prompt: () => itemPrompt({ desc, kind }), width: 640, height: 640, token: this.token }),
    );
    return r?.blob;
  }

  async addOwn(item: Item, blob: Blob) {
    const { img: _img, ...rest } = item;
    await store.putItem({ ...rest, own: true, blob });
    this.own = [{ ...item, img: URL.createObjectURL(blob), own: true }, ...this.own];
  }
  async removeOwn(id: string) {
    await store.deleteItem(id);
    this.own = this.own.filter((i) => i.id !== id);
    for (const s of SLOT_ORDER) if (this.outfit[s]?.item.id === id) delete this.outfit[s];
  }

  get saved(): boolean {
    return this.looks.some((l) => lookSig(l) === this.sig);
  }
  async saveLook() {
    if (!this.upToDate || !this.shown?.front || this.saved) return;
    const look: LookRec = {
      id: crypto.randomUUID(),
      at: Date.now(),
      modelKey: this.model.key,
      outfit: this.worn.map((w) => ({ itemId: w.item.id, size: w.size })),
      front: await blobOf(this.shown.front),
      back: this.shown.back ? await blobOf(this.shown.back) : undefined,
      verdict: {},
    };
    await store.putLook(look);
    this.looks = [look, ...this.looks];
  }
  async setVerdict(look: LookRec, itemId: string, v: "buy" | "skip" | undefined) {
    const next: LookRec = { ...look, verdict: { ...look.verdict, [itemId]: v } };
    await store.putLook($state.snapshot(next) as LookRec);
    this.looks = this.looks.map((l) => (l.id === look.id ? next : l));
  }
  async deleteLook(id: string) {
    await store.deleteLook(id);
    this.looks = this.looks.filter((l) => l.id !== id);
  }
  /** Puts a saved look back on, for another go in a different size. */
  reopen(look: LookRec) {
    const out: Partial<Record<Slot, Worn>> = {};
    for (const o of look.outfit) {
      const it = this.items.find((i) => i.id === o.itemId);
      if (it) out[it.slot] = { item: it, size: o.size };
    }
    this.outfit = out;
    this.shown = { sig: this.sig, front: URL.createObjectURL(look.front), back: look.back && URL.createObjectURL(look.back) };
    this.view = "front";
  }

  engineName(e?: EngineId) {
    return e ? ENGINES[e].name : "";
  }
}

export function lookSig(l: LookRec) {
  return l.modelKey + "|" + l.outfit.map((o) => `${o.itemId}:${o.size ?? ""}`).join(",");
}

export async function blobOf(url: string): Promise<Blob> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`could not load a picture (${r.status})`);
  return r.blob();
}

export const app = new App();
