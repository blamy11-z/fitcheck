<script lang="ts">
  import Mirror from "../lib/Mirror.svelte";
  import Problem from "../lib/Problem.svelte";
  import { estimate } from "../lib/fit";
  import { app, gen, PRESETS } from "../lib/state.svelte";
  import type { Body, Sex } from "../lib/types";

  const SKIN = ["very fair", "fair", "light olive", "medium brown", "dark brown", "deep dark brown"];
  const SKIN_HEX = ["#f3d9c9", "#e6bfa2", "#c99a72", "#9a6a45", "#6b442a", "#3f2717"];
  const HAIR = {
    man: ["short dark brown hair", "short black hair", "short blonde hair", "short black curly hair", "buzz cut", "medium-length wavy brown hair tucked behind the ears", "shaved head"],
    woman: ["dark hair tied back in a bun", "blonde hair tied back in a low bun", "short bob haircut", "short natural afro hair", "black hair in a high ponytail", "red hair tied back"],
  };

  let b = $state<Body>({ ...app.body });
  let showTape = $state(!!(app.body.chest || app.body.waist || app.body.hips));
  const est = $derived(estimate(b));

  function setSex(s: Sex) {
    b.sex = s;
    if (!HAIR[s].includes(b.hair)) b.hair = HAIR[s][0];
  }

  // own photos
  let front = $state<Blob | null>(null);
  let back = $state<Blob | null>(null);
  let frontUrl = $derived(front ? URL.createObjectURL(front) : null);
  let backUrl = $derived(back ? URL.createObjectURL(back) : null);

  async function pick(e: Event, which: "front" | "back") {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    const blob = await portrait(f);
    if (which === "front") front = blob;
    else back = blob;
  }
  async function usePhotos() {
    if (!front) return;
    await app.saveBody($state.snapshot(b) as Body);
    await app.setModelBlobs("photo", front, back ?? undefined);
    location.hash = "#/room";
  }
  async function build() {
    await app.buildModel($state.snapshot(b) as Body);
    if (!app.error) location.hash = "#/room";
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
    <Mirror src={{ front: app.model.front, back: app.model.back }} curtain />
    <div class="segmented" role="group" aria-label="View">
      <button aria-pressed={app.view === "front"} onclick={() => (app.view = "front")}>Front</button>
      <button aria-pressed={app.view === "back"} onclick={() => (app.view = "back")}>Back</button>
    </div>
  </div>

  <div class="forms">
    <header>
      <h1 class="display">Your model</h1>
      <p class="muted">Clothes are tried on this body. The closer it is to yours, the more the try-on tells you.</p>
    </header>

    <section aria-labelledby="ready">
      <h2 id="ready">Start from a body like yours</h2>
      <ul class="presets">
        {#each PRESETS as p}
          <li>
            <button aria-pressed={app.model.presetId === p.id} onclick={() => app.usePreset(p.id)}>
              <img src={gen(`avatars/${p.id}-front.webp`)} alt="" width="96" height="128" loading="lazy" />
              <span class="small"><strong>{p.label}</strong><br /><span class="tiny">{p.weight} kg</span></span>
            </button>
          </li>
        {/each}
      </ul>
    </section>

    <section aria-labelledby="build">
      <h2 id="build">Or build one from your measurements</h2>
      <div class="grid">
        <div class="field">
          <span>Body</span>
          <div class="segmented" role="group" aria-label="Body">
            <button aria-pressed={b.sex === "man"} onclick={() => setSex("man")}>Man</button>
            <button aria-pressed={b.sex === "woman"} onclick={() => setSex("woman")}>Woman</button>
          </div>
        </div>
        <label class="field">
          <span>Age</span>
          <input type="number" min="14" max="90" bind:value={b.age} />
        </label>
        <label class="field wide">
          <span>Height <strong class="num">{b.height} cm</strong></span>
          <input type="range" min="145" max="210" bind:value={b.height} />
        </label>
        <label class="field wide">
          <span>Weight <strong class="num">{b.weight} kg</strong></span>
          <input type="range" min="38" max="150" bind:value={b.weight} />
        </label>
        <div class="field wide">
          <span>Skin tone</span>
          <div class="swatches" role="radiogroup" aria-label="Skin tone">
            {#each SKIN as s, i}
              <button role="radio" aria-checked={b.skin === s} aria-label={s} title={s} style="--c:{SKIN_HEX[i]}" onclick={() => (b.skin = s)}></button>
            {/each}
          </div>
        </div>
        <label class="field wide">
          <span>Hair</span>
          <select bind:value={b.hair}>
            {#each HAIR[b.sex] as h}<option value={h}>{h[0].toUpperCase() + h.slice(1)}</option>{/each}
          </select>
        </label>
      </div>

      <button class="linklike small" onclick={() => (showTape = !showTape)} aria-expanded={showTape}>
        {showTape ? "Hide" : "Add"} tape measurements for better sizes
      </button>
      {#if showTape}
        <div class="tape">
          <label class="field"><span>Chest</span><input type="number" placeholder={`about ${est.chest}`} bind:value={b.chest} /></label>
          <label class="field"><span>Waist</span><input type="number" placeholder={`about ${est.waist}`} bind:value={b.waist} /></label>
          <label class="field"><span>Hips</span><input type="number" placeholder={`about ${est.hips}`} bind:value={b.hips} /></label>
          <p class="tiny">In centimetres. Empty fields are estimated from height and weight.</p>
        </div>
      {/if}

      <div class="row">
        <button class="btn primary big" disabled={!!app.busy} onclick={build}>
          {app.busy?.what === "model" ? "Building…" : "Build my model"}
        </button>
        <button class="btn" onclick={() => app.saveBody($state.snapshot(b) as Body)}>Only save sizes</button>
      </div>
      <p class="tiny">Building uses two runs (front and back). Sizes in the fitting room follow these numbers when you use your own model.</p>
      <Problem />
    </section>

    <section aria-labelledby="photo">
      <h2 id="photo">Or use your own photos</h2>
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
  .you { display: grid; grid-template-columns: minmax(280px, 400px) minmax(0, 1fr); gap: clamp(1.5rem, 4vw, 3.5rem); align-items: start; }
  .stage { position: sticky; top: 76px; display: grid; gap: 0.75rem; justify-items: center; }
  .forms { display: grid; gap: 2.25rem; max-width: 40rem; }
  header { display: grid; gap: 0.6rem; }
  header h1 { font-size: clamp(2.2rem, 5vw, 3.6rem); }
  section { display: grid; gap: 0.9rem; }
  .presets { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
  .presets button { display: grid; gap: 0.35rem; width: 100%; padding: 0 0 0.5rem; border: 1px solid transparent; border-radius: var(--radius); background: var(--card); text-align: left; overflow: hidden; }
  .presets button > span { padding: 0 0.5rem; }
  .presets button:hover { border-color: var(--ink); }
  .presets button[aria-pressed="true"] { border-color: var(--klein); box-shadow: inset 0 0 0 1px var(--klein); }
  .presets img { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--stage); }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 1.25rem; }
  .wide { grid-column: 1 / -1; }
  .field > span { display: flex; justify-content: space-between; }
  .swatches { display: flex; gap: 8px; }
  .swatches button { width: 40px; height: 40px; border-radius: 50%; border: 2px solid transparent; background: var(--c); box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15); }
  .swatches button[aria-checked="true"] { border-color: var(--klein); box-shadow: 0 0 0 2px var(--paper), 0 0 0 4px var(--klein); }
  .tape { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; }
  .tape p { grid-column: 1 / -1; }
  .row { display: flex; gap: 0.75rem; flex-wrap: wrap; }
  .photos { display: grid; grid-template-columns: repeat(2, minmax(0, 160px)); gap: 10px; }
  .drop { position: relative; display: grid; place-items: center; aspect-ratio: 3 / 4; border: 1px dashed var(--ink); border-radius: var(--radius); background: var(--card); text-align: center; cursor: pointer; overflow: hidden; }
  .drop:hover { background: var(--klein-tint); }
  .drop:focus-within { outline: 2px solid var(--klein); }
  .drop img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .drop input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  @media (max-width: 860px) {
    .you { grid-template-columns: 1fr; }
    .stage { position: static; max-width: 340px; margin-inline: auto; width: 100%; }
  }
</style>
