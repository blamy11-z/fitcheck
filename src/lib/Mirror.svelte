<script lang="ts">
  import { onDestroy } from "svelte";
  import { app } from "./state.svelte";
  import type { Mannequin } from "./types";

  let {
    src: override,
    alt = "",
    compact = false,
    curtain,
    figure,
    height,
  }: {
    src?: { front?: string; back?: string };
    alt?: string;
    compact?: boolean;
    curtain?: boolean;
    /** The mannequin in the picture, to stand it to scale; defaults to the user's when showing their model. */
    figure?: Mannequin;
    /** Height in cm to stand the figure at; defaults to the user's. */
    height?: number;
  } = $props();

  // what the mirror shows: a given picture, the last try-on, or the bare model
  const pics = $derived(override ?? {
    front: app.shown?.front ?? app.model.front,
    back: app.shown?.back ?? (app.shown ? undefined : app.model.back),
  });
  const current = $derived(app.view === "back" ? (pics.back ?? (override ? pics.front : app.model.back) ?? pics.front) : pics.front);
  const stale = $derived(!override && !!app.shown && !app.upToDate && !app.busy);

  // Standing to scale. The stage is a wall 210 cm high above a floor line; the figure's feet go on the floor
  // and its head reaches the user's height. `top`/`bottom` say where head and feet are in the picture.
  const FLOOR = 0.965;
  const PER_CM = 0.94 / 210;
  const man = $derived(figure ?? (override ? undefined : app.model.mannequin));
  const cm = $derived(height ?? app.body.height);
  const place = $derived.by(() => {
    if (!man) return null;
    const size = (cm * PER_CM) / (man.bottom - man.top); // picture height, as a share of the stage
    return { size, top: FLOOR - man.bottom * size, left: (1 - size) / 2 };
  });
  const ticks = [150, 160, 170, 180, 190, 200];

  // a quick quarter-turn when the view flips
  let turning = $state(false);
  let lastView = app.view;
  $effect(() => {
    if (app.view !== lastView) {
      lastView = app.view;
      turning = true;
      setTimeout(() => (turning = false), 420);
    }
  });

  let now = $state(Date.now());
  const tick = setInterval(() => (now = Date.now()), 500);
  onDestroy(() => clearInterval(tick));
  const secs = $derived(app.busy ? Math.max(0, Math.floor((now - app.busy.started) / 1000)) : 0);
  const closed = $derived((curtain ?? !override) && !!app.busy);
</script>

<figure class="mirror" class:compact class:scaled={!!place}>
  <div class="glass" class:turning>
    {#if place}
      <div class="ruler" aria-hidden="true">
        {#each ticks as t}
          <span class="tick" style="top:{(FLOOR - t * PER_CM) * 100}%"><span>{t}</span></span>
        {/each}
        <span class="you" style="top:{(FLOOR - cm * PER_CM) * 100}%"><span class="num">{cm} cm</span></span>
        <span class="floor" style="top:{FLOOR * 100}%"></span>
      </div>
    {/if}
    {#key current}
      <img
        src={current}
        alt={alt || (app.view === "back" ? "The model seen from behind" : "The model seen from the front")}
        style={place ? `height:${place.size * 100}%;width:${place.size * 100}%;top:${place.top * 100}%;left:${place.left * 100}%` : ""} />
    {/key}
    {#if stale}
      <p class="note">You changed the outfit. Press <strong>Try it on</strong> to see it.</p>
    {/if}
    {#if !override && app.error && !app.busy}
      <p class="note bad" role="alert">The try-on didn't work. See why below the mirror.</p>
    {/if}
  </div>

  <div class="curtain" class:closed aria-hidden={!closed}>
    <div class="half left"></div>
    <div class="half right"></div>
    {#if closed}
      <div class="busy" role="status" aria-live="polite">
        <span class="display">{app.busy?.label}</span>
        <span class="num">{secs} s</span>
        <span class="small">Usually 10 to 40 seconds</span>
      </div>
    {/if}
  </div>
</figure>

<style>
  .mirror {
    position: relative;
    margin: 0;
    aspect-ratio: 3 / 4;
    width: min(100%, calc((100dvh - 150px) * 0.75));
    border-radius: 4px;
    overflow: hidden;
    background: var(--stage);
    /* a thin frame like a fitting-room mirror */
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.5), 0 0 0 6px var(--card), 0 0 0 7px rgba(0, 0, 0, 0.18);
    margin-inline: auto;
  }
  /* the mannequin pictures are shot on this grey, so a figure stood to scale blends into the wall */
  .mirror.scaled { background: linear-gradient(180deg, #e9e8e6 0%, #e4e3e1 96.5%, #d6d4d1 96.5%); }
  @media (max-width: 860px) { .mirror { width: min(100%, 46dvh); } }
  .mirror.compact { box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.3); }
  .glass { position: absolute; inset: 0; }
  .glass img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: fade 0.35s ease; }
  .scaled .glass img {
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent), linear-gradient(180deg, transparent, #000 4%, #000 97%, transparent);
    -webkit-mask-composite: source-in;
    mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent), linear-gradient(180deg, transparent, #000 4%, #000 97%, transparent);
    mask-composite: intersect;
    transition: height 0.4s ease, width 0.4s ease, top 0.4s ease, left 0.4s ease;
  }
  .glass.turning { animation: turn 0.42s ease-in-out; }
  @keyframes turn {
    0% { transform: scaleX(1); }
    50% { transform: scaleX(0.04); }
    100% { transform: scaleX(1); }
  }
  @keyframes fade { from { opacity: 0.2; } to { opacity: 1; } }

  /* height chart on the wall */
  .ruler { position: absolute; inset: 0; pointer-events: none; }
  .tick { position: absolute; left: 0; right: 0; border-top: 1px solid rgba(0, 0, 0, 0.07); }
  .tick span { position: absolute; left: 8px; top: 2px; font-size: 0.7rem; color: rgba(0, 0, 0, 0.35); font-variant-numeric: tabular-nums; }
  .you { position: absolute; left: 0; right: 0; border-top: 1px dashed var(--klein); transition: top 0.4s ease; }
  .you span { position: absolute; right: 8px; top: -1.35rem; font-size: 0.75rem; font-weight: 700; color: var(--klein); }
  .floor { position: absolute; left: 0; right: 0; border-top: 1px solid rgba(0, 0, 0, 0.12); }

  .note {
    position: absolute;
    left: 12px; right: 12px; top: 12px;
    margin: 0;
    padding: 0.55rem 0.8rem;
    background: rgba(255, 255, 255, 0.94);
    border-radius: var(--radius);
    font-size: 0.875rem;
  }
  .note.bad { top: auto; bottom: 12px; background: #fff; border-left: 4px solid var(--warn, #b3261e); }

  /* the fitting-room curtain: closes while the model works, opens on the new look */
  .curtain { position: absolute; inset: 0; pointer-events: none; }
  .half {
    position: absolute;
    top: 0; bottom: 0;
    width: 50.5%;
    background:
      repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.07) 0 9px, rgba(0, 0, 0, 0.16) 9px 22px, rgba(255, 255, 255, 0.04) 22px 30px),
      linear-gradient(180deg, var(--klein) 0%, var(--klein-deep) 100%);
    transition: transform 0.7s cubic-bezier(0.7, 0, 0.2, 1);
  }
  .left { left: 0; transform: translateX(-101%); }
  .right { right: 0; transform: translateX(101%); }
  .closed .left, .closed .right { transform: translateX(0); }
  .closed { pointer-events: auto; }
  .busy {
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    gap: 0.4rem;
    text-align: center;
    color: #fff;
    animation: fade 0.5s 0.4s both;
  }
  .busy .display { font-size: clamp(1.5rem, 3.4vw, 2.2rem); }
  .busy .num { font-size: 1.1rem; font-weight: 600; }
  .busy .small { opacity: 0.8; }
  @media (prefers-reduced-motion: reduce) {
    .scaled .glass img, .you { transition: none; }
  }
</style>
