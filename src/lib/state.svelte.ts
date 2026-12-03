import catalog from "../data/catalog.json";
import { ENGINES, generate, QuotaError, BusyError, WORKER, type EngineId } from "./engine";
import { store, type LookRec } from "./db";
import { fitOf } from "./fit";
import { ordered } from "./prompts";
import { backSet, dressBack, dressFront, runner } from "./tryon";
import { MAX_EXTRAS, type Body, type Build, type Item, type Mannequin, type Sex, type Size, type Style, type Worn } from "./types";

const BASE = import.meta.env.BASE_URL;
export const gen = (p: string) => `${BASE}gen/${p}`;

export const MANNEQUINS = catalog.mannequins as Mannequin[];
export const STYLES = catalog.styles as Style[];
export const CATALOG = catalog.items as Item[];

/** Shop photos come from Shopify's CDN, which resizes on request; other links are used as they are. */
export function sized(url: string, width: number) {
  if (!/cdn\.shopify\.com|\/cdn\/shop\//.test(url)) return url;
  const u = new URL(url);
  u.searchParams.set("width", String(width));
  return u.toString();
}

export const DEFAULT_BODY: Body = { sex: "man", height: 178, weight: 72 };

/** Which mannequin matches a body: by sex, and by build from the body mass index. */
export function buildOf(b: Body): Build {
  const bmi = b.weight / (b.height / 100) ** 2;
  const cuts = b.sex === "man" ? [21, 25, 29] : [20, 24.5, 29];
  return bmi < cuts[0] ? "slim" : bmi < cuts[1] ? "average" : bmi < cuts[2] ? "solid" : "heavy";
}
export const mannequinFor = (b: Body) => MANNEQUINS.find((m) => m.sex === b.sex && m.build === buildOf(b))!;

export interface Model {
  key: string;
  source: "mannequin" | "photo";
  mannequin?: Mannequin;
  front: string;
  back?: string;
}

function mannequinModel(m: Mannequin): Model {
  return { key: `m:${m.id}`, source: "mannequin", mannequin: m, front: gen(`bodies/${m.id}-front.webp`), back: gen(`bodies/${m.id}-back.webp`) };
}

export type Busy = { what: "front" | "back"; label: string; started: number } | null;
export type Shown = { sig: string; front?: string; back?: string; engine?: EngineId; secs?: number; ready?: boolean };

/** Where an accessory is worn, so two of the same kind don't go on at once. */
export function placeOf(item: Item): string | null {
  const t = `${item.name} ${item.desc}`.toLowerCase();
  if (/\bhat\b|\bcap\b|beanie|toque|bucket/.test(t)) return "head";
  if (/sunglass|glasses|eyewear/.test(t)) return "eyes";
  if (/\bbag\b|tote|holdall|pouch|backpack|purse|\bbow\b/.test(t)) return "bag";
  if (/watch/.test(t)) return "wrist";
  if (/\btie\b/.test(t)) return "tie";
  return null;
}

class App {
  body = $state<Body>({ ...DEFAULT_BODY });
  model = $state<Model>(mannequinModel(mannequinFor(DEFAULT_BODY)));
  outfit = $state<Worn[]>([]);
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
  prefer = $state<"best" | "fast">((localStorage.getItem("prefer") as "best" | "fast") ?? "fast");
  /** Try-ons left today in the shared pool, as the Worker last reported. */
  left = $state<number | undefined>(undefined);
  ready = $state(false);

  get order(): EngineId[] {
    return this.prefer === "best" ? ["hf", "cf"] : ["cf", "hf"];
  }
  get items(): Item[] {
    return [...this.own, ...CATALOG];
  }
  get sex(): Sex {
    return this.body.sex;
  }
  get worn(): Worn[] {
    return ordered(this.outfit);
  }
  /** Everything the picture depends on: the figure, the pieces, and how each one fits this body. */
  get sig(): string {
    return this.model.key + "|" + this.worn.map((w) => `${w.item.id}:${fitOf(this.body, w.item, w.size)?.label ?? ""}`).join(",");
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
    if (body) this.body = { ...DEFAULT_BODY, ...body };
    this.model = m?.source === "photo"
      ? { key: `photo:${m.at}`, source: "photo", front: URL.createObjectURL(m.front), back: m.back && URL.createObjectURL(m.back) }
      : mannequinModel(mannequinFor(this.body));
    this.own = own.sort((a, b) => (b.at ?? 0) - (a.at ?? 0)).map((i) => ({ ...i, own: true }));
    this.looks = looks;
    this.ready = true;
  }

  isOn(item: Item) {
    return this.outfit.some((w) => w.item.id === item.id);
  }
  /** Puts a piece on or takes it off. A new piece replaces whatever was in its slot; up to three accessories stack. */
  toggle(item: Item) {
    if (this.isOn(item)) this.outfit = this.outfit.filter((w) => w.item.id !== item.id);
    else if (item.slot === "extra") {
      // one thing per place: a cap replaces a beanie, new sunglasses replace old ones
      const place = placeOf(item);
      const kept = this.outfit.filter((w) => w.item.slot !== "extra" || !place || placeOf(w.item) !== place);
      const extras = kept.filter((w) => w.item.slot === "extra");
      const drop = extras.length >= MAX_EXTRAS ? extras[0].item.id : null;
      this.outfit = [...kept.filter((w) => w.item.id !== drop), { item }];
    } else this.outfit = [...this.outfit.filter((w) => w.item.slot !== item.slot), { item }];
    this.view = "front";
    this.error = null;
    this.findReady();
  }
  takeOff(id: string) {
    this.outfit = this.outfit.filter((w) => w.item.id !== id);
    this.findReady();
  }
  setSize(id: string, size: Size | undefined) {
    this.outfit = this.outfit.map((w) => (w.item.id === id ? { ...w, size } : w));
    this.findReady();
  }
  lookFor(style: Style): string[] {
    return style.looks[this.sex] ?? style.looks.man ?? style.looks.woman ?? [];
  }
  wearLook(style: Style) {
    this.outfit = this.lookFor(style)
      .map((id) => CATALOG.find((i) => i.id === id))
      .filter((i): i is Item => !!i)
      .map((item) => ({ item }));
    this.view = "front";
    this.error = null;
    this.findReady();
  }
  clearOutfit() {
    this.outfit = [];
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
    const m = this.model.mannequin;
    if (m?.build === "average" && this.worn.every((w) => w.size === undefined)) {
      const st = STYLES.find((s) => s.looks[m.sex]?.slice().sort().join(",") === ids);
      if (st) {
        this.shown = { sig, front: gen(`looks/${st.id}-${m.sex}-front.webp`), back: gen(`looks/${st.id}-${m.sex}-back.webp`), ready: true };
        return;
      }
    }
    void Promise.all([store.render(sig + "|front"), store.render(sig + "|back")]).then(([f, b]) => {
      if (f && this.sig === sig) this.shown = { sig, front: URL.createObjectURL(f), back: b && URL.createObjectURL(b) };
    });
  }

  /** New measurements: saved, and the mannequin follows them unless the user is using their own photos. */
  async setBody(b: Body) {
    const sexChanged = b.sex !== this.body.sex;
    this.body = b;
    await store.setBody($state.snapshot(b) as Body);
    if (this.model.source === "mannequin") this.useMannequin();
    if (sexChanged) this.outfit = this.outfit.filter((w) => w.item.sex === "unisex" || w.item.sex === b.sex);
    this.findReady();
  }

  useMannequin() {
    const m = mannequinFor(this.body);
    if (this.model.mannequin?.id !== m.id) {
      this.model = mannequinModel(m);
      this.shown = null;
    }
    void store.clearModel();
    this.findReady();
  }

  async usePhotos(front: Blob, back?: Blob) {
    const at = Date.now();
    await store.setModel({ id: "me", source: "photo", front, back, at });
    this.model = { key: `photo:${at}`, source: "photo", front: URL.createObjectURL(front), back: back && URL.createObjectURL(back) };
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
            ? "Today's free try-ons on both engines are used up. Hugging Face refills 24 hours after your first run; the shared pool refills at 01:00 Central European time."
            : "Today's free try-ons are used up. Sign in with a free Hugging Face account for about ten more a day, or come back tomorrow.",
        };
      } else if (e instanceof BusyError) {
        this.error = { text: "The image models are busy right now and didn't answer in time. Try again in a minute." };
      } else {
        this.error = { text: `The try-on didn't work (${(e as Error).message}). Try again in a minute.` };
      }
    } finally {
      this.busy = null;
    }
  }

  private dresser() {
    return runner(this.order, { token: this.token, onLeft: (n: number) => (this.left = n) });
  }
  private get subject() {
    return this.model.source === "photo" ? ("person" as const) : ("mannequin" as const);
  }

  async tryOn() {
    const outfit = this.worn;
    if (!outfit.length || this.busy) return;
    const sig = this.sig;
    const body = $state.snapshot(this.body) as Body;
    const t = Date.now();
    await this.run({ what: "front", label: "Trying it on", started: t }, async () => {
      const [person, ...pics] = await Promise.all([blobOf(this.model.front), ...outfit.map((w) => blobOf(sized(w.item.img, 1024)))]);
      const r = await dressFront(this.dresser(), this.order, person, outfit, pics, body, undefined, this.subject);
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
    // nothing new to make: the bare figure, a ready back view, or no back photo of the person
    if (!this.upToDate || this.shown?.back || !this.model.back) {
      this.view = "back";
      return;
    }
    const sig = this.sig;
    const front = this.shown!.front!;
    const set = backSet(this.worn, this.order);
    const body = $state.snapshot(this.body) as Body;
    const t = Date.now();
    await this.run({ what: "back", label: "Turning around", started: t }, async () => {
      const [b, f, ...pics] = await Promise.all([blobOf(this.model.back!), blobOf(front), ...set.map((w) => blobOf(sized(w.item.img, 1024)))]);
      const r = await dressBack(this.dresser(), b, f, set, pics, body, undefined, this.subject);
      await store.putRender(sig + "|back", r.blob);
      if (this.shown?.sig === sig) this.shown = { ...this.shown, back: URL.createObjectURL(r.blob), engine: r.engine, secs: Math.round((Date.now() - t) / 1000) };
      this.view = "back";
    });
  }

  async addOwn(item: Item) {
    const rec = { ...item, own: true, at: Date.now() };
    await store.putItem(rec);
    this.own = [rec, ...this.own.filter((i) => i.id !== item.id)];
  }
  async removeOwn(id: string) {
    await store.deleteItem(id);
    this.own = this.own.filter((i) => i.id !== id);
    this.outfit = this.outfit.filter((w) => w.item.id !== id);
  }

  get saved(): boolean {
    return this.looks.some((l) => lookSig(l) === this.sig);
  }
  async saveLook() {
    if (!this.upToDate || !this.shown?.front || this.saved) return;
    const look: LookRec = {
      id: crypto.randomUUID(),
      at: Date.now(),
      modelKey: this.sig.split("|")[0],
      sig: this.sig,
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
    this.outfit = look.outfit
      .map((o) => ({ item: this.items.find((i) => i.id === o.itemId)!, size: o.size }))
      .filter((w) => w.item);
    this.shown = { sig: this.sig, front: URL.createObjectURL(look.front), back: look.back && URL.createObjectURL(look.back) };
    this.view = "front";
  }

  engineName(e?: EngineId) {
    return e ? ENGINES[e].name : "";
  }
}

export function lookSig(l: LookRec) {
  return l.sig ?? "";
}

/** Fetches a picture for the image model. Shops that don't allow it from a browser go through our Worker. */
export async function blobOf(url: string): Promise<Blob> {
  try {
    const r = await fetch(url);
    if (r.ok) return await r.blob();
  } catch {
    /* blocked by the shop: fall through to the Worker */
  }
  if (!/^https?:/.test(url) || !WORKER) throw new Error("could not load a picture");
  const r = await fetch(`${WORKER}/img?url=${encodeURIComponent(url)}`);
  if (!r.ok) throw new Error(`could not load a picture (${r.status})`);
  return r.blob();
}

export const app = new App();
