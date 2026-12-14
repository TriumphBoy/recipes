/* Portion buttons (½×, 1×, 2×) for the ingredient list.
   Each page has <div class="portions" id="portions"> above <ul id="ing">.
   Amounts live in the <b> of each ingredient; this rescales the numbers in them. */
(() => {
  const box = document.getElementById("portions");
  const list = document.getElementById("ing");
  if (!box || !list) return;

  const css = document.createElement("style");
  css.textContent = `
.portions{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin:0 0 16px}
.portions .pl{font-weight:700;color:var(--mut);font-size:14px}
.portions .seg{display:inline-flex;border:2px solid var(--sage);border-radius:99px;overflow:hidden}
.portions button{font:inherit;font-weight:700;font-size:15px;min-width:56px;min-height:40px;padding:6px 16px;border:0;background:transparent;color:var(--ink);cursor:pointer}
.portions button+button{border-left:2px solid var(--sage)}
.portions button[aria-pressed=true]{background:var(--sage);color:#f4f7f0}
.portions button:not([aria-pressed=true]):hover{background:var(--soft)}
.portions .pn{flex-basis:100%;margin:0;font-size:14px;color:var(--mut)}
.portions .pn[hidden]{display:none}`;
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

  const note = box.querySelector(".pn");
  const btns = [...box.querySelectorAll("button[data-k]")];
  const key = "portions:" + location.pathname;

  const set = k => {
    amts.forEach(b => { b.textContent = k === 1 ? b.dataset.base : scale(b.dataset.base, k); });
    btns.forEach(btn => btn.setAttribute("aria-pressed", String(+btn.dataset.k === k)));
    if (servesNode) servesNode.nodeValue = servesText(k);
    if (note) note.hidden = k === 1;
    try { k === 1 ? localStorage.removeItem(key) : localStorage.setItem(key, k); } catch (e) {}
  };

  btns.forEach(btn => btn.addEventListener("click", () => set(+btn.dataset.k)));
  let saved = null;
  try { saved = +localStorage.getItem(key); } catch (e) {}
  set(saved === 0.5 || saved === 2 ? saved : 1);
})();
