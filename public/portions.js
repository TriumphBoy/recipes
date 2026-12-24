/* Recipe controls in the header, above the steps: Portions (½×, 1×, 2×),
   Measure (Cups / Metric) and Temp (°F / °C).
   Each page has <div class="portions" id="portions"> with the portion buttons;
   this script adds the Measure and Temp buttons when the page has something to convert.
   It rewrites: the <b> amount of each ingredient in #ing, the "Serves N" line,
   the step text (#cd), the step's "need" chips (#cl), the "Look for" cue (#cc)
   and the notes. Portions scale amounts only, never times or temperatures.
   It also adds Text A− / A+ size buttons (see "text size" below), a Print button
   at the top right of the header (see "print" below) and the timer alarm with its
   volume buttons (see "timer sound" below). */
(() => {
  const box = document.getElementById("portions");
  const list = document.getElementById("ing");
  if (!box || !list) return;

  const css = document.createElement("style");
  css.textContent = `
.portions{display:flex;flex-wrap:wrap;align-items:center;gap:10px 26px;margin:calc(-1 * clamp(6px,1.5vw,14px)) 0 clamp(18px,3vw,26px)}
.portions .pg{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.portions .pl{font-weight:700;margin-right:4px}
.portions button{font:inherit;font-weight:700;font-size:16px;min-width:58px;min-height:44px;padding:8px 18px;border:0;border-radius:99px;background:rgba(255,255,255,.12);color:inherit;cursor:pointer}
.portions button:hover{background:rgba(255,255,255,.22)}
.portions button[aria-pressed=true]{background:#f4f7f0;color:#2f4229}`;
  document.head.appendChild(css);

  /* ---------- numbers ---------- */
  const FR = { "¼": .25, "½": .5, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875 };
  const NICE = [[0, ""], [1 / 8, "⅛"], [1 / 4, "¼"], [1 / 3, "⅓"], [3 / 8, "⅜"], [1 / 2, "½"], [5 / 8, "⅝"], [2 / 3, "⅔"], [3 / 4, "¾"], [7 / 8, "⅞"], [1, ""]];
  const N = "(?:\\d+(?:\\.\\d+)?)?[¼½¾⅓⅔⅛⅜⅝⅞]|\\d+\\/\\d+|\\d+(?:\\.\\d+)?";
  const NUM = new RegExp(N, "g");
  const val = m => {
    const f = m.slice(-1);
    if (FR[f] != null) return (m.length > 1 ? +m.slice(0, -1) : 0) + FR[f];
    if (m.includes("/")) { const [p, q] = m.split("/"); return p / q; }
    return +m;
  };
  const fmt = v => {
    if (v >= 10) return String(Math.round(v));
    if (v > 0 && v < 0.1) return "1/16";
    let whole = Math.floor(v), best = NICE[0], d = 9;
    for (const n of NICE) { const e = Math.abs(v - whole - n[0]); if (e < d) { d = e; best = n; } }
    if (best[0] === 1) { whole += 1; best = NICE[0]; }
    return (whole || !best[1] ? String(whole) : "") + best[1];
  };

  /* ---------- portions ---------- */
  // Count words that take an "s" when there is more than one.
  const PLURAL = /^(\s*)(clove|can|jar|head|bunch|pint|cup|stick|sprig|slice)(s?)\b/i;
  const scale = (text, k) => {
    let last = 0, out = "";
    text.replace(NUM, (m, i) => {
      const v = val(m) * k;
      out += text.slice(last, i) + fmt(v);
      last = i + m.length;
      const w = text.slice(last).match(PLURAL);
      if (w) { out += w[1] + w[2] + (v > 1 ? "s" : ""); last += w[0].length; }
      return m;
    });
    return out + text.slice(last);
  };
  const UNIT = "(?:tsp|tbsp|Tbsp|teaspoons?|tablespoons?|cups?|fl oz|oz|g|kg|ml|mL|L|lbs?|pints?|cloves?|cans?|jars?)\\b";
  const MEASURED = new RegExp("(?:" + N + ")(?:\\s?[–-]\\s?(?:" + N + "))?\\s?" + UNIT, "g");
  const NOT_AMOUNT = /\b(min|mins|minutes?|hours?|hrs?|sec|seconds?)\b|°|oven|pressure|sealing/i;
  const scaleStep = (t, k) => k === 1 ? t : t.replace(MEASURED, m => scale(m, k));
  const scaleChip = (t, k) => k === 1 || NOT_AMOUNT.test(t) ? t : scale(t, k);
  const scaleAll = (t, k) => k === 1 ? t : scale(t, k);
  const keep = t => t;

  /* ---------- measure: cups / metric ---------- */
  const Q = "(?:" + N + ")(?:\\s?[–-]\\s?(?:" + N + "))?";
  const MU = "(?:fl oz|oz|lbs?|cups?|pints?|kg|g|ml|mL|L)(?![\\w°])";
  const MTOK = Q + "\\s?" + MU;
  const MTOK_RE = new RegExp("(" + Q + ")\\s?(" + MU + ")", "g");
  const MPAIR = new RegExp("(" + MTOK + ")(\\s?\\((?:about )?|\\s?\\/\\s?)(" + MTOK + ")(\\))?", "g");
  const US = { cup: ["ml", 250], cups: ["ml", 250], oz: ["g", 28.35], "fl oz": ["ml", 30], lb: ["g", 453.6], lbs: ["g", 453.6], pint: ["ml", 475], pints: ["ml", 475] };
  const METRIC = { g: 1, kg: 1000, ml: 1, mL: 1, L: 1000 };
  const sysOf = tok => { const m = tok.match(/(fl oz|oz|lbs?|cups?|pints?|kg|g|ml|mL|L)$/); return m && METRIC[m[1]] ? "metric" : "us"; };
  const roundMetric = v => v < 20 ? Math.round(v) : v < 300 ? Math.round(v / 5) * 5 : Math.round(v / 25) * 25;
  const toMetric = (vals, unit) => {
    const [base, f] = US[unit];
    const vs = vals.map(v => v * f);
    if (vs[vs.length - 1] >= 1000) return vs.map(v => +(v / 1000).toFixed(1)).join("–") + " " + (base === "g" ? "kg" : "L");
    return vs.map(roundMetric).join("–") + " " + base;
  };
  const toUS = (vals, unit) => {
    const vs = vals.map(v => v * METRIC[unit]);
    const top = vs[vs.length - 1];
    if (unit === "g" || unit === "kg") {
      if (top >= 450) return vs.map(v => fmt(v / 453.6)).join("–") + " lb";
      return vs.map(v => fmt(Math.round(v / 28.35 * 2) / 2)).join("–") + " oz";
    }
    if (top >= 60) { const c = vs.map(v => v / 250); return c.map(fmt).join("–") + (c[c.length - 1] > 1 ? " cups" : " cup"); }
    return vs.map(v => fmt(v / 15)).join("–") + " tbsp";
  };
  const convTok = (q, unit, sys) => {
    const isMetric = METRIC[unit] != null;
    if ((sys === "metric") === isMetric) return null;
    const vals = q.split(/\s?[–-]\s?/).map(val);
    return isMetric ? toUS(vals, unit) : toMetric(vals, unit);
  };
  const measure = (t, sys) => {
    if (!sys) return t;
    // "2 lb (900 g)" and "(13.5 oz / 400 ml)": keep only the one in the chosen system.
    t = t.replace(MPAIR, (m, a, sep, b, close) => {
      if (sysOf(a) === sysOf(b)) return m;
      const pick = sysOf(a) === sys ? a : b;
      return sep.includes("(") ? pick : pick + (close || "");
    });
    return t.replace(MTOK_RE, (m, q, unit) => convTok(q, unit, sys) || m);
  };
  // After scaling: 1800 g -> 1.8 kg, 2000 ml -> 2 L.
  const BIG = new RegExp("(" + Q + ")\\s?(g|ml|mL)(?![\\w°])", "g");
  const tidy = t => t.replace(BIG, (m, q, unit) => {
    const vals = q.split(/\s?[–-]\s?/).map(val);
    return vals[vals.length - 1] >= 1000 ? vals.map(v => +(v / 1000).toFixed(2)).join("–") + (unit === "g" ? " kg" : " L") : m;
  });

  /* ---------- temperature: °F / °C ---------- */
  const TTOK = "\\d+\\s?°\\s?[FC]";
  const TPAIR = new RegExp("(" + TTOK + ")(\\s?\\(|\\s?\\/\\s?)(" + TTOK + ")(\\))?", "g");
  const TTOK_RE = /(\d+)\s?°\s?([FC])/g;
  const tSys = tok => tok.slice(-1);
  const temp = (t, sys) => {
    if (!sys) return t;
    t = t.replace(TPAIR, (m, a, sep, b, close) => tSys(a) === tSys(b) ? m : (tSys(a) === sys ? a : b) + (sep.includes("(") ? "" : close || ""));
    return t.replace(TTOK_RE, (m, n, u) => {
      if (u === sys) return m;
      n = +n;
      if (sys === "C") { const c = (n - 32) * 5 / 9; return (n >= 250 ? Math.round(c / 10) * 10 : Math.round(c)) + "°C"; }
      const f = n * 9 / 5 + 32;
      return (n >= 120 ? Math.round(f / 25) * 25 : Math.round(f)) + "°F";
    });
  };

  /* ---------- what gets rewritten ---------- */
  const st = { k: 1, m: null, t: null };
  const render = (base, scaler) => {
    const scaled = scaler(base, st.k);
    return temp(st.k === 1 && !st.m ? scaled : tidy(measure(scaled, st.m)), st.t);
  };

  // Static text: ingredient amounts and notes.
  const statics = [];
  list.querySelectorAll("li b").forEach(el => statics.push([el, el.textContent, scaleAll]));
  // Notes: text nodes only, so links in them survive.
  document.querySelectorAll(".note p").forEach(p => {
    const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (/\d/.test(w.currentNode.nodeValue)) statics.push([w.currentNode, w.currentNode.nodeValue, keep]);
  });

  // Step card: the page rewrites these on every step, so follow those changes.
  const live = [["cd", scaleStep], ["cc", keep]].map(([id, f]) => [document.getElementById(id), f]).filter(x => x[0]);
  const cl = document.getElementById("cl");
  const applyLive = () => {
    live.forEach(o => {
      const [el, f] = o;
      if (o.out == null || el.textContent !== o.out) o.base = el.textContent;
      o.out = render(o.base, f);
      if (el.textContent !== o.out) el.textContent = o.out;
    });
    if (cl) cl.querySelectorAll("li").forEach(li => {
      if (li.dataset.base == null || li.textContent !== li.dataset.out) li.dataset.base = li.textContent;
      const out = render(li.dataset.base, scaleChip);
      li.dataset.out = out;
      if (li.textContent !== out) li.textContent = out;
    });
  };
  const mo = new MutationObserver(applyLive);
  [...live.map(o => o[0]), cl].forEach(el => el && mo.observe(el, { childList: true, characterData: true, subtree: true }));

  // "Serves 4" / "Makes 25 to 30" in the header follows the portions.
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

  // Which systems does the page use as written? The buttons only show if there is something to convert.
  const ingText = statics.map(s => s[1]).join(" ");
  const stepsSrc = [...document.querySelectorAll("script:not([src])")].map(s => s.textContent).join(" ");
  let us = 0, met = 0;
  ((ingText + " " + stepsSrc).match(new RegExp(MTOK, "g")) || []).forEach(tok => sysOf(tok) === "metric" ? met++ : us++);
  const hasMeasure = us + met > 0;
  const temps = (ingText + " " + stepsSrc).match(/\d+\s?°\s?[FC]/g) || [];
  const hasTemp = temps.length > 0;
  const firstTemp = hasTemp ? tSys(temps[0]) : null;

  /* ---------- buttons ---------- */
  const group = (label, key, opts) => {
    const g = document.createElement("div");
    g.className = "pg"; g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    g.innerHTML = `<span class="pl">${label}</span>` + opts.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="false">${t}</button>`).join("");
    box.appendChild(g);
    return [...g.querySelectorAll("button")];
  };
  // Put the page's own portion buttons in a group of their own.
  const pg = document.createElement("div");
  pg.className = "pg"; pg.setAttribute("role", "group"); pg.setAttribute("aria-label", "Portions");
  box.removeAttribute("role"); box.setAttribute("aria-label", "Recipe options");
  while (box.firstChild) pg.appendChild(box.firstChild);
  box.appendChild(pg);
  const kBtns = [...pg.querySelectorAll("button[data-k]")];
  const mBtns = hasMeasure ? group("Measure", "m", [["us", "Cups"], ["metric", "Metric"]]) : [];
  const tBtns = hasTemp ? group("Temp", "t", [["F", "°F"], ["C", "°C"]]) : [];

  const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const load = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const kKey = "portions:" + location.pathname;

  const apply = () => {
    statics.forEach(([el, base, f]) => { const out = render(base, f); if (el.textContent !== out) el.textContent = out; });
    if (servesNode) servesNode.nodeValue = servesText(st.k);
    applyLive();
    kBtns.forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.k === st.k)));
    // Until someone picks, the page shows as written and its main system is lit.
    const m = st.m || (met > us ? "metric" : "us"), t = st.t || firstTemp;
    mBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.m === m)));
    tBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.t === t)));
  };

  kBtns.forEach(b => b.addEventListener("click", () => { st.k = +b.dataset.k; store(kKey, st.k === 1 ? null : st.k); apply(); }));
  mBtns.forEach(b => b.addEventListener("click", () => { st.m = b.dataset.m; store("measure", st.m); apply(); }));
  tBtns.forEach(b => b.addEventListener("click", () => { st.t = b.dataset.t; store("temp", st.t); apply(); }));

  const sk = +load(kKey), sm = load("measure"), stt = load("temp");
  st.k = sk === 0.5 || sk === 2 ? sk : 1;
  st.m = hasMeasure && (sm === "us" || sm === "metric") ? sm : null;
  st.t = hasTemp && (stt === "F" || stt === "C") ? stt : null;
  apply();

  /* ---------- text size ---------- */
  // "Text A− A+" in the header. Makes the step card, the step strip and the
  // ingredients and notes bigger or smaller (not the animation). One setting for
  // the whole site, remembered between visits.
  const SIZES = [0.9, 1, 1.15, 1.3, 1.5, 1.75];
  const tg = document.createElement("div");
  tg.className = "pg"; tg.setAttribute("role", "group"); tg.setAttribute("aria-label", "Text size");
  tg.innerHTML = `<span class="pl">Text</span><button type="button" data-z="-1" aria-label="Smaller text">A−</button><button type="button" data-z="1" aria-label="Bigger text" class="zbig">A+</button>`;
  box.appendChild(tg);
  const [zDown, zUp] = tg.querySelectorAll("button");
  let zi = SIZES.indexOf(+load("textsize"));
  if (zi < 0) zi = 1;
  const applyZoom = () => {
    document.documentElement.style.setProperty("--tz", SIZES[zi]);
    zDown.disabled = zi === 0;
    zUp.disabled = zi === SIZES.length - 1;
  };
  [zDown, zUp].forEach(b => b.addEventListener("click", () => {
    zi = Math.max(0, Math.min(SIZES.length - 1, zi + +b.dataset.z));
    store("textsize", SIZES[zi] === 1 ? null : SIZES[zi]);
    applyZoom();
  }));
  applyZoom();
  const zcss = document.createElement("style");
  zcss.textContent = `
.stage .card,.hero .strip,body>section.band>.wrap{zoom:var(--tz,1)}
.portions button.zbig{font-size:20px}
.portions button:disabled{opacity:.4;cursor:default;background:rgba(255,255,255,.12)}
@media print{.stage .card,.hero .strip,body>section.band>.wrap{zoom:1}}`;
  document.head.appendChild(zcss);

  /* ---------- photo ---------- */
  // The recipe's photo from its home-page card (<slug>/<slug>.jpg) opens the page:
  // above the title on phones, beside it on wider screens. Not printed.
  const topEl = document.querySelector(".hero .top");
  const slug = location.pathname.replace(/\/(index\.html)?$/, "").split("/").pop();
  if (topEl && slug && location.hash !== "#thumb") {
    const lead = document.createElement("div");
    lead.className = "lead";
    const img = document.createElement("img");
    img.className = "photo"; img.width = 1200; img.height = 900;
    img.alt = topEl.querySelector("h1").textContent;
    img.onerror = () => { img.remove(); lead.classList.remove("lead"); };
    img.src = slug + ".jpg";
    topEl.before(lead);
    lead.append(img, topEl);
    const lcss = document.createElement("style");
    lcss.textContent = `
.lead{display:grid;gap:18px;margin-bottom:clamp(18px,3vw,30px)}
.lead .photo{display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:18px}
.lead .top{margin-bottom:0}
@media(min-width:760px){.lead{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,4vw,48px);align-items:center}.lead .top{flex-direction:column;align-items:start;justify-content:center;flex-wrap:nowrap}}
@media print{.lead{display:block}.lead .photo{display:none}}`;
    document.head.appendChild(lcss);
  }

  /* ---------- print ---------- */
  // A Print button at the top right of the header. The printout shows the title,
  // ingredients, every step written out (in the portions and units picked) and the notes,
  // without the animation, buttons or timers.
  const home = document.querySelector(".hero .home");
  if (home) {
    const row = document.createElement("div");
    row.className = "toprow";
    home.before(row);
    row.appendChild(home);
    const pb = document.createElement("button");
    pb.type = "button"; pb.className = "printbtn"; pb.textContent = "Print";
    pb.setAttribute("aria-label", "Print this recipe");
    row.appendChild(pb);
    pb.addEventListener("click", () => window.print());
  }
  // The steps live in the page's own script as "const S=[ ... ];" (inside a block, so not global).
  let steps = null;
  try {
    const m = stepsSrc.match(/(?:^|\n)const S=(\[[\s\S]*?\n\]);/);
    if (m) steps = Function('"use strict";return ' + m[1])();
    if (!Array.isArray(steps)) steps = null;
  } catch (e) { steps = null; }
  /* ---------- timer sound ---------- */
  // "Timer Off / Low / Med / Loud" (alarm volume) in the header, on pages with step timers.
  // Tapping a level plays a sample. One setting for the whole site, remembered.
  // The page calls timerSound.start(tick) when a timer starts (that tap is what lets
  // the browser play sound later) and timerSound.ring() when one finishes. The alarm
  // keeps going until the finished timer is turned off or given another minute.
  const dockEl = document.getElementById("dock");
  if (dockEl && steps && steps.some(s => s.tm)) {
    const LEVELS = { off: 0, low: .12, medium: .4, loud: 1 };
    const saved = load("timersound");
    let level = LEVELS[saved] != null ? saved : "loud";
    let ctx = null, out = null, loop = null, worker = null, lock = null, playing = [];

    const unlock = () => {
      try {
        // iPhone: "playback" sound is not muted by the silent switch (iOS 17 and later).
        if (navigator.audioSession) navigator.audioSession.type = "playback";
      } catch (e) {}
      try {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          out = ctx.createGain();
          out.gain.value = LEVELS[level];
          out.connect(ctx.destination);
        }
        if (ctx.state !== "running") { const p = ctx.resume(); if (p) p.catch(() => {}); }
      } catch (e) {}
    };
    // Four quick two-tone beeps, pitched where small phone speakers are strongest.
    const burst = () => {
      if (!ctx) return;
      try {
        for (let i = 0; i < 4; i++) {
          const t = ctx.currentTime + .03 + i * .2;
          [[2093, .5], [2637, .3]].forEach(([hz, peak]) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = "triangle"; o.frequency.value = hz;
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(peak, t + .008);
            g.gain.setValueAtTime(peak, t + .11);
            g.gain.linearRampToValueAtTime(0, t + .14);
            o.connect(g); g.connect(out);
            o.start(t); o.stop(t + .15);
            playing.push(o);
            o.onended = () => { playing = playing.filter(x => x !== o); };
          });
        }
      } catch (e) {}
    };
    const hush = () => {
      clearInterval(loop); loop = null;
      playing.forEach(o => { try { o.stop(); } catch (e) {} });
      playing = [];
    };
    const ringing = () => dockEl.querySelector(".tm.done");
    const ring = () => {
      if (loop) return;
      unlock(); burst();
      loop = setInterval(() => {
        if (!ringing()) return hush();
        unlock(); burst();
      }, 1500);
    };

    // Keep the screen on while a timer is on the page: a locked phone pauses the page and its timers.
    const holdScreen = async () => {
      if (lock || !navigator.wakeLock || document.hidden || !dockEl.children.length) return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (lock || !dockEl.children.length) { l.release(); return; }
        lock = l;
        l.addEventListener("release", () => { if (lock === l) lock = null; });
      } catch (e) {}
    };
    // Browsers slow down setInterval in background tabs, so a worker keeps the countdown on time.
    const start = tick => {
      unlock();
      if (worker || !tick) return;
      try {
        const url = URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),500)"], { type: "text/javascript" }));
        worker = new Worker(url);
        worker.onmessage = () => tick();
      } catch (e) { worker = null; }
    };
    new MutationObserver(() => {
      if (loop && !ringing()) hush();
      if (dockEl.children.length) { holdScreen(); return; }
      if (worker) { worker.terminate(); worker = null; }
      if (lock) lock.release();
    }).observe(dockEl, { childList: true });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (ctx) unlock(); holdScreen(); } });
    // A phone call or another app can pause the page's sound; the next tap brings it back.
    document.addEventListener("click", () => { if (ctx && dockEl.children.length) unlock(); });

    // On a finished timer the ✕ becomes a clear "Turn off" button.
    const dcss = document.createElement("style");
    dcss.textContent = `
.tm.done button[data-a=x]{font-size:0;min-height:44px;padding:0 16px;background:#2a1a05;color:#fff;border-color:#2a1a05}
.tm.done button[data-a=x]::after{content:"Turn off";font-size:16px;font-weight:700}`;
    document.head.appendChild(dcss);

    const vBtns = group("Timer", "v", [["off", "Off"], ["low", "Low"], ["medium", "Med"], ["loud", "Loud"]]);
    vBtns[0].parentElement.setAttribute("aria-label", "Timer sound volume");
    const showLevel = () => vBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === level)));
    vBtns.forEach(b => b.addEventListener("click", () => {
      level = b.dataset.v;
      store("timersound", level);
      showLevel(); unlock();
      if (out) out.gain.value = LEVELS[level];
      if (!loop) { hush(); burst(); }
    }));
    showLevel();
    window.timerSound = { start, ring };
  }

  const ingCol = list.closest(".cols > *") || list.parentElement;
  let ps = null;
  if (steps && ingCol) {
    ps = document.createElement("div");
    ps.className = "psteps";
    ingCol.after(ps);
  }
  const buildPrint = () => {
    if (!ps) return;
    ps.innerHTML = "<h2>Steps</h2><ol></ol>";
    const ol = ps.querySelector("ol");
    // A page whose steps change (roast turkey's weight box) shares them as window.recipeSteps.
    (window.recipeSteps || steps).forEach(x => {
      const li = document.createElement("li");
      const h = document.createElement("b"); h.textContent = x.t || "";
      const d = document.createElement("span"); d.textContent = render(x.d || "", scaleStep);
      li.append(h, d);
      ol.appendChild(li);
    });
  };
  buildPrint();
  addEventListener("beforeprint", buildPrint);
  const pcss = document.createElement("style");
  pcss.textContent = `
.toprow{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.toprow .home{margin-bottom:0}
.printbtn{display:inline-flex;align-items:center;gap:8px;font:inherit;font-weight:700;font-size:16px;min-height:44px;padding:8px 20px;border:0;border-radius:99px;background:rgba(255,255,255,.12);color:inherit;cursor:pointer}
.printbtn::before{content:"";width:18px;height:18px;background:currentColor;-webkit-mask:var(--pi) center/contain no-repeat;mask:var(--pi) center/contain no-repeat;--pi:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linejoin='round'%3E%3Cpath d='M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'/%3E%3Cpath d='M6 14h12v7H6z'/%3E%3C/svg%3E")}
.printbtn:hover{background:rgba(255,255,255,.22)}
.psteps{display:none}
@media print{
  :root{color-scheme:light}
  @page{margin:16mm}
  body{background:#fff!important;color:#111!important;font-size:12pt}
  .band{padding:0 0 14pt!important}
  .hero{background:none!important;color:#111!important}
  .hero .top{margin-bottom:10pt}
  .hero .top p{color:#333!important}
  .toprow,.portions,.stage,.strip,.ing input,.mut{display:none!important}
  .cols{display:block!important}
  .cols h2,.psteps h2{font-size:18pt;margin:14pt 0 6pt}
  .ing label{min-height:0;padding:3pt 0}
  .ing input:checked+span{opacity:1;text-decoration:none}
  .psteps{display:block}
  .psteps ol{margin:0;padding-left:20pt}
  .psteps li{margin:0 0 8pt;break-inside:avoid}
  .psteps li b{display:block}
  .notes{margin-top:14pt}
  .note{background:none!important;border:1px solid #ccc;break-inside:avoid}
  a{color:inherit}
}`;
  document.head.appendChild(pcss);
})();
