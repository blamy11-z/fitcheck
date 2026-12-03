<script lang="ts">
  import { onDestroy } from "svelte";
  import { app } from "./state.svelte";

  let { src: override, alt = "", compact = false, curtain }: { src?: { front?: string; back?: string }; alt?: string; compact?: boolean; curtain?: boolean } = $props();

  // what the mirror shows: a given picture, the last try-on, or the bare model
  const pics = $derived(override ?? {
    front: app.shown?.front ?? app.model.front,
    back: app.shown?.back ?? (app.shown ? undefined : app.model.back),
  });
  const current = $derived(app.view === "back" ? (pics.back ?? app.model.back ?? pics.front) : pics.front);
  const stale = $derived(!override && !!app.shown && !app.upToDate && !app.busy);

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
  const closed = $derived((curtain ?? !override) && !!app.busy && app.busy.what !== "piece");
</script>

<figure class="mirror" class:compact>
  <div class="glass" class:turning>
    {#key current}
      <img src={current} alt={alt || (app.view === "back" ? "The model seen from behind" : "The model seen from the front")} />
    {/key}
    {#if stale}
      <p class="note">You changed the outfit. Press <strong>Try it on</strong> to see it.</p>
    {/if}
  </div>

  <div class="curtain" class:closed aria-hidden={!closed}>
    <div class="half left"></div>
    <div class="half right"></div>
    {#if closed}
      <div class="busy" role="status" aria-live="polite">
        <span class="display">{app.busy?.label}</span>
        <span class="num">{secs} s</span>
        <span class="small">{app.busy?.what === "model" ? "Usually 15 to 40 seconds a side" : "Usually 10 to 40 seconds"}</span>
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
  @media (max-width: 860px) { .mirror { width: min(100%, 46dvh); } }
  .mirror.compact { box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.3); }
  .glass { position: absolute; inset: 0; }
  .glass img { width: 100%; height: 100%; object-fit: cover; animation: fade 0.35s ease; }
  .glass.turning { animation: turn 0.42s ease-in-out; }
  @keyframes turn {
    0% { transform: scaleX(1); }
    50% { transform: scaleX(0.04); }
    100% { transform: scaleX(1); }
  }
  @keyframes fade { from { opacity: 0.2; } to { opacity: 1; } }
  .note {
    position: absolute;
    left: 12px; right: 12px; top: 12px;
    padding: 0.55rem 0.8rem;
    background: rgba(255, 255, 255, 0.92);
    border-radius: var(--radius);
    font-size: 0.875rem;
  }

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
</style>
