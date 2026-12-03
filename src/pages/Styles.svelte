<script lang="ts">
  import Mirror from "../lib/Mirror.svelte";
  import { CATALOG, app, gen, MANNEQUINS, sized, STYLES } from "../lib/state.svelte";
  import type { Sex, Style } from "../lib/types";

  /** How long each look stays up before the preview turns to the other one. */
  const SWAP = 5000;
  const sexesOf = (s: Style): Sex[] => {
    const has = (["man", "woman"] as Sex[]).filter((x) => s.looks[x]?.length);
    return s.lead === "woman" ? has.reverse() : has;
  };

  // "both" alternates the men's and women's looks of a style; Men or Women holds one
  let mode = $state<"both" | Sex>("both");
  const list = $derived(mode === "both" ? STYLES : STYLES.filter((s) => s.looks[mode as Sex]?.length));
  let activeId = $state(STYLES[0].id);
  const active = $derived(list.find((s) => s.id === activeId) ?? list[0]);
  let shown = $state<Sex>(sexesOf(STYLES[0])[0]);
  const sex = $derived<Sex>(mode !== "both" ? mode : active.looks[shown]?.length ? shown : sexesOf(active)[0]);
  const alternating = $derived(mode === "both" && sexesOf(active).length > 1);

  function choose(id: string) {
    if (id === active.id) return;
    activeId = id;
    shown = sexesOf(STYLES.find((s) => s.id === id)!)[0];
  }

  // pointer or focus on the look pauses the swapping, so it doesn't change under the reader or the button
  let hold = $state(false);
  $effect(() => {
    if (!alternating || hold) return;
    const now = sex;
    void active.id;
    const t = setTimeout(() => (shown = now === "man" ? "woman" : "man"), SWAP);
    return () => clearTimeout(t);
  });

  let side = $state<"front" | "back">("front");
  const pieces = $derived((active.looks[sex] ?? []).map((id) => CATALOG.find((i) => i.id === id)!).filter(Boolean));
  const figure = $derived(MANNEQUINS.find((m) => m.sex === sex && m.build === "average"));

  // the other look's pictures load in the background, so the swap doesn't flash empty tiles
  $effect(() => {
    for (const x of sexesOf(active))
      for (const id of active.looks[x] ?? []) {
        const i = CATALOG.find((c) => c.id === id);
        if (i) new Image().src = sized(i.img, 400);
      }
  });

  // a look's photo exists once it has been generated; until then the mirror shows the pieces laid out
  let missing = $state<Record<string, boolean>>({});
  const key = $derived(`${active.id}-${sex}-${side}`);
  const photo = $derived(gen(`looks/${key}.webp`));
  $effect(() => {
    const k = key;
    if (k in missing) return;
    const img = new Image();
    img.onload = () => (missing[k] = false);
    img.onerror = () => (missing[k] = true);
    img.src = gen(`looks/${k}.webp`);
  });

  async function wear() {
    const s = sex;
    if (s !== app.sex) await app.setBody({ sex: s, height: s === "man" ? 178 : 166, weight: s === "man" ? 72 : 58 });
    app.wearLook(active);
    location.hash = "#/room";
  }
</script>

<div class="styles">
  <div class="intro">
    <h1 class="display">Try it on before you buy it.</h1>
    <p class="lede muted">
      Real pieces from real shops, on a mannequin with your height and build, from the front and from behind, in the size you'd order.
      Then buy only what works, instead of ordering three sizes and sending two back.
    </p>
  </div>

  <div class="show">
    <div class="preview" role="group" aria-label="{active.name}, {sex === 'man' ? "men's" : "women's"} look"
      onpointerenter={() => (hold = true)} onpointerleave={() => (hold = false)}>
      {#if missing[key] === false}
        <Mirror src={{ front: photo }} {figure} height={sex === "man" ? 182 : 170} alt="{active.name}, {sex === 'man' ? "men's" : "women's"} look, {side} view" />
      {:else}
        {#key `${active.id}-${sex}`}
          <figure class="board" aria-label="Pieces in the {sex === 'man' ? "men's" : "women's"} {active.name} look">
            {#each pieces as p (p.id)}<img src={sized(p.img, 400)} alt="" />{/each}
          </figure>
        {/key}
      {/if}
      <p class="now">
        <span>{sex === "man" ? "Men's look" : "Women's look"}</span>
        {#if alternating}
          {#key `${active.id}-${sex}-${hold}`}<i class="clock" class:held={hold} style="--swap: {SWAP}ms" aria-hidden="true"></i>{/key}
          <span class="muted">{hold ? "paused" : sex === "man" ? "women's next" : "men's next"}</span>
        {/if}
      </p>
      <div class="segmented" role="group" aria-label="View">
        <button aria-pressed={side === "front"} onclick={() => (side = "front")}>Front</button>
        <button aria-pressed={side === "back"} onclick={() => (side = "back")}>Back</button>
      </div>
    </div>

    <div class="pick">
      <div class="who segmented" role="group" aria-label="Looks for">
        <button aria-pressed={mode === "both"} onclick={() => (mode = "both")}>Men and women</button>
        <button aria-pressed={mode === "man"} onclick={() => (mode = "man")}>Men</button>
        <button aria-pressed={mode === "woman"} onclick={() => (mode = "woman")}>Women</button>
      </div>
      <ol class="names" aria-label="Styles">
        {#each list as s (s.id)}
          <li>
            <button
              class="display"
              aria-current={active.id === s.id}
              onmouseenter={() => choose(s.id)}
              onfocus={() => choose(s.id)}
              onclick={() => choose(s.id)}>{s.name}</button>
          </li>
        {/each}
      </ol>

      <div class="detail" aria-live="polite" onpointerenter={() => (hold = true)} onpointerleave={() => (hold = false)}
        onfocusin={() => (hold = true)} onfocusout={() => (hold = false)}>
        <p class="blurb">{active.blurb}</p>
        <ul class="rules">
          {#each active.rules as r}<li>{r}</li>{/each}
        </ul>
        <ul class="pieces" aria-label="Pieces in this look">
          {#each pieces as p (p.id)}
            <li>
              <img src={sized(p.img, 240)} alt="" width="92" height="115" />
              <span class="tiny"><strong>{p.brand}</strong><br />{p.name}</span>
            </li>
          {/each}
        </ul>
        <div class="cta">
          <button class="btn primary big" onclick={wear}>Wear the {sex === "man" ? "men's" : "women's"} look</button>
          <a class="btn quiet" href="#/model">Set my height and weight first</a>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .styles { display: grid; gap: clamp(1.5rem, 4vw, 3rem); }
  .intro { display: grid; gap: 1rem; max-width: 52rem; }
  .intro h1 { font-size: clamp(2.4rem, 6.2vw, 5.2rem); }
  .lede { font-size: 1.1rem; max-width: 42rem; }

  .show {
    display: grid;
    grid-template-columns: minmax(280px, 420px) minmax(0, 1fr);
    gap: clamp(1.5rem, 4vw, 4rem);
    align-items: start;
  }
  .preview { display: grid; gap: 0.75rem; justify-items: center; position: sticky; top: 76px; }
  /* until a look is photographed: its pieces pinned up inside the mirror frame */
  .board {
    margin: 0;
    width: min(100%, calc((100dvh - 150px) * 0.75));
    aspect-ratio: 3 / 4;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-auto-rows: 1fr;
    gap: 6px;
    padding: 6px;
    background: var(--card);
    border-radius: 4px;
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5), 0 0 0 6px var(--card), 0 0 0 7px rgba(0, 0, 0, 0.18);
  }
  .board { animation: swap 0.45s ease both; }
  @keyframes swap { from { opacity: 0; transform: scale(0.985); } to { opacity: 1; transform: none; } }
  .now { margin: 0; display: flex; align-items: center; gap: 0.6rem; font-size: 0.9rem; font-weight: 600; width: 100%; }
  .now .muted { font-weight: 400; }
  /* fills while a look is up; full when the other one comes in */
  .clock { flex: 1; height: 2px; background: var(--rule); position: relative; overflow: hidden; }
  .clock::after { content: ""; position: absolute; inset: 0; background: var(--klein); transform-origin: left; animation: fill var(--swap) linear both; }
  .clock.held::after { animation-play-state: paused; opacity: 0.4; }
  @keyframes fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @media (prefers-reduced-motion: reduce) {
    .board { animation: none; }
    .clock::after { animation: none; transform: scaleX(1); opacity: 0.3; }
  }
  .board img { width: 100%; height: 100%; object-fit: cover; background: #fff; min-height: 0; }
  .board img:last-child:nth-child(odd) { grid-column: span 2; object-fit: contain; }

  .pick { display: grid; gap: 1.25rem; align-items: start; }
  @media (min-width: 1180px) {
    .pick { grid-template-columns: auto minmax(280px, 360px); }
    .who { grid-column: 1 / -1; }
    .detail { position: sticky; top: 76px; border-top: 0; border-left: 1px solid var(--rule); padding: 0.4rem 0 0 1.5rem; }
  }
  .who { justify-self: start; }
  .names { list-style: none; margin: 0; padding: 0; display: grid; }
  .names button {
    display: block;
    width: 100%;
    padding: 0.04em 0;
    border: 0;
    background: none;
    text-align: left;
    font-size: clamp(1.8rem, 3.6vw, 3.2rem);
    color: rgba(0, 0, 0, 0.22);
    transition: color 0.2s;
  }
  .names button:hover, .names button:focus-visible { color: var(--ink); outline: none; }
  .names button[aria-current="true"] { color: var(--klein); }

  .detail { display: grid; gap: 1rem; padding-top: 1rem; border-top: 1px solid var(--rule); max-width: 38rem; }
  .blurb { font-size: 1.15rem; font-weight: 600; }
  .rules { margin: 0; padding-left: 1.1rem; display: grid; gap: 0.2rem; color: var(--ink-2); }
  .pieces { list-style: none; margin: 0; padding: 0; display: flex; gap: 8px; flex-wrap: wrap; }
  .pieces li { display: grid; gap: 4px; width: 92px; align-content: start; }
  .pieces img { width: 92px; height: 115px; object-fit: cover; background: #fff; border-radius: 4px; }
  .pieces .tiny { line-height: 1.25; }
  .cta { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }

  @media (max-width: 860px) {
    .show { grid-template-columns: 1fr; }
    .preview { position: static; max-width: 380px; margin-inline: auto; width: 100%; }
    .board { width: 100%; }
    .names { display: flex; flex-wrap: wrap; gap: 0 0.6em; }
    .names button { width: auto; font-size: clamp(1.6rem, 7.5vw, 2.4rem); }
  }
</style>
