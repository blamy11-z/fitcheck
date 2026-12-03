<script lang="ts">
  import AddPiece from "./AddPiece.svelte";
  import { app, STYLES } from "./state.svelte";
  import { SLOT_NAME, SLOT_ORDER, type Slot } from "./types";

  const FILTERS: { id: Slot | "all" | "own"; name: string }[] = [
    { id: "all", name: "All" },
    { id: "top", name: "Tops" },
    { id: "mid", name: "Knits" },
    { id: "outer", name: "Jackets" },
    { id: "bottom", name: "Bottoms" },
    { id: "shoes", name: "Shoes" },
    { id: "extra", name: "Extras" },
    { id: "own", name: "Yours" },
  ];
  let filter = $state<(typeof FILTERS)[number]["id"]>("all");
  let style = $state("all");
  let adding = $state(false);

  const shown = $derived(
    app.items
      .filter((i) => (filter === "all" ? true : filter === "own" ? i.own : i.slot === filter))
      .filter((i) => style === "all" || i.own || i.styles.includes(style))
      .sort((a, b) => (a.own === b.own ? SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot) : a.own ? -1 : 1)),
  );
</script>

<section class="rail" aria-labelledby="rail-title">
  <div class="bar">
    <h2 id="rail-title">The rail</h2>
    <button class="btn add-btn" onclick={() => (adding = true)}>+ Add a piece you found</button>
    <label class="style">
      <span class="sr-only">Style</span>
      <select bind:value={style}>
        <option value="all">Every style</option>
        {#each STYLES as s}<option value={s.id}>{s.name}</option>{/each}
      </select>
    </label>
  </div>
  <div class="chips" role="group" aria-label="Kind of piece">
    {#each FILTERS as f}
      <button aria-pressed={filter === f.id} onclick={() => (filter = f.id)}>{f.name}</button>
    {/each}
  </div>

  {#snippet card(it: (typeof shown)[number])}
    {@const on = app.isOn(it)}
    <button class="card" class:on aria-pressed={on} onclick={() => app.toggle(it)}>
      <span class="hook" aria-hidden="true"></span>
      <img src={it.img} alt="" loading="lazy" width="320" height="320" />
      <span class="name">{it.name}</span>
      <span class="meta">
        <span class="tiny">{it.own ? "Yours" : it.fit}</span>
        {#if on}<span class="label klein">On</span>{/if}
      </span>
    </button>
    {#if it.own}
      <button class="remove linklike tiny" onclick={() => app.removeOwn(it.id)}>Remove</button>
    {/if}
  {/snippet}

  {#snippet addCard()}
    <button class="card add" onclick={() => (adding = true)}>
      <span class="plus" aria-hidden="true">+</span>
      <span class="name">Add a piece you found</span>
      <span class="tiny">Photo, shop link or a few words</span>
    </button>
  {/snippet}

  {#if filter === "all"}
    <!-- one rail per kind of piece, each scrolling sideways like a clothes rail -->
    <div class="rows">
      {#if shown.some((i) => i.own)}
        <div class="row">
          <h3 class="small">Your pieces</h3>
          <ul class="strip">
            <li>{@render addCard()}</li>
            {#each shown.filter((i) => i.own) as it (it.id)}<li>{@render card(it)}</li>{/each}
          </ul>
        </div>
      {/if}
      {#each SLOT_ORDER as slot}
        {@const row = shown.filter((i) => !i.own && i.slot === slot)}
        {#if row.length}
          <div class="row">
            <h3 class="small">{SLOT_NAME[slot]} <span class="tiny num">{row.length}</span></h3>
            <ul class="strip">
              {#each row as it (it.id)}<li>{@render card(it)}</li>{/each}
            </ul>
          </div>
        {/if}
      {/each}
    </div>
  {:else}
    <ul class="grid">
      <li>{@render addCard()}</li>
      {#each shown as it (it.id)}<li>{@render card(it)}</li>{/each}
    </ul>
  {/if}
  {#if !shown.length}<p class="muted small">Nothing here yet.</p>{/if}
</section>

<AddPiece bind:open={adding} />

<style>
  .rail, .rows, .row { min-width: 0; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
  .style select { min-height: 40px; }
  .bar h2 { margin-right: auto; }
  .add-btn { min-height: 40px; font-size: 0.9rem; }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; margin: 0.75rem 0 1rem; }
  .chips button {
    min-height: 36px;
    padding: 0 0.85em;
    border: 1px solid var(--rule);
    border-radius: 999px;
    background: transparent;
    font-weight: 600;
    font-size: 0.875rem;
    font-stretch: 110%;
  }
  .chips button:hover { border-color: var(--ink); }
  .chips button[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: #fff; }

  .grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 10px;
  }
  li { position: relative; }
  .rows { display: grid; gap: 1.1rem; }
  .row h3 { margin-bottom: 0.45rem; display: flex; gap: 0.4rem; align-items: baseline; }
  /* the rail itself: a thin bar the hangers hang from */
  .strip {
    list-style: none;
    margin: 0;
    padding: 10px 2px 8px;
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: 148px;
    gap: 10px;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    background: linear-gradient(var(--ink), var(--ink)) 0 3px / 100% 2px no-repeat;
    scrollbar-width: thin;
  }
  .strip li { scroll-snap-align: start; }
  .strip .card.add { min-height: 210px; }
  .card {
    position: relative;
    display: grid;
    gap: 0.3rem;
    width: 100%;
    padding: 0 0 0.6rem;
    border: 1px solid transparent;
    border-radius: var(--radius);
    background: var(--card);
    text-align: left;
    align-content: start;
    overflow: hidden;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  .card:hover { border-color: var(--ink); }
  .card.on { border-color: var(--klein); box-shadow: inset 0 0 0 1px var(--klein); }
  .card img { width: 100%; height: auto; aspect-ratio: 1; object-fit: contain; background: #fff; }
  .card .name { padding: 0 0.65rem; font-weight: 600; font-size: 0.9rem; line-height: 1.25; }
  .card .meta { display: flex; justify-content: space-between; align-items: center; padding: 0 0.65rem; }
  /* a small hanger hook over each card, the rail's one decorative touch */
  .hook {
    position: absolute;
    top: 6px; left: 50%;
    width: 14px; height: 10px;
    margin-left: -7px;
    border: 2px solid rgba(0, 0, 0, 0.18);
    border-bottom: 0;
    border-radius: 8px 8px 0 0;
  }
  .card.add { align-content: center !important; justify-items: start; min-height: 100%; padding: 1rem; border: 1px dashed var(--ink); background: transparent; gap: 0.4rem; }
  .card.add:hover { background: var(--klein-tint); }
  .plus { font-size: 2rem; line-height: 1; font-weight: 300; }
  .card.add .name { padding: 0; }
  .remove { position: absolute; top: 6px; right: 8px; background: rgba(255, 255, 255, 0.9); padding: 2px 6px; border-radius: 4px; }
</style>
