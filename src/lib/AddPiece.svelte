<script lang="ts">
  import { WORKER } from "./engine";
  import { guessCut, guessSex, guessSlot, pieceFrom, type Found } from "./guess";
  import { app, sized } from "./state.svelte";
  import { SLOT_NAME, SLOT_ORDER, type Cut, type Item, type Slot } from "./types";

  let { open = $bindable(false), query = $bindable("") }: { open?: boolean; query?: string } = $props();

  let dialog: HTMLDialogElement;
  let mode = $state<"search" | "link">("search");
  let q = $state("");
  let link = $state("");
  let results = $state<Found[] | null>(null);
  let loading = $state(false);
  let problem = $state("");
  let chosen = $state<Found | null>(null);
  let slot = $state<Slot>("top");
  let cut = $state<Cut>("regular");
  let forWho = $state<Item["sex"]>("unisex");
  let searchBox = $state<HTMLInputElement>();

  $effect(() => {
    if (open && !dialog.open) {
      dialog.showModal();
      if (query) {
        q = query;
        query = "";
        void search();
      }
      queueMicrotask(() => searchBox?.focus());
    }
    if (!open && dialog.open) dialog.close();
  });

  async function search(e?: Event) {
    e?.preventDefault();
    if (q.trim().length < 2) return;
    loading = true;
    problem = "";
    chosen = null;
    try {
      const r = await fetch(`${WORKER}/search?q=${encodeURIComponent(q.trim())}&sex=${app.sex}`);
      if (!r.ok) throw new Error(await r.text());
      results = (await r.json()).results;
      if (!results?.length) problem = `Nothing found for “${q.trim()}”. Try the brand and the model, like “salomon xt-6” or “baby tee”.`;
    } catch (err) {
      problem = `Search didn't work (${(err as Error).message.slice(0, 120)}).`;
      results = [];
    } finally {
      loading = false;
    }
  }

  async function fromLink(e: Event) {
    e.preventDefault();
    if (!/^https?:\/\//.test(link.trim())) {
      problem = "Paste the whole link, starting with https://";
      return;
    }
    loading = true;
    problem = "";
    try {
      const r = await fetch(`${WORKER}/fetch?url=${encodeURIComponent(link.trim())}`);
      if (!r.ok) throw new Error(await r.text());
      const j = await r.json();
      if (!j.image) throw new Error("the page has no product picture we can read");
      const host = new URL(link.trim()).hostname.replace(/^www\./, "");
      choose({ id: `link:${link.trim()}`, brand: "", title: j.title || host, image: j.image, link: link.trim(), type: "", shop: host });
    } catch (err) {
      problem = `Couldn't read that page: ${(err as Error).message.slice(0, 140)}`;
    } finally {
      loading = false;
    }
  }

  function choose(f: Found) {
    chosen = f;
    slot = guessSlot(f.title, f.type);
    cut = guessCut(f.title);
    const s = guessSex(f.title, f.shop);
    forWho = s === "unisex" ? app.sex : s;
  }

  async function add() {
    if (!chosen) return;
    const item = pieceFrom(chosen, slot, cut, forWho);
    await app.addOwn(item);
    if (!app.isOn(item)) app.toggle(item);
    close();
  }

  function close() {
    open = false;
    chosen = null;
    problem = "";
  }
</script>

<dialog bind:this={dialog} class="add" aria-labelledby="add-title" onclose={close}>
  <div class="inner">
    <header>
      <h2 id="add-title">Find a piece</h2>
      <button class="x" aria-label="Close" onclick={close}>×</button>
    </header>

    <div class="segmented" role="group" aria-label="How to find it">
      <button aria-pressed={mode === "search"} onclick={() => ((mode = "search"), (problem = ""))}>Search shops</button>
      <button aria-pressed={mode === "link"} onclick={() => ((mode = "link"), (problem = ""))}>Paste a link</button>
    </div>

    {#if mode === "search"}
      <form class="bar" onsubmit={search}>
        <input bind:this={searchBox} type="search" bind:value={q} placeholder="Brand and model, like “rick owens geobasket”" aria-label="What are you looking for" />
        <button class="btn primary" disabled={loading || q.trim().length < 2}>{loading ? "Searching…" : "Search"}</button>
      </form>
      <p class="tiny">Searches 16 shops, from Dover Street Market and Kith to Princess Polly, and shows their own product photos.</p>
    {:else}
      <form class="bar" onsubmit={fromLink}>
        <input type="url" bind:value={link} placeholder="https://… a product page from any shop" aria-label="Product link" />
        <button class="btn primary" disabled={loading || !link}>{loading ? "Reading…" : "Get it"}</button>
      </form>
      <p class="tiny">Works with most shops: we read the product's picture and name from the page.</p>
    {/if}

    {#if problem}<p class="problem small" role="alert">{problem}</p>{/if}

    {#if chosen}
      <div class="chosen">
        <img src={sized(chosen.image, 600)} alt="" />
        <div class="form">
          <p class="small"><strong>{chosen.brand}</strong> {chosen.title}{#if chosen.price}<span class="muted">&nbsp;· {chosen.price}</span>{/if}</p>
          <label class="field">
            <span>It's</span>
            <select bind:value={slot}>
              {#each SLOT_ORDER as s}<option value={s}>{SLOT_NAME[s]}</option>{/each}
            </select>
          </label>
          {#if slot !== "shoes" && slot !== "extra"}
            <label class="field">
              <span>Cut</span>
              <select bind:value={cut}>
                <option value="slim">Slim, close to the body</option>
                <option value="regular">Regular</option>
                <option value="relaxed">Relaxed</option>
                <option value="oversized">Oversized</option>
              </select>
            </label>
          {/if}
          <div class="row">
            <button class="btn primary" onclick={add}>Add and put it on</button>
            <button class="btn quiet" onclick={() => (chosen = null)}>Back</button>
          </div>
        </div>
      </div>
    {:else if mode === "search" && results?.length}
      <ul class="results">
        {#each results as f (f.id)}
          <li>
            <button onclick={() => choose(f)}>
              <img src={sized(f.image, 360)} alt="" loading="lazy" />
              <span class="brand tiny">{f.brand}</span>
              <span class="nm small">{f.title}</span>
              <span class="meta tiny">{f.price ?? ""}<span>{f.shop}</span></span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</dialog>

<style>
  .add { width: min(860px, calc(100vw - 24px)); max-height: calc(100dvh - 32px); padding: 0; border: 0; border-radius: 8px; background: var(--paper); color: var(--ink); }
  .add::backdrop { background: rgba(0, 10, 40, 0.45); }
  .inner { display: grid; gap: 0.9rem; padding: 1.25rem; }
  header { display: flex; justify-content: space-between; align-items: center; }
  .x { width: 40px; height: 40px; border: 0; background: none; font-size: 1.6rem; border-radius: 50%; }
  .x:hover { background: rgba(0, 0, 0, 0.06); }
  .segmented { justify-self: start; }
  .bar { display: flex; gap: 0.5rem; }
  .bar input { flex: 1; min-width: 0; min-height: 44px; font-size: 1rem; }
  .problem { padding: 0.6rem 0.8rem; background: #fff; border-left: 4px solid var(--warn, #b3261e); border-radius: var(--radius); }
  .results { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .results button { display: flex; flex-direction: column; gap: 0.2rem; height: 100%; width: 100%; padding: 0 0 0.55rem; border: 1px solid transparent; border-radius: var(--radius); background: var(--card); text-align: left; overflow: hidden; align-content: start; }
  .results button:hover, .results button:focus-visible { border-color: var(--klein); }
  .results img { display: block; width: 100%; height: auto; aspect-ratio: 4 / 5; object-fit: cover; background: #fff; flex: none; }
  .results .meta { margin-top: auto; }
  .brand { padding: 0 0.55rem; font-weight: 700; color: var(--ink); text-transform: none; }
  .nm { padding: 0 0.55rem; line-height: 1.25; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .meta { display: flex; justify-content: space-between; gap: 0.5rem; padding: 0 0.55rem; }
  .meta span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chosen { display: grid; grid-template-columns: minmax(0, 260px) 1fr; gap: 1.25rem; align-items: start; }
  .chosen img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; background: #fff; border-radius: var(--radius); }
  .form { display: grid; gap: 0.9rem; align-content: start; }
  .row { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  @media (max-width: 600px) {
    .chosen { grid-template-columns: 1fr; }
    .chosen img { max-width: 240px; }
    .results { grid-template-columns: repeat(2, 1fr); }
  }
</style>
