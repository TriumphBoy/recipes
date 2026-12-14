/* Portion buttons (½×, 1×, 2×).
   Each page has <div class="portions" id="portions"> in the header, above the steps.
   Rescales: the <b> amount of each ingredient in #ing, the "Serves N" line,
   the step's "need" chips (#cl) and measured amounts in the step text (#cd).
   Times, temperatures and oven/pressure settings are left alone. */
(() => {
  const box = document.getElementById("portions");
  const list = document.getElementById("ing");
  if (!box || !list) return;

  const css = document.createElement("style");
  css.textContent = `
.portions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:calc(-1 * clamp(6px,1.5vw,14px)) 0 clamp(18px,3vw,26px)}
.portions .pl{font-weight:700;margin-right:4px}
.portions button{font:inherit;font-weight:700;font-size:16px;min-width:58px;min-height:44px;padding:8px 18px;border:0;border-radius:99px;background:rgba(255,255,255,.12);color:inherit;cursor:pointer}
.portions button:hover{background:rgba(255,255,255,.22)}
.portions button[aria-pressed=true]{background:#f4f7f0;color:#2f4229}`;
  document.head.appendChild(css);

  const FR = { "¼": .25, "½": .5, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875 };
  const NICE = [[0, ""], [1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [3 / 8, "⅜"], [1 / 2, "½"], [5 / 8, "⅝"], [2 / 3, "⅔"], [3 / 4, "¾"], [7 / 8, "⅞"], [1, ""]];
  const NUM = /(\d+(?:\.\d+)?)?([¼½¾⅓⅔⅛⅜⅝⅞])|(\d+)\/(\d+)|\d+(?:\.\d+)?/g;
  // Count words that take an "s" when there is more than one.
  const PLURAL = /^(\s*)(clove|can|jar|head|bunch|pint|cup|stick|sprig|slice)(s?)\b/i;

  const fmt = v => {
    if (v >= 10) return String(Math.round(v));
    if (v > 0 && v < 0.1) return "1/16";
    let whole = Math.floor(v), best = NICE[0], d = 9;
    for (const n of NICE) { const e = Math.abs(v - whole - n[0]); if (e < d) { d = e; best = n; } }
    if (best[0] === 1) { whole += 1; best = NICE[0]; }
    return (whole || !best[1] ? String(whole) : "") + best[1];
  };

  const scale = (text, k) => {
    let last = 0, out = "", lastVal = null;
    text.replace(NUM, (m, a, f, p, q, i) => {
      const v = f ? (a ? +a : 0) + FR[f] : p ? p / q : +m;
      const s = fmt(v * k);
      out += text.slice(last, i) + s;
      last = i + m.length;
      lastVal = v * k;
      // fix "1 clove" -> "2 cloves" and "2 cloves" -> "1 clove"
      const rest = text.slice(last), w = rest.match(PLURAL);
      if (w) {
        const many = lastVal > 1;
        out += w[1] + w[2] + (many ? "s" : "");
        last += w[0].length;
      }
      return m;
    });
    return out + text.slice(last);
  };

  const amts = [...list.querySelectorAll("li b")];
  amts.forEach(b => { b.dataset.base = b.textContent; });

  // "Serves 4" / "Makes 25 to 30" in the header follows the portions too.
  const SERVES = /\b(Serves|Makes)( about| up to)? (\d+)(?: to (\d+))?/;
  const hero = document.querySelector(".hero") || document.body;
  const walk = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT);
  let servesNode = null;
  while (walk.nextNode()) if (SERVES.test(walk.currentNode.nodeValue)) { servesNode = walk.currentNode; break; }
  const servesBase = servesNode && servesNode.nodeValue;
  const servesText = k => servesBase.replace(SERVES, (m, w, ab, a, b) => {
    const r = n => Math.max(1, Math.round(n * k));
    return w + (ab || "") + " " + r(+a) + (b ? " to " + r(+b) : "");
  });

  // Step card: the page rewrites #cd and #cl on every step, so follow those changes.
  const UNIT = "(?:tsp|tbsp|Tbsp|teaspoons?|tablespoons?|cups?|oz|g|kg|ml|mL|L|lbs?|pints?|cloves?|cans?|jars?)\\b";
  const N = "(?:\\d+(?:\\.\\d+)?)?[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+(?:\\.\\d+)?";
  const MEASURED = new RegExp("(?:" + N + ")(?:\\s?[–-]\\s?(?:" + N + "))?\\s?" + UNIT, "g");
  const NOT_AMOUNT = /\b(min|mins|minutes?|hours?|hrs?|sec|seconds?)\b|°|oven|pressure|sealing/i;
  const scaleStep = (t, k) => t.replace(MEASURED, m => scale(m, k));
  const scaleChip = (t, k) => NOT_AMOUNT.test(t) ? t : scale(t, k);
  const cd = document.getElementById("cd"), cl = document.getElementById("cl");
  let cdBase = cd && cd.textContent, cdOut = cdBase, cur = 1;
  const applySteps = () => {
    if (cd) {
      if (cd.textContent !== cdOut) cdBase = cd.textContent;
      cdOut = cur === 1 ? cdBase : scaleStep(cdBase, cur);
      if (cd.textContent !== cdOut) cd.textContent = cdOut;
    }
    if (cl) cl.querySelectorAll("li").forEach(li => {
      if (li.dataset.base == null || li.textContent !== li.dataset.out) li.dataset.base = li.textContent;
      const out = cur === 1 ? li.dataset.base : scaleChip(li.dataset.base, cur);
      li.dataset.out = out;
      if (li.textContent !== out) li.textContent = out;
    });
  };
  const mo = new MutationObserver(applySteps);
  [cd, cl].forEach(el => el && mo.observe(el, { childList: true, characterData: true, subtree: true }));

  const btns = [...box.querySelectorAll("button[data-k]")];
  const key = "portions:" + location.pathname;

  const set = k => {
    amts.forEach(b => { b.textContent = k === 1 ? b.dataset.base : scale(b.dataset.base, k); });
    btns.forEach(btn => btn.setAttribute("aria-pressed", String(+btn.dataset.k === k)));
    if (servesNode) servesNode.nodeValue = servesText(k);
    cur = k; applySteps();
    try { k === 1 ? localStorage.removeItem(key) : localStorage.setItem(key, k); } catch (e) {}
  };

  btns.forEach(btn => btn.addEventListener("click", () => set(+btn.dataset.k)));
  let saved = null;
  try { saved = +localStorage.getItem(key); } catch (e) {}
  set(saved === 0.5 || saved === 2 ? saved : 1);
})();
