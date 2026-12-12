# Miv Recipes

A recipe site with animated step-by-step guides, hosted on Cloudflare Workers.

## Layout

- `public/index.html`: the home page with a card for each recipe
- `public/<recipe>/index.html`: one self-contained page per recipe (animation, timers, ingredient checklist)
- `wrangler.jsonc`: tells Cloudflare to serve the `public` folder

## Adding a recipe

1. Add a folder `public/<new-recipe>/` with its `index.html` (keep the three favicon `<link>` tags in its `<head>`, pointing to `../`).
2. Copy one of the `<li class="rc">` cards in `public/index.html` and update it. The card picture is drawn automatically from the recipe page's last step.
3. Commit and push. Cloudflare redeploys automatically.

## Cloudflare settings

- Build command: none
- Deploy command: `npx wrangler deploy`
