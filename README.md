# Miv Recipes

A recipe site with animated step-by-step guides, hosted on Cloudflare Workers.

## Layout

- `public/index.html`: the home page with a card for each recipe
- `public/<recipe>/index.html`: one self-contained page per recipe (animation, timers, ingredient checklist)
- `wrangler.jsonc`: tells Cloudflare to serve the `public` folder

## Adding a recipe

1. Add a folder `public/<new-recipe>/` with its `index.html` (keep the three favicon `<link>` tags in its `<head>`, pointing to `../`). Keep the `<div class="portions">` block in the header just above `<div class="stage">` and the `<script src="../portions.js">` line before `</body>`: they give the Portions (½×, 1×, 2×), Measure (Cups/Metric) and Temp (°F/°C) buttons, which rewrite the ingredient amounts, the "Serves N" line, the step text, the step chips and the notes. Measure and Temp only show when the page has something to convert. The same script adds the Text A− / A+ buttons, which make the step card, the step strip, the ingredients and the notes smaller or bigger (one setting for the whole site, remembered between visits; every page that loads `portions.js` gets them, so new pages need nothing extra), and the Print button at the top right; the printout lists the ingredients, every step (read from the page's `const S=[` step list, so keep that line as is; a page whose steps change as you use it, like `roast-turkey` with its weight box, also sets `window.recipeSteps`) and the notes, in the portions and units picked. It also puts the recipe's card photo (`<new-recipe>/<new-recipe>.jpg`) at the top of the page, beside the title on wide screens; it is left out of the printout. On pages with step timers it also makes the alarm and adds the Timer volume buttons (Off, Low, Med, Loud); the alarm rings until it is turned off; the page only calls `timerSound.start(tick)` when a timer starts and `timerSound.ring()` when one finishes, so keep those two calls. Instant Pot pressure-cook and release steps get no timer (the pot has its own).
2. Copy one of the `<li class="rc">` cards in `public/index.html` and update it. Set its `data-c` to one or more food categories, separated by spaces: `chicken`, `turkey`, `beef`, `pork`, `seafood`, `pasta`, `soups` (soups and stews), `vegetarian`, `sides`, `breakfast`. To add a new category, add it to the `CATS` list in the script at the bottom of `public/index.html`; a category button only shows once a recipe uses it. If the photo is missing, the card falls back to showing the page's last step live.
3. Run `scripts/make-card-photos.sh <new-recipe>` to make the card photo from the page's finished-dish picture (needs Chrome and ImageMagick). It never replaces an existing photo. When a real photo arrives, overwrite `public/<new-recipe>/<new-recipe>.jpg` with it and remove the recipe from `scripts/generated-photos.txt`.
4. Commit and push. Cloudflare redeploys automatically.

## Cloudflare settings

- Build command: none
- Deploy command: `npx wrangler deploy`
