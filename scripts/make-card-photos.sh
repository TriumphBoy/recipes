#!/usr/bin/env bash
# Makes a home-page card photo for every recipe that doesn't have one yet.
# The picture is the finished dish from the recipe page's last step (page#thumb),
# saved as public/<recipe>/<recipe>.jpg (1200x900, the card's 4:3 shape).
# Existing photos are never touched. To use a real photo later, just overwrite the
# .jpg and remove the recipe's line from scripts/generated-photos.txt.
# Needs: Google Chrome or Chromium, and ImageMagick (convert).
# Usage: scripts/make-card-photos.sh [recipe ...]   (no arguments = all recipes)
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME=$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)
[ -z "$CHROME" ] && [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ] && CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -n "$CHROME" ] || { echo "Chrome or Chromium not found" >&2; exit 1; }
command -v convert >/dev/null || { echo "ImageMagick (convert) not found" >&2; exit 1; }
LIST=scripts/generated-photos.txt
touch "$LIST"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
if [ $# -gt 0 ]; then names=("$@"); else names=(); for d in public/*/; do names+=("$(basename "$d")"); done; fi
made=0
for r in "${names[@]}"; do
  page="public/$r/index.html"; photo="public/$r/$r.jpg"
  [ -f "$page" ] || { echo "skip $r: no $page"; continue; }
  [ -f "$photo" ] && { echo "keep $photo (already exists)"; continue; }
  # the scene is 600x460, so a 1200px-wide window draws it at 1200x920
  "$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
    --window-size=1200,920 --virtual-time-budget=5000 \
    --screenshot="$TMP/$r.png" "file://$PWD/$page#thumb" >/dev/null 2>&1
  convert "$TMP/$r.png" -gravity center -crop 1200x900+0+0 +repage -quality 82 -strip "$photo"
  grep -qx "$r" "$LIST" || echo "$r" >> "$LIST"
  echo "made $photo"; made=$((made+1))
done
echo "$made new card photo(s)."
