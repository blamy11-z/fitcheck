# Fitcheck

Try clothes on a model with your height and build, from the front and from behind, in the size you'd actually order. Then buy only what works, instead of ordering three sizes and sending two back.

**Live:** https://blamy11-z.github.io/fitcheck/

## What it does

- **Styles.** Nine ready-made looks (old money, indie sleaze, streetwear, casual, minimal, archive, Y2K, gorpcore, workwear), each shown front and back. One click puts the whole look on.
- **Fitting room.** A rail of 65 pieces in six layers: top, knit, jacket, bottoms, shoes, extras. Each piece in the outfit gets a size picker. Fitcheck estimates your chest, waist and hips from height and weight, recommends a size, and tells you how the size you picked will sit ("Close fit", "Relaxed", "Far too big"). The size goes into the picture, so an XL sweater on an S body really hangs off the shoulders.
- **Front and back.** The back view is made from your back photo (or the model's), the front result and the pieces, so the outfit stays the same when you turn around.
- **Your model.** Pick one of six bodies, build one from sex, age, height, weight, skin and hair, or upload your own front and back photos.
- **Add a piece you found.** A photo, a shop link (Fitcheck reads the product picture from the page) or just a few words ("rust corduroy overshirt") — no-name shops work as well as big ones.
- **Looks.** Save try-ons, then mark each piece *Buy* or *Skip*. The page counts the pieces ruled out before ordering.

Everything you make stays in your browser (IndexedDB). There are no accounts of our own and no server-side storage.

## Why it's about waste

In the EU about one in five clothes bought online is returned, and roughly a third of returned clothing is destroyed rather than resold. Seven in ten returns are about fit or style ([European Environment Agency, 2024](https://www.eea.europa.eu/en/analysis/publications/the-destruction-of-returned-and-unsold-textiles-in-europes-circular-economy)). 36% of shoppers admit to *bracketing*, ordering several sizes to send most back, and over half of under-35s do ([Rithum, 2025](https://www.rithum.com/wp-content/uploads/2025/05/Rithum-2025-Global-Returns-Profit-Impact-Report.pdf)). Fitcheck moves the try-on before the order: the waste it targets is the parcel that never needs to be sent.

## How it works

Two free image models, both FLUX [klein] from Black Forest Labs, tried in order:

| Engine | Where | Speed | Limits |
| --- | --- | --- | --- |
| FLUX 3 [klein] | `black-forest-labs/flux-3-image-klein` Hugging Face Space (ZeroGPU), called from the browser with `@gradio/client` | 15–40 s | a few runs a day anonymous, about ten with a free HF account (sign in with Hugging Face) |
| FLUX.2 [klein] 4B | Cloudflare Workers AI, through the small Worker in [`worker/`](worker) | about 8 s | shared free pool, 20 try-ons per visitor a day |

If one engine is out of free runs, Fitcheck falls back to the other. You choose which comes first in *Free mode → Engine and account*.

A try-on is a multi-reference image edit: the model photo plus the garment pictures, with a prompt that lists each piece by role (base layer, knit, jacket, bottoms, shoes), how it's worn (tucked, open, cuffed) and how it fits in the chosen size. Outfits with more pieces than the model accepts are dressed in passes, keeping what's already on.

The catalogue, the six bodies and the nine looks were generated with the same models by [`scripts/generate.ts`](scripts/generate.ts); none of them are real products or real people.

### Code

- `src/lib/fit.ts` — body measurements from height and weight, size charts, fit levels
- `src/lib/prompts.ts` — all prompts
- `src/lib/engine.ts` — the two engines, fallback, quota errors
- `src/lib/tryon.ts` — front passes and the back view
- `src/lib/state.svelte.ts` — app state (Svelte 5 runes), render cache
- `worker/src/index.ts` — Cloudflare Worker: `/generate` (Workers AI, per-IP daily cap, origin allowlist) and `/fetch` (reads a product picture from a shop link)

## Run it

```sh
npm install
npm run dev          # http://localhost:5173
npm run build        # static site in dist/
```

`.env` points the site at the deployed Worker. To deploy your own Worker: `cd worker && npm install && npx wrangler deploy` (needs a KV namespace for the limits, see `wrangler.jsonc`).

## Licences

Code: MIT. The models are used through their hosted services under their own terms: FLUX 3 [klein] via the Black Forest Labs Hugging Face Space, FLUX.2 [klein] 4B (Apache 2.0) via Cloudflare Workers AI. Generated images are marked as AI pictures in the app.
