<script lang="ts">
  import { canSignIn, signIn } from "./auth";
  import { app } from "./state.svelte";
</script>

{#if app.error}
  <div class="problem" role="alert">
    <p>{app.error.text}</p>
    <div class="row">
      {#if app.error.quota && !app.token && canSignIn()}
        <button class="btn primary" onclick={() => signIn()}>Sign in with Hugging Face</button>
      {/if}
      <button class="btn quiet" onclick={() => (app.error = null)}>Dismiss</button>
    </div>
  </div>
{/if}

<style>
  .problem {
    display: grid;
    gap: 0.75rem;
    padding: 1rem;
    border-left: 4px solid var(--warn);
    background: var(--card);
    border-radius: 0 var(--radius) var(--radius) 0;
  }
  .row { display: flex; gap: 0.5rem; flex-wrap: wrap; }
</style>
