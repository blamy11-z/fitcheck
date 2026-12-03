<script lang="ts">
  import { fitOf, recommend } from "./fit";
  import { app, sized } from "./state.svelte";
  import { SIZES, type Worn } from "./types";

  function verdict(w: Worn) {
    return fitOf(app.body, w.item, w.size);
  }
  const tone = (level: number) => (level < 0 || level > 4 ? "warn" : "");
</script>

<section class="outfit" aria-labelledby="wearing">
  <div class="head">
    <h2 id="wearing">Wearing</h2>
    {#if app.worn.length}
      <button class="linklike small" onclick={() => app.clearOutfit()}>Take everything off</button>
    {/if}
  </div>

  {#if !app.worn.length}
    <p class="empty muted">Nothing on yet. Pick pieces from the rail below, or start from a <a href="#/">style</a>.</p>
  {:else}
    <ul>
      {#each app.worn as w (w.item.id)}
        {@const v = verdict(w)}
        {@const rec = recommend(app.body, w.item)}
        <li>
          <img src={sized(w.item.img, 200)} alt="" width="64" height="80" />
          <div class="info">
            <div class="line">
              <span class="name"><strong>{w.item.brand}</strong> {w.item.name}</span>
              {#if w.item.link}<a class="tiny shop" href={w.item.link} target="_blank" rel="noopener">{w.item.price ?? "Shop"} ↗</a>{/if}
            </div>
            {#if rec && v}
              <div class="sizes" role="group" aria-label="Size of {w.item.name}">
                {#each SIZES as s}
                  <button
                    aria-pressed={(w.size ?? rec) === s}
                    class:rec={s === rec}
                    title={s === rec ? "Your size" : undefined}
                    onclick={() => app.setSize(w.item.id, s === rec ? undefined : s)}>{s}</button>
                {/each}
              </div>
              <div class="fit">
                <span class="label {tone(v.level)}">{v.label}</span>
                <span class="tiny">
                  {#if v.diff === 0}Your size is {rec}, cut {w.item.fit}.{:else}You'd normally take {rec}; this is {Math.abs(v.diff)} size{Math.abs(v.diff) > 1 ? "s" : ""} {v.diff > 0 ? "up" : "down"}.{/if}
                </span>
              </div>
            {:else}
              <span class="tiny">{w.item.kind === "shoes" ? "Shoes are shown at your size." : "One size."}</span>
            {/if}
          </div>
          <button class="off" aria-label="Take off {w.item.name}" onclick={() => app.takeOff(w.item.id)}>×</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; margin-bottom: 0.6rem; }
  .empty { padding: 1rem 0; }
  .empty a { color: var(--klein); font-weight: 600; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  li {
    display: grid;
    grid-template-columns: 64px 1fr auto;
    gap: 0.85rem;
    align-items: start;
    padding: 0.6rem;
    background: var(--card);
    border-radius: var(--radius);
  }
  li img { width: 64px; height: 80px; object-fit: cover; background: #fff; border-radius: 3px; }
  .info { display: grid; gap: 0.45rem; min-width: 0; }
  .line { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.2rem 0.6rem; }
  .name { font-weight: 500; line-height: 1.3; }
  .name strong { font-weight: 800; font-stretch: 110%; }
  .shop { color: var(--klein); font-weight: 600; text-decoration: none; white-space: nowrap; }
  .shop:hover { text-decoration: underline; }
  .sizes { display: flex; gap: 3px; flex-wrap: wrap; }
  .sizes button {
    position: relative;
    min-width: 40px;
    height: 34px;
    border: 1px solid var(--rule);
    border-radius: 3px;
    background: var(--card);
    font-size: 0.8rem;
    font-weight: 600;
    font-stretch: 112%;
  }
  .sizes button:hover { border-color: var(--ink); }
  .sizes button[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: #fff; }
  /* the size that fits the body gets a small Klein mark */
  .sizes button.rec::after {
    content: "";
    position: absolute;
    left: 50%; bottom: 3px;
    width: 4px; height: 4px;
    margin-left: -2px;
    border-radius: 50%;
    background: var(--klein);
  }
  .sizes button.rec[aria-pressed="true"]::after { background: #fff; }
  .fit { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .off {
    width: 36px; height: 36px;
    border: 0;
    background: transparent;
    font-size: 1.4rem;
    line-height: 1;
    color: var(--ink-3);
    border-radius: 50%;
  }
  .off:hover { background: rgba(0, 0, 0, 0.06); color: var(--ink); }
</style>
