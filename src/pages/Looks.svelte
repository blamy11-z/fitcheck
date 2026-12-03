<script lang="ts">
  import type { LookRec } from "../lib/db";
  import { app, sized } from "../lib/state.svelte";

  const urls = new Map<string, { front: string; back?: string }>();
  function pics(l: LookRec) {
    let u = urls.get(l.id);
    if (!u) {
      u = { front: URL.createObjectURL(l.front), back: l.back && URL.createObjectURL(l.back) };
      urls.set(l.id, u);
    }
    return u;
  }
  let flipped = $state<Record<string, boolean>>({});

  const itemOf = (id: string) => app.items.find((i) => i.id === id);

  // what trying on saved: pieces ruled out before ordering, and pieces settled in one size
  const stats = $derived.by(() => {
    let skipped = 0, buying = 0, sized = 0;
    for (const l of app.looks) {
      for (const o of l.outfit) {
        const v = l.verdict[o.itemId];
        if (v === "skip") skipped++;
        if (v === "buy") {
          buying++;
          const sizesTried = new Set(app.looks.filter((x) => x.outfit.some((p) => p.itemId === o.itemId)).map((x) => x.outfit.find((p) => p.itemId === o.itemId)!.size ?? "rec"));
          if (sizesTried.size > 1) sized++;
        }
      }
    }
    return { looks: app.looks.length, skipped, buying, sized };
  });

  function open(l: LookRec) {
    app.reopen(l);
    location.hash = "#/room";
  }
</script>

<div class="looks">
  <header>
    <h1 class="display">Looks</h1>
    <p class="muted">Saved try-ons. Mark each piece as one you'll buy, or one the try-on ruled out.</p>
  </header>

  <section class="impact" aria-labelledby="impact-title">
    <h2 id="impact-title" class="sr-only">What trying on saved</h2>
    <dl>
      <div><dt>Looks tried</dt><dd class="display num">{stats.looks}</dd></div>
      <div><dt>Pieces ruled out before ordering</dt><dd class="display num">{stats.skipped}</dd></div>
      <div><dt>Pieces you'll buy</dt><dd class="display num">{stats.buying}</dd></div>
      <div><dt>Sizes settled by comparing</dt><dd class="display num">{stats.sized}</dd></div>
    </dl>
    <p class="small muted why">
      In Europe one in five clothes bought online goes back, and about a third of those returns are destroyed rather than resold.
      Seven in ten returns are about fit or style (European Environment Agency, 2024), the two things a try-on shows.
      Every piece ruled out here is one you didn't have to order, ship and send back.
    </p>
  </section>

  {#if !app.looks.length}
    <div class="empty">
      <p>No saved looks yet. Try something on in the fitting room and press <strong>Save look</strong>.</p>
      <a class="btn primary" href="#/room">Go to the fitting room</a>
    </div>
  {:else}
    <ul class="grid">
      {#each app.looks as l (l.id)}
        {@const p = pics(l)}
        <li class="look">
          <button class="pic" onclick={() => p.back && (flipped[l.id] = !flipped[l.id])} aria-label={p.back ? "Show the other side" : "Saved look"}>
            <img src={flipped[l.id] && p.back ? p.back : p.front} alt="Saved look" />
            {#if p.back}<span class="label light flip">{flipped[l.id] ? "Back" : "Front"}</span>{/if}
          </button>
          <ul class="pieces">
            {#each l.outfit as o}
              {@const it = itemOf(o.itemId)}
              {#if it}
                <li>
                  <img src={sized(it.img, 120)} alt="" width="40" height="50" />
                  <span class="nm small"><strong>{it.brand}</strong> {it.name}{#if o.size}<span class="label">{o.size}</span>{/if}</span>
                  <span class="vote" role="group" aria-label="Decision for {it.name}">
                    <button aria-pressed={l.verdict[o.itemId] === "buy"} onclick={() => app.setVerdict(l, o.itemId, l.verdict[o.itemId] === "buy" ? undefined : "buy")}>Buy</button>
                    <button aria-pressed={l.verdict[o.itemId] === "skip"} class="skip" onclick={() => app.setVerdict(l, o.itemId, l.verdict[o.itemId] === "skip" ? undefined : "skip")}>Skip</button>
                  </span>
                  {#if it.link}<a class="tiny shop" href={it.link} target="_blank" rel="noopener">{it.price ? `${it.price} at the shop` : "Shop page"} ↗</a>{/if}
                </li>
              {/if}
            {/each}
          </ul>
          <div class="row">
            <span class="tiny">{new Date(l.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>
            <span>
              <button class="linklike small" onclick={() => open(l)}>Try another size</button>
              <button class="linklike small del" onclick={() => app.deleteLook(l.id)}>Delete</button>
            </span>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .looks { display: grid; gap: 2rem; }
  header { display: grid; gap: 0.6rem; }
  header h1 { font-size: clamp(2.2rem, 5vw, 3.6rem); }
  .impact { display: grid; gap: 1rem; padding: 1.25rem; background: var(--card); border-radius: var(--radius); }
  dl { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin: 0; }
  dl div { display: grid; gap: 0.2rem; align-content: start; }
  dt { font-size: 0.85rem; color: var(--ink-2); order: 2; }
  dd { margin: 0; font-size: clamp(2.2rem, 4vw, 3.2rem); color: var(--klein); order: 1; }
  .why { max-width: 50rem; }
  .empty { display: grid; gap: 1rem; justify-items: start; }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1.25rem; }
  .look { display: grid; gap: 0.6rem; align-content: start; }
  .pic { position: relative; padding: 0; border: 0; border-radius: 4px; overflow: hidden; background: var(--stage); aspect-ratio: 3 / 4; }
  .pic img { width: 100%; height: 100%; object-fit: cover; }
  .flip { position: absolute; right: 8px; bottom: 8px; background: rgba(255, 255, 255, 0.92); }
  .pieces { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
  .pieces li { display: grid; grid-template-columns: 40px 1fr auto; align-items: center; gap: 0.5rem; background: var(--card); padding: 4px 6px; border-radius: 4px; }
  .pieces img { width: 40px; height: 50px; object-fit: cover; border-radius: 3px; }
  .nm { display: flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; line-height: 1.2; }
  .vote { display: inline-flex; gap: 2px; }
  .vote button { min-height: 32px; padding: 0 0.6em; border: 1px solid var(--rule); background: var(--card); border-radius: 3px; font-size: 0.8rem; font-weight: 600; }
  .vote button[aria-pressed="true"] { background: var(--ok); border-color: var(--ok); color: #fff; }
  .vote button.skip[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); }
  .shop { grid-column: 2 / -1; color: var(--klein); }
  .row { display: flex; justify-content: space-between; align-items: center; }
  .row span { display: flex; gap: 0.9rem; }
  .del { color: var(--ink-3); }
  @media (max-width: 720px) { dl { grid-template-columns: 1fr 1fr; } }
</style>
