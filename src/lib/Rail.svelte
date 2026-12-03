<script lang="ts">
  import AddPiece from "./AddPiece.svelte";
  import { app, sized, STYLES } from "./state.svelte";
  import { MAX_EXTRAS, SLOT_NAME, SLOT_ORDER, type Item, type Slot } from "./types";

  const FILTERS: { id: Slot | "all" | "own"; name: string }[] = [
    { id: "all", name: "All" },
    { id: "top", name: "Tops" },
    { id: "mid", name: "Knits" },
    { id: "outer", name: "Jackets" },
    { id: "bottom", name: "Bottoms" },
    { id: "shoes", name: "Shoes" },
    { id: "extra", name: "Accessories" },
    { id: "own", name: "Yours" },
  ];
  let filter = $state<(typeof FILTERS)[number]["id"]>("all");
  let style = $state("all");
  let text = $state("");
  let everyone = $state(false);
  let adding = $state(false);
  let addQuery = $state("");

  const fits = (i: Item) => everyone || i.sex === "unisex" || i.sex === app.sex;
  const matches = (i: Item, words: string[]) => {
    const hay = `${i.brand} ${i.name} ${i.styles.join(" ")} ${SLOT_NAME[i.slot]}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  };
  const shown = $derived.by(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    return app.items.filter(
      (i) =>
        (filter === "all" ? true : filter === "own" ? i.own : i.slot === filter) &&
        (style === "all" || i.own || i.styles.includes(style)) &&
        (i.own || fits(i)) &&
        (!words.length || matches(i, words)),
    );
  });
  const extras = $derived(app.outfit.filter((w) => w.item.slot === "extra").length);

  function findOnline() {
    addQuery = text.trim();
    adding = true;
  }
</script>

<section class="rail" aria-labelledby="rail-title">
  <div class="bar">
    <h2 id="rail-title">The rail</h2>
    <button class="btn add-btn" onclick={() => ((addQuery = ""), (adding = true))}>+ Find any piece online</button>
  </div>

  <div class="tools">
    <input type="search" bind:value={text} placeholder="Search the rail: brand, piece, colour" aria-label="Search the rail" />
    <select bind:value={style} aria-label="Style">
      <option value="all">Every style</option>
      {#each STYLES as s}<option value={s.id}>{s.name}</option>{/each}
    </select>
  </div>
  <div class="chips" role="group" aria-label="Kind of piece">
    {#each FILTERS as f}
      <button aria-pressed={filter === f.id} onclick={() => (filter = f.id)}>{f.name}</button>
    {/each}
  </div>
  <p class="tiny who">
    {everyone ? "Showing pieces for everyone." : `Showing ${app.sex === "man" ? "men's" : "women's"} and unisex pieces.`}
    <button class="linklike tiny" onclick={() => (everyone = !everyone)}>{everyone ? `Only ${app.sex === "man" ? "men's" : "women's"}` : "Show all"}</button>
    {#if extras}· {extras} of {MAX_EXTRAS} accessories on{/if}
  </p>

  {#snippet card(it: Item)}
    {@const on = app.isOn(it)}
    <button class="card" class:on aria-pressed={on} onclick={() => app.toggle(it)}>
      <span class="hook" aria-hidden="true"></span>
      <img src={sized(it.img, 400)} alt="" loading="lazy" width="300" height="375" />
      <span class="brand">{it.brand}</span>
      <span class="name">{it.name}</span>
      <span class="meta">
        <span class="tiny">{it.price ?? ""}</span>
        {#if on}<span class="label klein">On</span>{/if}
      </span>
    </button>
    {#if it.own}
      <button class="remove linklike tiny" onclick={() => app.removeOwn(it.id)}>Remove</button>
    {/if}
  {/snippet}

  {#if !shown.length}
    <div class="none">
      <p class="small">Nothing on the rail matches{text ? ` “${text}”` : ""}.</p>
      {#if text.trim().length > 1}
        <button class="btn primary" onclick={findOnline}>Search shops for “{text.trim()}”</button>
      {/if}
    </div>
  {:else if filter === "all"}
    <!-- one rail per kind of piece, each scrolling sideways like a clothes rail -->
    <div class="rows">
      {#if shown.some((i) => i.own)}
        <div class="row">
          <h3 class="small">Your pieces</h3>
          <ul class="strip">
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
      {#each shown as it (it.id)}<li>{@render card(it)}</li>{/each}
    </ul>
  {/if}
  {#if shown.length && text.trim().length > 1}
    <button class="btn quiet more" onclick={findOnline}>Not here? Search shops for “{text.trim()}”</button>
  {/if}
</section>

<AddPiece bind:open={adding} bind:query={addQuery} />

<style>
  .rail, .rows, .row { min-width: 0; }
  .rail { display: grid; gap: 0.7rem; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
  .bar h2 { margin-right: auto; }
  .add-btn { min-height: 40px; font-size: 0.9rem; }
  .tools { display: flex; gap: 0.5rem; }
  .tools input { flex: 1; min-width: 0; min-height: 42px; }
  .tools select { min-height: 42px; max-width: 40%; }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; }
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
  .who { margin: 0; }
  .none { display: grid; gap: 0.6rem; justify-items: start; padding: 1rem 0; }
  .more { justify-self: start; }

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
    grid-auto-columns: 150px;
    gap: 10px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
    background: linear-gradient(var(--ink), var(--ink)) 0 3px / 100% 2px no-repeat;
    scrollbar-width: thin;
  }
  .strip li { scroll-snap-align: start; }
  .card {
    position: relative;
    display: grid;
    gap: 0.15rem;
    width: 100%;
    height: 100%;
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
  .card img { width: 100%; height: auto; aspect-ratio: 4 / 5; object-fit: cover; background: #fff; margin-bottom: 0.3rem; }
  .card .brand { padding: 0 0.65rem; font-weight: 800; font-size: 0.78rem; font-stretch: 112%; }
  .card .name { padding: 0 0.65rem; font-size: 0.85rem; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .card .meta { display: flex; justify-content: space-between; align-items: center; padding: 0 0.65rem; margin-top: 0.15rem; min-height: 1.4rem; }
  /* a small hanger hook over each card, the rail's one decorative touch */
  .hook {
    position: absolute;
    top: 6px; left: 50%;
    width: 14px; height: 10px;
    margin-left: -7px;
    border: 2px solid rgba(0, 0, 0, 0.18);
    border-bottom: 0;
    border-radius: 8px 8px 0 0;
    z-index: 1;
  }
  .remove { position: absolute; top: 6px; right: 8px; background: rgba(255, 255, 255, 0.92); padding: 2px 6px; border-radius: 4px; z-index: 2; }
</style>
