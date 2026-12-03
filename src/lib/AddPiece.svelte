<script lang="ts">
  import { WORKER } from "./engine";
  import { app } from "./state.svelte";
  import { SLOT_NAME, SLOT_ORDER, type Cut, type Item, type Kind, type Slot } from "./types";

  let { open = $bindable(false) }: { open: boolean } = $props();
  let dialog: HTMLDialogElement;
  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  });

  type Mode = "photo" | "link" | "describe";
  let mode = $state<Mode>("photo");
  let blob = $state<Blob | null>(null);
  let preview = $state<string | null>(null);
  let name = $state("");
  let slot = $state<Slot>("top");
  let cut = $state<Cut>("regular");
  let url = $state("");
  let shopLink = $state("");
  let words = $state("");
  let status = $state("");
  let working = $state(false);

  const KIND: Record<Slot, Kind> = { top: "top", mid: "top", outer: "outer", bottom: "bottom", shoes: "shoes", extra: "acc" };

  function setPicture(b: Blob) {
    blob = b;
    if (preview) URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(b);
  }
  function reset() {
    blob = null;
    preview = null;
    name = url = shopLink = words = status = "";
    cut = "regular";
  }
  function close() {
    open = false;
    reset();
  }

  async function fromFile(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    setPicture(await downsize(f));
    if (!name) name = f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").slice(0, 40);
  }
  async function onPaste(e: ClipboardEvent) {
    const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
    if (f) setPicture(await downsize(f));
  }

  async function fromLink() {
    if (!url.trim()) return;
    working = true;
    status = "Looking at the page…";
    try {
      const r = await fetch(`${WORKER}/fetch?url=${encodeURIComponent(url.trim())}`);
      if (!r.ok) throw new Error(await r.text());
      const j = (await r.json()) as { title?: string; image?: string };
      if (!j.image) throw new Error("No product picture found on that page.");
      const img = await fetch(`${WORKER}/fetch?url=${encodeURIComponent(j.image)}&raw=1`);
      if (!img.ok) throw new Error(await img.text());
      setPicture(await downsize(await img.blob()));
      shopLink = url.trim();
      if (j.title && !name) name = tidy(j.title);
      status = "";
    } catch (e) {
      status = `${(e as Error).message} Some shops block this; save the product picture and add it as a photo instead.`;
    } finally {
      working = false;
    }
  }

  async function fromWords() {
    if (!words.trim()) return;
    working = true;
    status = "";
    const b = await app.makePiece(words.trim(), KIND[slot]);
    working = false;
    if (b) {
      setPicture(b);
      if (!name) name = tidy(words);
    } else if (app.error) status = app.error.text;
  }

  async function save() {
    if (!blob) return;
    const desc = words.trim() || `the ${name.trim() || "garment"} exactly as shown in its photo`;
    const item: Item = {
      id: `own-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim() || "My piece",
      slot,
      kind: KIND[slot],
      fit: cut,
      styles: [],
      color: "",
      desc,
      own: true,
      link: shopLink || undefined,
    };
    await app.addOwn(item, blob);
    app.toggle(app.own[0]);
    close();
  }

  function tidy(s: string) {
    return s.replace(/\s*[|–-]\s*[^|–-]*$/, "").trim().slice(0, 48);
  }

  /** Keeps pictures small enough for the models and the browser's storage. */
  async function downsize(b: Blob): Promise<Blob> {
    const bmp = await createImageBitmap(b);
    const s = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const c = new OffscreenCanvas(Math.round(bmp.width * s), Math.round(bmp.height * s));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    return c.convertToBlob({ type: "image/jpeg", quality: 0.9 });
  }
</script>

<dialog bind:this={dialog} onclose={close} onpaste={onPaste} aria-labelledby="add-title">
  <form method="dialog" class="sheet" onsubmit={(e) => { e.preventDefault(); save(); }}>
    <header>
      <h2 id="add-title">Add a piece you found</h2>
      <button type="button" class="x" aria-label="Close" onclick={close}>×</button>
    </header>

    <div class="segmented" role="group" aria-label="How to add it">
      <button type="button" aria-pressed={mode === "photo"} onclick={() => (mode = "photo")}>Photo</button>
      <button type="button" aria-pressed={mode === "link"} onclick={() => (mode = "link")}>Shop link</button>
      <button type="button" aria-pressed={mode === "describe"} onclick={() => (mode = "describe")}>Describe it</button>
    </div>

    <div class="body">
      <div class="pic" class:has={!!preview}>
        {#if preview}
          <img src={preview} alt="The piece you are adding" />
        {:else}
          <span class="tiny">The piece will show here</span>
        {/if}
      </div>

      <div class="how">
        {#if mode === "photo"}
          <label class="drop">
            <input type="file" accept="image/*" onchange={fromFile} />
            <strong>Choose a photo</strong>
            <span class="tiny">A product shot on a plain background works best. You can also paste a picture.</span>
          </label>
        {:else if mode === "link"}
          <label class="field">
            <span>Link to the product page or picture</span>
            <input type="url" placeholder="https://…" bind:value={url} />
          </label>
          <button type="button" class="btn" disabled={working || !url.trim()} onclick={fromLink}>Get the picture</button>
          <p class="tiny">Works with most shops, big brands and small ones. Fitcheck reads the page's product picture and title.</p>
        {:else}
          <label class="field">
            <span>What is it?</span>
            <textarea rows="3" placeholder="a washed black zip hoodie with a small white logo on the chest" bind:value={words}></textarea>
          </label>
          <button type="button" class="btn" disabled={working || !words.trim() || !!app.busy} onclick={fromWords}>
            {app.busy?.what === "piece" ? "Photographing…" : "Make a product photo"}
          </button>
          <p class="tiny">Uses one try-on from today's allowance.</p>
        {/if}
        {#if status}<p class="small status" role="alert">{status}</p>{/if}
      </div>
    </div>

    <div class="meta">
      <label class="field"><span>Name</span><input type="text" bind:value={name} placeholder="Black zip hoodie" /></label>
      <label class="field">
        <span>Where it goes</span>
        <select bind:value={slot}>
          {#each SLOT_ORDER as s}<option value={s}>{SLOT_NAME[s]}</option>{/each}
        </select>
      </label>
      <label class="field">
        <span>Cut</span>
        <select bind:value={cut}>
          <option value="slim">Slim</option>
          <option value="regular">Regular</option>
          <option value="relaxed">Relaxed</option>
          <option value="oversized">Oversized</option>
        </select>
      </label>
    </div>

    <footer>
      <button type="button" class="btn quiet" onclick={close}>Cancel</button>
      <button type="submit" class="btn primary" disabled={!blob}>Add and put it on</button>
    </footer>
  </form>
</dialog>

<style>
  dialog {
    width: min(680px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: var(--paper);
    color: var(--ink);
  }
  dialog::backdrop { background: rgba(0, 10, 40, 0.45); }
  .sheet { display: grid; gap: 1rem; padding: 1.25rem; }
  header { display: flex; justify-content: space-between; align-items: center; }
  .x { width: 40px; height: 40px; border: 0; background: none; font-size: 1.6rem; border-radius: 50%; }
  .x:hover { background: rgba(0, 0, 0, 0.06); }
  .body { display: grid; grid-template-columns: 180px 1fr; gap: 1rem; }
  .pic { aspect-ratio: 1; background: var(--card); border: 1px dashed var(--rule); border-radius: var(--radius); display: grid; place-items: center; overflow: hidden; }
  .pic.has { border-style: solid; }
  .pic img { width: 100%; height: 100%; object-fit: contain; }
  .how { display: grid; gap: 0.6rem; align-content: start; }
  .drop { display: grid; gap: 0.3rem; padding: 1rem; border: 1px solid var(--ink); border-radius: var(--radius); background: var(--card); cursor: pointer; }
  .drop:hover { background: var(--klein-tint); }
  .drop input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .drop:focus-within { outline: 2px solid var(--klein); }
  .status { color: var(--warn); }
  .meta { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 0.75rem; }
  footer { display: flex; justify-content: flex-end; gap: 0.5rem; }
  textarea { resize: vertical; }
  @media (max-width: 560px) {
    .body { grid-template-columns: 1fr; }
    .pic { max-width: 200px; }
    .meta { grid-template-columns: 1fr 1fr; }
    .meta label:first-child { grid-column: 1 / -1; }
  }
</style>
