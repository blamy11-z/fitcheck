<script lang="ts">
  import { canSignIn, signIn, signOut, useToken } from "./lib/auth";
  import { app } from "./lib/state.svelte";
  import Looks from "./pages/Looks.svelte";
  import Room from "./pages/Room.svelte";
  import Styles from "./pages/Styles.svelte";
  import You from "./pages/You.svelte";

  const ROUTES = [
    { hash: "#/", name: "Styles" },
    { hash: "#/room", name: "Fitting room" },
    { hash: "#/model", name: "Your model" },
    { hash: "#/looks", name: "Looks" },
  ];
  let route = $state(location.hash || "#/");
  $effect(() => {
    const on = () => {
      route = location.hash || "#/";
      window.scrollTo({ top: 0 });
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  });

  let settings: HTMLDialogElement;
  let pasted = $state("");
</script>

<header class="top">
  <a class="mark display" href="#/" aria-label="Fitcheck, home">fitcheck</a>
  <nav aria-label="Main">
    {#each ROUTES as r}
      <a href={r.hash} aria-current={route === r.hash ? "page" : undefined}>
        {r.name}{#if r.hash === "#/looks" && app.looks.length}<span class="count num">{app.looks.length}</span>{/if}
      </a>
    {/each}
  </nav>
  <button class="who" onclick={() => settings.showModal()} aria-label="Engine and account">
    {#if app.user?.picture}<img src={app.user.picture} alt="" width="26" height="26" />{/if}
    <span>{app.user ? app.user.name : "Free mode"}</span>
  </button>
</header>

<main>
  {#if route === "#/room"}
    <Room />
  {:else if route === "#/model"}
    <You />
  {:else if route === "#/looks"}
    <Looks />
  {:else}
    <Styles />
  {/if}
</main>

<footer>
  <p class="tiny">
    Try-ons are made by FLUX [klein] from Black Forest Labs: FLUX.2 4B on Cloudflare Workers AI, or FLUX 3 on a free Hugging Face Space.
    Pieces, names, prices and photos come from the shops that sell them and link back there; Fitcheck sells nothing and isn't affiliated with any brand.
    Your measurements, pieces and looks stay in this browser.
  </p>
</footer>

<dialog bind:this={settings} class="settings" aria-labelledby="set-title">
  <div class="inner">
    <header>
      <h2 id="set-title">Engine and account</h2>
      <button class="x" aria-label="Close" onclick={() => settings.close()}>×</button>
    </header>
    <section>
      <h3>Which model dresses you</h3>
      <div class="choices">
        <label><input type="radio" name="prefer" checked={app.prefer === "fast"} onchange={() => app.setPrefer("fast")} />
          <span><strong>Fastest first.</strong> FLUX.2 [klein] 4B, about 8 s, from a small pool everyone shares. Falls back to FLUX 3 when the pool is used up.</span></label>
        <label><input type="radio" name="prefer" checked={app.prefer === "best"} onchange={() => app.setPrefer("best")} />
          <span><strong>Best quality first.</strong> FLUX 3 [klein], 15–40 s. Falls back to the fast one when your free runs are used up.</span></label>
      </div>
    </section>
    <section>
      <h3>Hugging Face account</h3>
      {#if app.user}
        <p class="small">Signed in as <strong>{app.user.name}</strong>. Your try-ons use your own free daily GPU time.</p>
        <button class="btn" onclick={() => signOut()}>Sign out</button>
      {:else}
        <p class="small muted">Without an account you get a few best-quality try-ons a day. A free Hugging Face account gives about ten times more.</p>
        {#if canSignIn()}
          <button class="btn primary" onclick={() => signIn()}>Sign in with Hugging Face</button>
        {/if}
        <details>
          <summary class="small">Paste an access token instead</summary>
          <div class="tok">
            <input type="text" placeholder="hf_…" bind:value={pasted} autocomplete="off" spellcheck="false" />
            <button class="btn" disabled={!pasted.startsWith("hf_")} onclick={() => { useToken(pasted.trim()); pasted = ""; }}>Use token</button>
          </div>
          <p class="tiny">Create a read token at huggingface.co/settings/tokens. It's stored in this browser only.</p>
        </details>
      {/if}
    </section>
  </div>
</dialog>

<style>
  .top {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    align-items: center;
    gap: 1.5rem;
    padding: 0 clamp(1rem, 3vw, 2.5rem);
    height: 60px;
    background: rgba(242, 241, 239, 0.92);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--rule);
  }
  .mark { font-size: 1.55rem; color: var(--ink); text-decoration: none; letter-spacing: -0.04em; }
  nav { display: flex; gap: 0.25rem; flex: 1; overflow-x: auto; scrollbar-width: none; }
  nav a {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.45rem 0.75rem;
    border-radius: 999px;
    color: var(--ink);
    text-decoration: none;
    font-weight: 600;
    font-stretch: 110%;
    white-space: nowrap;
  }
  nav a:hover { background: rgba(0, 0, 0, 0.06); }
  nav a[aria-current="page"] { background: var(--ink); color: #fff; }
  .count { min-width: 1.3em; padding: 0 0.3em; border-radius: 999px; background: var(--klein); color: #fff; font-size: 0.72rem; text-align: center; }
  .who { display: inline-flex; align-items: center; gap: 0.5rem; min-height: 40px; padding: 0 0.8rem; border: 1px solid var(--rule); border-radius: 999px; background: var(--card); font-weight: 600; font-size: 0.85rem; white-space: nowrap; }
  .who img { border-radius: 50%; }
  .who:hover { border-color: var(--ink); }
  main { padding: clamp(1.25rem, 3vw, 2.5rem); max-width: 1320px; margin: 0 auto; }
  footer { padding: 2rem clamp(1rem, 3vw, 2.5rem) 3rem; max-width: 1320px; margin: 0 auto; border-top: 1px solid var(--rule); }
  footer p { max-width: 60rem; }

  .settings { width: min(520px, calc(100vw - 24px)); padding: 0; border: 0; border-radius: 8px; background: var(--paper); color: var(--ink); }
  .settings::backdrop { background: rgba(0, 10, 40, 0.45); }
  .inner { display: grid; gap: 1.4rem; padding: 1.25rem; }
  .inner header { display: flex; justify-content: space-between; align-items: center; }
  .inner section { display: grid; gap: 0.7rem; justify-items: start; }
  .x { width: 40px; height: 40px; border: 0; background: none; font-size: 1.6rem; border-radius: 50%; }
  .x:hover { background: rgba(0, 0, 0, 0.06); }
  .choices { display: grid; gap: 0.5rem; }
  .choices label { display: flex; gap: 0.6rem; align-items: flex-start; padding: 0.7rem; background: var(--card); border-radius: var(--radius); cursor: pointer; font-size: 0.92rem; }
  .choices input { accent-color: var(--klein); margin-top: 0.25rem; }
  details { width: 100%; }
  summary { cursor: pointer; color: var(--ink-2); }
  .tok { display: flex; gap: 0.5rem; margin: 0.6rem 0 0.4rem; }
  .tok input { flex: 1; }

  @media (max-width: 720px) {
    /* backdrop-filter would make the header the containing block of the fixed tab bar */
    .top { gap: 0.75rem; justify-content: space-between; backdrop-filter: none; background: var(--paper); }
    /* on a phone the sections move to a tab bar at the bottom */
    nav {
      position: fixed;
      left: 0; right: 0; bottom: 0;
      z-index: 30;
      justify-content: space-around;
      gap: 0;
      padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
      background: rgba(242, 241, 239, 0.96);
      backdrop-filter: blur(8px);
      border-top: 1px solid var(--rule);
    }
    nav a { padding: 0.5rem 0.6rem; font-size: 0.85rem; }
    main { padding-bottom: 5rem; }
    footer { padding-bottom: 6rem; }
    .who span { display: none; }
    .who { padding: 0 0.6rem; }
    .who:not(:has(img))::before { content: "⚙"; font-size: 1.1rem; }
  }
</style>
