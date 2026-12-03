<script lang="ts">
  import Mirror from "../lib/Mirror.svelte";
  import { app, CATALOG, gen, STYLES } from "../lib/state.svelte";

  let active = $state(STYLES[0]);
  let side = $state<"front" | "back">("front");
  const pieces = $derived(active.look.map((id) => CATALOG.find((i) => i.id === id)!));

  function wear() {
    app.wearLook(active);
    location.hash = "#/room";
  }
</script>

<div class="styles">
  <div class="intro">
    <h1 class="display">Try it on before you buy it.</h1>
    <p class="lede muted">
      Put together a whole outfit on a model with your height and build, see it from the front and from behind, in the size you'd order.
      Then buy only what works, instead of ordering five things to send four back.
    </p>
  </div>

  <div class="show">
    <div class="preview">
      <Mirror src={{ front: gen(`looks/${active.id}-${side}.webp`) }} alt="{active.name} look, {side} view" />
      <div class="segmented" role="group" aria-label="View">
        <button aria-pressed={side === "front"} onclick={() => (side = "front")}>Front</button>
        <button aria-pressed={side === "back"} onclick={() => (side = "back")}>Back</button>
      </div>
    </div>

    <div class="pick">
      <ol class="names" aria-label="Styles">
        {#each STYLES as s (s.id)}
          <li>
            <button
              class="display"
              aria-current={active.id === s.id}
              onmouseenter={() => (active = s)}
              onfocus={() => (active = s)}
              onclick={() => (active = s)}>{s.name}</button>
          </li>
        {/each}
      </ol>

      <div class="detail" aria-live="polite">
        <p class="blurb">{active.blurb}</p>
        <ul class="rules">
          {#each active.rules as r}<li>{r}</li>{/each}
        </ul>
        <ul class="pieces" aria-label="Pieces in this look">
          {#each pieces as p}
            <li><img src={p.img} alt="" width="72" height="72" /><span class="tiny">{p.name}</span></li>
          {/each}
        </ul>
        <div class="cta">
          <button class="btn primary big" onclick={wear}>Wear this look</button>
          <a class="btn quiet" href="#/model">Use a body like mine first</a>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .styles { display: grid; gap: clamp(1.5rem, 4vw, 3rem); }
  .intro { display: grid; gap: 1rem; max-width: 52rem; }
  .intro h1 { font-size: clamp(2.4rem, 6.2vw, 5.2rem); }
  .lede { font-size: 1.1rem; max-width: 40rem; }

  .show {
    display: grid;
    grid-template-columns: minmax(280px, 420px) minmax(0, 1fr);
    gap: clamp(1.5rem, 4vw, 4rem);
    align-items: start;
  }
  .preview { display: grid; gap: 0.75rem; justify-items: center; position: sticky; top: 76px; }

  .pick { display: grid; gap: 1.75rem; align-items: start; }
  @media (min-width: 1180px) {
    .pick { grid-template-columns: auto minmax(280px, 360px); }
    .detail { position: sticky; top: 76px; border-top: 0; border-left: 1px solid var(--rule); padding: 0.4rem 0 0 1.5rem; }
  }
  .names { list-style: none; margin: 0; padding: 0; display: grid; }
  .names button {
    display: block;
    width: 100%;
    padding: 0.08em 0;
    border: 0;
    background: none;
    text-align: left;
    font-size: clamp(2rem, 4.6vw, 4.1rem);
    color: rgba(0, 0, 0, 0.22);
    transition: color 0.2s;
  }
  .names button:hover, .names button:focus-visible { color: var(--ink); outline: none; }
  .names button[aria-current="true"] { color: var(--klein); }

  .detail { display: grid; gap: 1rem; padding-top: 1rem; border-top: 1px solid var(--rule); max-width: 38rem; }
  .blurb { font-size: 1.15rem; font-weight: 600; }
  .rules { margin: 0; padding-left: 1.1rem; display: grid; gap: 0.2rem; color: var(--ink-2); }
  .pieces { list-style: none; margin: 0; padding: 0; display: flex; gap: 8px; flex-wrap: wrap; }
  .pieces li { display: grid; gap: 4px; width: 92px; }
  .pieces img { width: 92px; height: 92px; object-fit: contain; background: #fff; border-radius: 4px; }
  .cta { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }

  @media (max-width: 860px) {
    .show { grid-template-columns: 1fr; }
    .preview { position: static; max-width: 380px; margin-inline: auto; width: 100%; }
    .names { display: flex; flex-wrap: wrap; gap: 0 0.6em; }
    .names button { width: auto; font-size: clamp(1.7rem, 8vw, 2.6rem); }
  }
</style>
