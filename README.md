# Miv Recipes

A recipe site with animated step-by-step guides, hosted on Cloudflare Workers.

## Layout

- `public/index.html`: the home page with a card for each recipe
- `public/<recipe>/index.html`: one self-contained page per recipe (animation, timers, ingredient checklist)
- `wrangler.jsonc`: tells Cloudflare to serve the `public` folder

## Adding a recipe

1. Add a folder `public/<new-recipe>/` with its `index.html` (keep the three favicon `<link>` tags in its `<head>`, pointing to `../`). Keep the `<div class="portions">` block in the header just above `<div class="stage">` and the `<script src="../portions.js">` line before `</body>`: they give the ½×, 1× and 2× portion buttons, which rescale the ingredient amounts, the "Serves N" line, the step chips and measured amounts in the step text.
2. Copy one of the `<li class="rc">` cards in `public/index.html` and update it. If the photo is missing, the card falls back to showing the page's last step live.
3. Run `scripts/make-card-photos.sh <new-recipe>` to make the card photo from the page's finished-dish picture (needs Chrome and ImageMagick). It never replaces an existing photo. When a real photo arrives, overwrite `public/<new-recipe>/<new-recipe>.jpg` with it and remove the recipe from `scripts/generated-photos.txt`.
4. Commit and push. Cloudflare redeploys automatically.

## Cloudflare settings

- Build command: none
- Deploy command: `npx wrangler deploy`
