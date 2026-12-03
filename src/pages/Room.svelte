<script lang="ts">
  import Mirror from "../lib/Mirror.svelte";
  import Outfit from "../lib/Outfit.svelte";
  import Rail from "../lib/Rail.svelte";
  import Problem from "../lib/Problem.svelte";
  import { app, PRESETS } from "../lib/state.svelte";

  const preset = $derived(app.model.presetId ? PRESETS.find((p) => p.id === app.model.presetId) : undefined);
  const canTry = $derived(app.worn.length > 0 && !app.upToDate && !app.busy);
</script>

<div class="room">
  <div class="stage">
    <Mirror />
    <div class="controls">
      <div class="views segmented" role="group" aria-label="View">
        <button aria-pressed={app.view === "front"} onclick={() => app.view === "back" && app.turnAround()}>Front</button>
        <button aria-pressed={app.view === "back"} disabled={!!app.busy} onclick={() => app.view === "front" && app.turnAround()}>Back</button>
      </div>
      {#if app.upToDate}
        <button class="btn" disabled={app.saved || !!app.busy} onclick={() => app.saveLook()}>{app.saved ? "Saved to Looks" : "Save look"}</button>
      {/if}
    </div>
    <p class="tiny caption">
      {#if app.shown?.ready && app.upToDate}
        A ready-made look on a {preset?.label.toLowerCase()} model. Change a size or a piece to try your own.
      {:else if app.shown?.engine && app.upToDate}
        Made by {app.engineName(app.shown.engine)} in {app.shown.secs} s.
        It's an AI picture: use it to judge colours, proportions and fit, not exact details.
      {:else}
        Model: {preset ? `${preset.label}, ${preset.weight} kg` : app.model.source === "photo" ? "your photo" : "built from your measurements"}.
        <a href="#/model">Change</a>
      {/if}
    </p>
  </div>

  <div class="side">
    <Outfit />
    <div class="go">
      <button class="btn primary big" disabled={!canTry} onclick={() => app.tryOn()}>
        {app.busy?.what === "front" ? "Trying it on…" : app.upToDate ? "Tried on" : "Try it on"}
      </button>
      {#if app.worn.length && !app.upToDate}
        <span class="tiny">One try-on from today's free allowance{app.worn.length > 3 ? ", in two passes" : ""}.</span>
      {/if}
    </div>
    <Problem />
    <Rail />
  </div>
</div>

<style>
  .room {
    display: grid;
    grid-template-columns: minmax(300px, 440px) minmax(0, 1fr);
    gap: clamp(1.25rem, 3vw, 2.75rem);
    align-items: start;
  }
  .stage { position: sticky; top: 76px; display: grid; gap: 0.9rem; }
  .controls { display: flex; justify-content: space-between; gap: 0.75rem; flex-wrap: wrap; }
  .caption a { color: var(--klein); font-weight: 600; }
  .side { display: grid; gap: 1.5rem; min-width: 0; }
  .go { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
  @media (max-width: 860px) {
    .room { grid-template-columns: 1fr; }
    .stage { position: static; max-width: 460px; margin-inline: auto; width: 100%; }
    .go { position: sticky; bottom: calc(52px + env(safe-area-inset-bottom)); z-index: 5; padding: 0.75rem 0; background: linear-gradient(transparent, var(--paper) 30%); }
    .go .btn { flex: 1; }
  }
  @media (min-width: 721px) and (max-width: 860px) { .go { bottom: 0; } }
</style>
