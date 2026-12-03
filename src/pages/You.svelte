<script lang="ts">
  import Mirror from "../lib/Mirror.svelte";
  import { estimate, recommend } from "../lib/fit";
  import { app, buildOf, mannequinFor } from "../lib/state.svelte";
  import type { Body, Item, Sex } from "../lib/types";

  let b = $state<Body>({ ...app.body });
  let showTape = $state(!!(app.body.chest || app.body.waist || app.body.hips));
  const est = $derived(estimate(b));
  const man = $derived(mannequinFor(b));
  const top = $derived(recommend(b, { kind: "top" } as Item));
  const bottom = $derived(recommend(b, { kind: "bottom" } as Item));

  // every change shows on the mannequin straight away
  function commit() {
    void app.setBody($state.snapshot(b) as Body);
  }
  function setSex(s: Sex) {
    if (b.sex === s) return;
    b.sex = s;
    b.height = s === "man" ? 178 : 166;
    b.weight = s === "man" ? 72 : 58;
    commit();
  }

  // own photos
  let front = $state<Blob | null>(null);
  let back = $state<Blob | null>(null);
  const frontUrl = $derived(front ? URL.createObjectURL(front) : null);
  const backUrl = $derived(back ? URL.createObjectURL(back) : null);

  async function pick(e: Event, which: "front" | "back") {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    const blob = await portrait(f);
    if (which === "front") front = blob;
    else back = blob;
  }
  async function usePhotos() {
    if (!front) return;
    await app.usePhotos(front, back ?? undefined);
    location.hash = "#/room";
  }

  /** Crops and scales a photo to the 3:4 frame the models use. */
  async function portrait(f: Blob): Promise<Blob> {
    const bmp = await createImageBitmap(f);
    const ratio = 3 / 4;
    let w = bmp.width, h = bmp.height, x = 0, y = 0;
    if (w / h > ratio) { w = Math.round(h * ratio); x = Math.round((bmp.width - w) / 2); }
    else { h = Math.round(w / ratio); y = Math.round((bmp.height - h) / 2); }
    const c = new OffscreenCanvas(768, 1024);
    c.getContext("2d")!.drawImage(bmp, x, y, w, h, 0, 0, 768, 1024);
    return c.convertToBlob({ type: "image/jpeg", quality: 0.9 });
  }
</script>

<div class="you">
  <div class="stage">
    <Mirror curtain />
    <div class="segmented" role="group" aria-label="View">
      <button aria-pressed={app.view === "front"} onclick={() => (app.view = "front")}>Front</button>
      <button aria-pressed={app.view === "back"} onclick={() => (app.view = "back")}>Back</button>
    </div>
  </div>

  <div class="forms">
    <header>
      <h1 class="display">Your model</h1>
      <p class="muted">Clothes go on a mannequin with your height and build. Sizes in the fitting room are worked out from the same numbers.</p>
    </header>

    {#if app.model.source === "photo"}
      <div class="photo-on">
        <p class="small">You're using your own photos. Your measurements still set the sizes.</p>
        <button class="btn" onclick={() => app.useMannequin()}>Use the mannequin again</button>
      </div>
    {/if}

    <section class="body" aria-labelledby="body-title">
      <h2 id="body-title" class="sr-only">Body</h2>
      <div class="segmented big" role="group" aria-label="Body">
        <button aria-pressed={b.sex === "man"} onclick={() => setSex("man")}>Man</button>
        <button aria-pressed={b.sex === "woman"} onclick={() => setSex("woman")}>Woman</button>
      </div>

      <label class="slider">
        <span class="row"><span>Height</span><strong class="num">{b.height} cm</strong></span>
        <input type="range" min="145" max="210" bind:value={b.height} oninput={commit} />
      </label>
      <label class="slider">
        <span class="row"><span>Weight</span><strong class="num">{b.weight} kg</strong></span>
        <input type="range" min="40" max="150" bind:value={b.weight} oninput={commit} />
      </label>

      <dl class="result">
        <div><dt>Mannequin</dt><dd>{man.label}</dd></div>
        <div><dt>Tops and jackets</dt><dd class="num">{top}</dd></div>
        <div><dt>Trousers and skirts</dt><dd class="num">{bottom}</dd></div>
      </dl>
      <p class="tiny">
        Build comes from your height and weight ({buildOf(b)} for {b.sex === "man" ? "men" : "women"} at this ratio).
        Letter sizes follow the chest, waist and height columns most brands print; a brand's own chart can differ by a size.
      </p>

      <button class="linklike small tape-toggle" onclick={() => (showTape = !showTape)} aria-expanded={showTape}>
        {showTape ? "Hide" : "Add"} tape measurements for better sizes
      </button>
      {#if showTape}
        <div class="tape">
          <label class="field"><span>Chest</span><input type="number" placeholder={`about ${est.chest}`} bind:value={b.chest} oninput={commit} /></label>
          <label class="field"><span>Waist</span><input type="number" placeholder={`about ${est.waist}`} bind:value={b.waist} oninput={commit} /></label>
          <label class="field"><span>Hips</span><input type="number" placeholder={`about ${est.hips}`} bind:value={b.hips} oninput={commit} /></label>
          <p class="tiny">In centimetres. Empty fields are estimated from height and weight.</p>
        </div>
      {/if}

      <a class="btn primary big" href="#/room">Go to the fitting room</a>
    </section>

    <section aria-labelledby="photo">
      <h2 id="photo">Or try things on your own photos</h2>
      <p class="small muted">Stand straight against a plain wall, whole body in the frame, in fitted clothes. Add a photo from behind to see outfits from the back.</p>
      <div class="photos">
        <label class="drop">
          {#if frontUrl}<img src={frontUrl} alt="You, from the front" />{:else}<span><strong>Front photo</strong><br /><span class="tiny">Required</span></span>{/if}
          <input type="file" accept="image/*" onchange={(e) => pick(e, "front")} />
        </label>
        <label class="drop">
          {#if backUrl}<img src={backUrl} alt="You, from behind" />{:else}<span><strong>Back photo</strong><br /><span class="tiny">Optional</span></span>{/if}
          <input type="file" accept="image/*" onchange={(e) => pick(e, "back")} />
        </label>
      </div>
      <button class="btn" disabled={!front} onclick={usePhotos}>Use my photos</button>
      <p class="tiny">Your photos stay in this browser. They are sent to the image model only while it dresses you, and nowhere else.</p>
    </section>
  </div>
</div>

<style>
  .tape-toggle { justify-self: start; text-align: left; }
  .you { display: grid; grid-template-columns: minmax(280px, 440px) minmax(0, 1fr); gap: clamp(1.5rem, 4vw, 3.5rem); align-items: start; }
  .stage { position: sticky; top: 76px; display: grid; gap: 0.75rem; justify-items: center; }
  .forms { display: grid; gap: 2.5rem; max-width: 36rem; }
  header { display: grid; gap: 0.6rem; }
  header h1 { font-size: clamp(2.2rem, 5vw, 3.6rem); }
  section { display: grid; gap: 1rem; justify-items: start; }
  .body { justify-items: stretch; }
  .segmented.big { justify-self: start; }
  .segmented.big button { min-height: 48px; padding: 0 1.6rem; font-size: 1.05rem; }
  .slider { display: grid; gap: 0.35rem; }
  .slider .row { display: flex; justify-content: space-between; font-weight: 600; }
  .slider strong { font-size: 1.25rem; font-stretch: 112%; }
  .slider input { width: 100%; accent-color: var(--klein); height: 28px; }
  .result { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin: 0; }
  .result div { padding: 0.7rem 0.8rem; background: var(--card); border-radius: var(--radius); display: grid; gap: 0.15rem; }
  .result dt { font-size: 0.8rem; color: var(--ink-2); order: 2; }
  .result dd { margin: 0; font-size: 1.5rem; font-weight: 800; font-stretch: 120%; color: var(--klein); order: 1; }
  .body > .btn { justify-self: start; }
  .tape { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; }
  .tape p { grid-column: 1 / -1; }
  .photo-on { display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; padding: 0.8rem 1rem; background: var(--klein-tint); border-radius: var(--radius); }
  .photos { display: grid; grid-template-columns: repeat(2, minmax(0, 150px)); gap: 10px; }
  .drop { position: relative; display: grid; place-items: center; aspect-ratio: 3 / 4; border: 1px dashed var(--ink); border-radius: var(--radius); background: var(--card); text-align: center; cursor: pointer; overflow: hidden; }
  .drop:hover { background: var(--klein-tint); }
  .drop:focus-within { outline: 2px solid var(--klein); }
  .drop img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .drop input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  @media (max-width: 860px) {
    .you { grid-template-columns: 1fr; }
    .stage { position: static; max-width: 360px; margin-inline: auto; width: 100%; }
    .result { grid-template-columns: 1fr 1fr 1fr; }
    .result dd { font-size: 1.25rem; }
  }
</style>
