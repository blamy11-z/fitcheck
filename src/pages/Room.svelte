<script lang="ts">
  import Mirror from "../lib/Mirror.svelte";
  import Outfit from "../lib/Outfit.svelte";
  import Rail from "../lib/Rail.svelte";
  import Problem from "../lib/Problem.svelte";
  import { app } from "../lib/state.svelte";

  const man = $derived(app.model.mannequin);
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
      {:else}
        <!-- next to the mirror so it stays on screen while you browse the rail; a bar at the bottom on phones -->
        <div class="go" class:waiting={app.worn.length > 0}>
          <button class="btn primary big" disabled={!canTry} onclick={() => app.tryOn()}>
            {app.busy?.what === "front" ? "Trying it on…" : app.worn.length ? `Try on ${app.worn.length} piece${app.worn.length > 1 ? "s" : ""}` : "Try it on"}
          </button>
        </div>
      {/if}
    </div>
    <p class="tiny caption">
      {#if app.shown?.ready && app.upToDate}
        A ready-made look. Change a size or a piece to try your own.
      {:else if app.shown?.engine && app.upToDate}
        Made by {app.engineName(app.shown.engine)} in {app.shown.secs} s.
        It's an AI picture: use it to judge colours, proportions and fit, not exact details.
      {:else if app.worn.length && !app.busy}
        Takes one free try-on{app.worn.length > 3 ? ", made in two passes" : ""}{app.left !== undefined ? `; ${app.left} left today on the shared pool` : ""}.
        On the {man ? `${man.label.toLowerCase()} mannequin at ${app.body.height} cm` : "your photos"}. <a href="#/model">Change</a>
      {:else}
        {man ? `${man.label} ${man.sex === "man" ? "male" : "female"} mannequin at ${app.body.height} cm, ${app.body.weight} kg.` : "Your own photos."}
        <a href="#/model">Change</a>
      {/if}
    </p>
    <Problem />
  </div>

  <div class="side">
    <Outfit />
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
  .go { display: flex; }
  @media (max-width: 860px) {
    .room { grid-template-columns: 1fr; }
    .stage { position: static; max-width: 460px; margin-inline: auto; width: 100%; }
    .go.waiting {
      position: fixed;
      left: 0; right: 0;
      bottom: calc(52px + env(safe-area-inset-bottom));
      z-index: 5;
      padding: 0.6rem 16px;
      background: linear-gradient(transparent, var(--paper) 35%);
    }
    .go.waiting .btn { flex: 1; }
    .room:has(.go.waiting) { padding-bottom: 72px; }
  }
  @media (min-width: 721px) and (max-width: 860px) { .go.waiting { bottom: 0; } }
</style>
