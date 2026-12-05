/* Math illustrations · shared kit · illus.js  (no dependencies)
   Stepper (Next/Back + ← → keys), tabs closed by default, phone rule for SVG labels,
   drag handles (mouse + touch + keyboard), small SVG helpers.
   Rulebook: skill "math-illustration-style". */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /** Number for display: fixed decimals, trailing ".0" dropped if trim, real minus sign. */
  function fmt(v, d = 1, trim = true) {
    let s = (+v).toFixed(d);
    if (trim && s.includes(".")) s = s.replace(/\.?0+$/, "");
    if (s === "-0") s = "0";
    return s.replace("-", "−");
  }

  /** Create an SVG element: el("circle", {cx:1, cy:2, r:5, class:"d-r1"}, parent). Key "text" sets textContent. */
  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  /** Label with white halo. cls e.g. "t-r1 it", "sm t-muted". */
  const label = (parent, x, y, text, cls = "") => el("text", { x, y, class: ("lbl " + cls).trim(), text }, parent);
  /** Dot scaled with the phone factor k: dot(parent, x, y, "d-r1", 7). */
  const dot = (parent, cx, cy, cls, r = 7) => el("circle", { cx, cy, r: r * k(parent.ownerSVGElement || parent), class: cls }, parent);
  /** Arrowhead as a real path (not <marker>), so the label check can see it. */
  function arrow(parent, x1, y1, x2, y2, cls = "s-given", size = 12) {
    size *= k(parent.ownerSVGElement || parent);
    el("line", { x1, y1, x2, y2, class: cls }, parent);
    const a = Math.atan2(y2 - y1, x2 - x1), s = size;
    const p = (t) => `${x2 - s * Math.cos(a + t)},${y2 - s * Math.sin(a + t)}`;
    return el("path", { d: `M${p(0.45)} L${x2},${y2} L${p(-0.45)}`, class: cls + " s-solid", "stroke-linejoin": "round" }, parent);
  }

  /** Stepper. steps[0] is the start state. A caption is a string or a function (for captions with live numbers).
      Elements with data-step="k" show from step k on, data-only="k" only at step k. onStep(step, prevStep).
      Wires #ill-back, #ill-next, #ill-step, #ill-dots and the ← → keys. api: go(n), setSteps(list, at), refresh(). */
  function stepper({ steps, start = 0, onStep } = {}) {
    let LAST = steps.length - 1, prev = start;
    const back = $("#ill-back"), next = $("#ill-next"), cap = $("#ill-step"), dots = $("#ill-dots");
    $$("[data-step],[data-only]").forEach((e) => e.classList.add("ill-layer"));
    const makeDots = () => { if (dots) dots.innerHTML = steps.slice(1).map(() => "<i></i>").join(""); };
    makeDots();
    let step = start;
    function go(n) {
      prev = step;
      step = clamp(n, 0, LAST);
      $$("[data-step]").forEach((e) => e.classList.toggle("on", step >= +e.dataset.step));
      $$("[data-only]").forEach((e) => e.classList.toggle("on", step === +e.dataset.only));
      if (cap) cap.textContent = (typeof steps[step] === "function" ? steps[step]() : steps[step]) || "\u00a0";
      if (dots) [...dots.children].forEach((d, i) => d.classList.toggle("on", i < step));
      if (back) back.disabled = step === 0;
      if (next) next.disabled = step === LAST;
      if (onStep) onStep(step, prev);
      return api;
    }
    /** Swap the whole step list (e.g. another activity in a menu) and go to `at`. */
    function setSteps(list, at = 0) { steps = list; LAST = steps.length - 1; makeDots(); step = at; prev = at; return go(at); }
    if (back) back.addEventListener("click", () => go(step - 1));
    if (next) next.addEventListener("click", () => go(step + 1));
    document.addEventListener("keydown", (e) => {
      const t = e.target;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (t.closest && t.closest("input,select,textarea,[contenteditable],[role=slider]")) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(step + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(step - 1); }
    });
    const api = { go, setSteps, refresh: () => go(step), get step() { return step; }, get last() { return LAST; } };
    Illus.current = api;
    step = start; prev = start; go(start);
    return api;
  }

  /** Tabs Values / The rule / Try it: always closed when the page opens. */
  function closeTabs() { $$("details.ill-tab").forEach((d) => d.removeAttribute("open")); }

  /** Phone rule. On screens ≤ 600 px use data-vb-phone (viewBox zoomed to the content) if given, then scale
      labels so the small label size is never under minPx on screen. Sets --k on the svg; calls onFit({phone,k,scale}). */
  function fitSvg(svg, { minPx = 14, onFit } = {}) {
    const vbDesk = svg.getAttribute("viewBox"), vbPhone = svg.dataset.vbPhone;
    let raf = 0;
    function apply() {
      const phone = window.innerWidth <= 600;
      svg.setAttribute("viewBox", phone && vbPhone ? vbPhone : vbDesk);
      const vb = svg.viewBox.baseVal, w = svg.getBoundingClientRect().width || vb.width;
      const scale = w / vb.width;
      const small = parseFloat(getComputedStyle(svg).getPropertyValue("--lbl-sm")) || 18;
      const k = Math.max(1, minPx / (small * scale));
      svg.style.setProperty("--k", k.toFixed(3));
      svg.dataset.k = k.toFixed(3); svg.dataset.scale = scale.toFixed(4);
      if (onFit) onFit({ phone, k, scale });
    }
    window.addEventListener("resize", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(apply); });
    apply();
    return apply;
  }
  const k = (svg) => +(svg.dataset.k || 1);

  /** Make an SVG element draggable (mouse, pen, touch) and keyboard-movable.
      move(p) gets the pointer in SVG user units {x,y}; key(dir, big) gets -1/+1 for ←/→ (or ↓/↑). */
  function drag(handle, svg, { move, key, label: aria = "Drag" } = {}) {
    handle.classList.add("handle");
    handle.setAttribute("tabindex", "0");
    handle.setAttribute("role", "slider");
    handle.setAttribute("aria-label", aria);
    const toSvg = (e) => {
      const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    };
    let on = false;
    handle.addEventListener("pointerdown", (e) => { on = true; handle.setPointerCapture(e.pointerId); e.preventDefault(); move && move(toSvg(e)); });
    handle.addEventListener("pointermove", (e) => { if (on && move) move(toSvg(e)); });
    const end = () => { on = false; };
    handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
    handle.addEventListener("keydown", (e) => {
      const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (dir && key) { e.preventDefault(); e.stopPropagation(); key(dir, e.shiftKey); }
    });
  }

  /** Slider: keeps the number in <span class="val" data-for="id"> up to date. Returns the input. */
  function slider(id, show = (v) => fmt(v), onInput) {
    const inp = document.getElementById(id), out = $(`.val[data-for="${id}"]`);
    const upd = () => { if (out) out.textContent = show(+inp.value); };
    inp.addEventListener("input", () => { upd(); if (onInput) onInput(+inp.value); });
    upd();
    return inp;
  }

  /** Values tab: rows = [[name html, value text, cls?], ...] */
  function values(box, rows) {
    box.innerHTML = rows.map(([n, v, c]) => `<div class="${c || ""}"><span>${n}</span><span>${v}</span></div>`).join("");
  }

  /** Put an HTML element (.ill-at) on the picture at viewBox point (x, y): it never moves when other things appear. */
  function place(elm, x, y, vbW = 1000, vbH = 545) { elm.style.left = (100 * x / vbW) + "%"; elm.style.top = (100 * y / vbH) + "%"; return elm; }

  /** Pop-up card (e.g. The rule): button toggles it; ×, Esc or a tap outside the card closes it. */
  function pop(button, box) {
    const close = () => { box.hidden = true; button.setAttribute("aria-expanded", "false"); };
    button.setAttribute("aria-expanded", "false");
    button.addEventListener("click", () => { box.hidden = !box.hidden; button.setAttribute("aria-expanded", String(!box.hidden)); });
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".x")) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close(); });
    return { close };
  }

  const Illus = { $, $$, clamp, fmt, el, label, dot, arrow, stepper, closeTabs, fitSvg, k, drag, slider, values, place, pop, current: null };
  window.Illus = Illus;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", closeTabs); else closeTabs();
})();

/* =====================================================================
   Pen (Minh 04/12/2026, ticket #9): the SAT Math Lib pen (v0.25.2, with the iPad lag fix) on every illustration.
   - Top bar "Pen" button opens / closes the pen bar (bottom bar, next to Back / Next: nothing else moves).
   - Draws over the whole working area (.ill-main: the picture + the right column). Pen off → taps, −/+ and dragging work.
   - Strokes stay on Next / Back; cleared by Clear, Start over (#restart) and a new activity in the top-bar menu.
   - Ink on the picture is kept in picture units, so it stays on the same spot when the window is resized;
     ink in the right column is kept relative to that column; anything else relative to the whole area.
   - Speed (SML #132): pointer events only collect points; at most ONE repaint per animation frame; a cached base layer
     with the finished strokes; only the live stroke's area is repainted; a highlighter stroke is drawn solid on an
     off-screen canvas the size of ITS box and put on once with its alpha (one stroke = one even colour, under the ink);
     the canvas stays under 16 M device pixels.
   ===================================================================== */
(function () {
  "use strict";
  const ICON = {"pen": "<svg class=\"i-on\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.8 4.6a2.3 2.3 0 0 1 3.3 0l1.3 1.3a2.3 2.3 0 0 1 0 3.3L9 19.6l-4.9 1.1 1.1-4.9z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><path d=\"M13 6.4l4.6 4.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg><svg class=\"i-off\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M14.8 4.6a2.3 2.3 0 0 1 3.3 0l1.3 1.3a2.3 2.3 0 0 1 0 3.3L9 19.6l-4.9 1.1 1.1-4.9z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><path d=\"M13 6.4l4.6 4.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M3.6 3.6l16.8 16.8\" stroke=\"#fff\" stroke-width=\"4.7\" stroke-linecap=\"round\"/><path d=\"M3.6 3.6l16.8 16.8\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\"/></svg>", "eraser": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M13.6 4.7a2 2 0 0 1 2.8 0l3.9 3.9a2 2 0 0 1 0 2.8L12 19.7H8.2l-3.5-3.5a2 2 0 0 1 0-2.8z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><path d=\"M9 9.3l6.7 6.7\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12.4 19.7H20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "select": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 4.4c4.4 0 7.8 2.3 7.8 5.1s-3.4 5.1-7.8 5.1-7.8-2.3-7.8-5.1S7.6 4.4 12 4.4z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-dasharray=\"2.3 2.7\" stroke-linecap=\"round\"/><path d=\"M8 14.2c-1.9 1.2-2.2 3.6-.5 4.7 1.6 1 3.6.2 3.4-1.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "del": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6.6 7.6h10.8l-.9 11.3a1.8 1.8 0 0 1-1.8 1.6H9.3a1.8 1.8 0 0 1-1.8-1.6z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><path d=\"M4.6 7.6h14.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9.6 7.6V5.4a1 1 0 0 1 1-1h2.8a1 1 0 0 1 1 1v2.2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M10.4 11.2v5.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M13.6 11.2v5.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "undo": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M9 4.8L4.6 9.2 9 13.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M4.6 9.2h9.6a5.3 5.3 0 0 1 0 10.6h-3.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "redo": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M15 4.8l4.4 4.4-4.4 4.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M19.4 9.2H9.8a5.3 5.3 0 0 0 0 10.6h3.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "clear": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M6.6 3.6h10.8a3 3 0 0 1 3 3v10.8a3 3 0 0 1-3 3H6.6a3 3 0 0 1-3-3V6.6a3 3 0 0 1 3-3z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><path d=\"M9.2 9.2l5.6 5.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M14.8 9.2l-5.6 5.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "finger": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M8.4 12.4V5a1.7 1.7 0 0 1 3.4 0v5.5l4 .8a2.6 2.6 0 0 1 2.1 2.9l-.6 4.3a3.4 3.4 0 0 1-3.4 2.9h-3.1a3.6 3.6 0 0 1-2.9-1.5l-2.4-3.4a1.6 1.6 0 0 1 2.4-2.1z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"/><path d=\"M14.6 4.6c.9-.9 1.9-.9 2.8 0s1.9.9 2.8 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "1": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5.5 18.5L18.5 5.5\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"/></svg>", "2": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5.5 18.5L18.5 5.5\" stroke=\"currentColor\" stroke-width=\"4.8\" stroke-linecap=\"round\"/></svg>"};
  const PEN_C = { black: "#1b1b1b", blue: "#1f5fd6", red: "#d0263c", green: "#1f8a4c" };
  const PEN_HL = { yellow: ["#f5c400", 0.38], pink: ["#ff6fb5", 0.34], lgreen: ["#6ed66e", 0.36] };
  const MAXPX = 16000000, FINGER_KEY = "illus_finger_draws";
  const P = { bar: false, on: false, color: "blue", w: 1, tool: "pen", strokes: [], hist: [], redo: [], sel: [], lasso: null, live: null, geo: null };
  const R = { raf: 0, base: false, frames: 0, rebuilds: 0, paints: 0, parts: 0, ms: [] };
  let main, cv, base, off, bar, tog, startBtn;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clone = (a) => JSON.parse(JSON.stringify(a));

  /* ---------- where things are (read once per repaint / gesture) ---------- */
  function geo() {
    if (P.geo) return P.geo;
    const m = main.getBoundingClientRect(), w = $(".ill-stagewrap", main), sd = $(".ill-side", main), sv = $(".ill-stage", main);
    const rel = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left - m.left, y: b.top - m.top, w: b.width, h: b.height }; };
    const st = rel(w), c = sv && sv.getScreenCTM && sv.getScreenCTM();
    if (st && c) { st.a = c.a; st.d = c.d; st.e = c.e - m.left; st.f = c.f - m.top; }   // picture (SVG user units) → area px
    return { W: m.width, H: m.height, st, sd: rel(sd), st0: sd ? sd.scrollTop : 0 };
  }
  const inBox = (p, b) => b && p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h;
  function toA(p, a, g) {                       // area px → stored units of anchor a
    if (a === "st") return g.st.a ? [(p[0] - g.st.e) / g.st.a, (p[1] - g.st.f) / g.st.d] : [(p[0] - g.st.x) / g.st.w, (p[1] - g.st.y) / g.st.w];
    if (a === "sd") return [p[0] - g.sd.x, p[1] - g.sd.y + g.st0];
    return [p[0] / g.W, p[1] / g.H];
  }
  function fromA(q, a, g) {                     // stored units → area px
    if (a === "st" && g.st) return g.st.a ? [g.st.e + q[0] * g.st.a, g.st.f + q[1] * g.st.d] : [g.st.x + q[0] * g.st.w, g.st.y + q[1] * g.st.w];
    if (a === "sd" && g.sd) return [g.sd.x + q[0], g.sd.y + q[1] - g.st0];
    return [q[0] * g.W, q[1] * g.H];
  }
  const pts = (s) => { const g = geo(); return s.pts.map((q) => fromA(q, s.a, g)); };
  const scaleOf = (g) => g.st ? (g.st.a || g.st.w) : 0;
  function lw(s) { const g = geo(), k = s.a === "st" && g.st && s.sw ? scaleOf(g) / s.sw : 1; return (PEN_HL[s.c] ? (s.w === 2 ? 28 : 16) : (s.w === 2 ? 5 : 2.5)) * k; }

  /* ---------- canvas + layers ---------- */
  function size() {
    const r = window.devicePixelRatio || 1, w = main.clientWidth, h = main.clientHeight;
    let sc = r; if (w * h * sc * sc > MAXPX) sc = Math.sqrt(MAXPX / Math.max(1, w * h)) * 0.998;
    if (cv._w === w && cv._h === h && cv._s === sc) return;
    cv._w = w; cv._h = h; cv._s = sc; cv.style.width = w + "px"; cv.style.height = h + "px";
    cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
    base.width = cv.width; base.height = cv.height; base._dirty = true;
  }
  function path(x, p, w, col) {
    x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = col; x.lineWidth = w;
    x.beginPath(); x.moveTo(p[0][0], p[0][1]); if (p.length === 1) x.lineTo(p[0][0] + 0.1, p[0][1]);
    for (let j = 1; j < p.length; j++) x.lineTo(p[j][0], p[j][1]);
    x.stroke();
  }
  /** one stroke on context x: ink directly; a highlighter solid on a box-sized off-screen canvas, put on once with its alpha */
  function stroke(x, s) {
    const p = pts(s), w = lw(s), r = cv._s;
    if (!PEN_HL[s.c]) { x.save(); x.setTransform(r, 0, 0, r, 0, 0); path(x, p, PEN_C[s.c] ? w : w, PEN_C[s.c] || "#1f5fd6"); x.restore(); return; }
    const hc = PEN_HL[s.c], pad = w / 2 + 2; let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
    p.forEach((q) => { if (q[0] < l) l = q[0]; if (q[0] > rr) rr = q[0]; if (q[1] < t) t = q[1]; if (q[1] > b) b = q[1]; });
    const L = Math.max(0, Math.floor((l - pad) * r)), T = Math.max(0, Math.floor((t - pad) * r)),
          RR = Math.min(cv.width, Math.ceil((rr + pad) * r)), B = Math.min(cv.height, Math.ceil((b + pad) * r)), W = RR - L, H = B - T;
    if (W <= 0 || H <= 0) return;
    if (off.width < W || off.height < H) { off.width = Math.max(off.width, W); off.height = Math.max(off.height, H); }
    const o = off.getContext("2d"); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, W, H); o.setTransform(r, 0, 0, r, -L, -T);
    path(o, p, w, hc[0]);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = hc[1]; x.drawImage(off, 0, 0, W, H, L, T, W, H); x.restore();
  }
  const liveList = () => P.live || [];
  function rebuild() {
    const x = base.getContext("2d"), lv = liveList();
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, base.width, base.height);
    P.strokes.forEach((s) => { if (PEN_HL[s.c] && lv.indexOf(s) < 0) stroke(x, s); });
    P.strokes.forEach((s) => { if (!PEN_HL[s.c] && lv.indexOf(s) < 0) stroke(x, s); });
    base._dirty = false; R.rebuilds++;
  }
  function box(list) {
    let b = null; list.forEach((s) => pts(s).forEach((q) => { if (!b) b = { l: q[0], t: q[1], r: q[0], b: q[1] }; else { b.l = Math.min(b.l, q[0]); b.t = Math.min(b.t, q[1]); b.r = Math.max(b.r, q[0]); b.b = Math.max(b.b, q[1]); } }));
    return b && { l: b.l - 8, t: b.t - 8, r: b.r + 8, b: b.b + 8 };
  }
  function liveRect() {
    const r = cv._s; let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity;
    const add = (x, y, pad) => { if (x - pad < l) l = x - pad; if (x + pad > rr) rr = x + pad; if (y - pad < t) t = y - pad; if (y + pad > b) b = y + pad; };
    liveList().forEach((s) => { const pad = lw(s) / 2 + 2; pts(s).forEach((q) => add(q[0], q[1], pad)); });
    const bx = P.sel.length ? box(P.sel) : null; if (bx) { add(bx.l, bx.t, 3); add(bx.r, bx.b, 3); }
    if (P.lasso) P.lasso.forEach((q) => add(q[0], q[1], 3));
    if (l === Infinity) return null;
    const L = Math.max(0, Math.floor(l * r)), T = Math.max(0, Math.floor(t * r)), RR = Math.min(cv.width, Math.ceil(rr * r)), B = Math.min(cv.height, Math.ceil(b * r));
    return RR > L && B > T ? { L, T, R: RR, B } : null;
  }
  const union = (a, b) => !a ? b : !b ? a : { L: Math.min(a.L, b.L), T: Math.min(a.T, b.T), R: Math.max(a.R, b.R), B: Math.max(a.B, b.B) };
  function paint(full, rect) {
    if (!cv._w) return;
    if (full || base._dirty) { rebuild(); rect = null; }
    const g = cv.getContext("2d"), r = cv._s, lv = liveList();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (rect) { const W = rect.R - rect.L, H = rect.B - rect.T; g.save(); g.beginPath(); g.rect(rect.L, rect.T, W, H); g.clip(); g.clearRect(rect.L, rect.T, W, H); g.drawImage(base, rect.L, rect.T, W, H, rect.L, rect.T, W, H); }
    else { g.clearRect(0, 0, cv.width, cv.height); g.drawImage(base, 0, 0); }
    lv.forEach((s) => { if (PEN_HL[s.c]) stroke(g, s); });
    lv.forEach((s) => { if (!PEN_HL[s.c]) stroke(g, s); });
    g.setTransform(r, 0, 0, r, 0, 0);
    const bx = P.sel.length ? box(P.sel) : null;
    if (bx) { g.save(); g.setLineDash([6, 4]); g.strokeStyle = "#1f5fd6"; g.lineWidth = 1.5; g.strokeRect(bx.l, bx.t, bx.r - bx.l, bx.b - bx.t); g.restore(); }
    if (P.lasso && P.lasso.length > 1) { g.save(); g.setLineDash([4, 4]); g.strokeStyle = "#555"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(P.lasso[0][0], P.lasso[0][1]); P.lasso.forEach((q) => g.lineTo(q[0], q[1])); g.stroke(); g.restore(); }
    if (rect) g.restore(); else cv._live = liveRect();
    R.paints++; if (rect) R.parts++;
  }
  /* live highlighter (faster than SML for long strokes): the stroke so far is kept SOLID on its own layer; each frame adds only
     the new piece and repaints only that area as base + layer × alpha — still one even colour, same look as the finished stroke. */
  let hl;
  function hlOff(clear) { if (!hl) hl = document.createElement("canvas"); if (hl.width !== cv.width || hl.height !== cv.height) { hl.width = cv.width; hl.height = cv.height; clear = true; }
    if (clear) { const o = hl.getContext("2d"); o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, hl.width, hl.height); if (P.hl) P.hl.n = 0; } }
  function hlStep() {
    const s = P.hl.s, p = pts(s), w = lw(s), r = cv._s, from = Math.max(0, P.hl.n - 1), seg = p.slice(from); if (!seg.length) return;
    hlOff(false); const o = hl.getContext("2d"); o.setTransform(r, 0, 0, r, 0, 0); path(o, seg, w, PEN_HL[s.c][0]);
    let l = Infinity, t = Infinity, rr = -Infinity, b = -Infinity; seg.forEach((q) => { if (q[0] < l) l = q[0]; if (q[0] > rr) rr = q[0]; if (q[1] < t) t = q[1]; if (q[1] > b) b = q[1]; });
    const pad = w / 2 + 2, L = Math.max(0, Math.floor((l - pad) * r)), T = Math.max(0, Math.floor((t - pad) * r)),
          RR = Math.min(cv.width, Math.ceil((rr + pad) * r)), B = Math.min(cv.height, Math.ceil((b + pad) * r)), W = RR - L, H = B - T;
    P.hl.n = p.length; if (W <= 0 || H <= 0) return;
    const g = cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.rect(L, T, W, H); g.clip(); g.clearRect(L, T, W, H);
    g.drawImage(base, L, T, W, H, L, T, W, H); g.globalAlpha = PEN_HL[s.c][1]; g.drawImage(hl, L, T, W, H, L, T, W, H); g.restore(); R.paints++; R.parts++;
  }
  function withGeo(fn) { const own = !P.geo; if (own) P.geo = geo(); try { fn(); } finally { if (own) P.geo = null; } }
  /** full repaint now (undo, redo, clear, delete, tool, resize) */
  function draw() { if (R.raf) { cancelAnimationFrame(R.raf); R.raf = 0; R.base = false; } withGeo(() => paint(true)); sync(); }
  /** at most one repaint per animation frame (pointer moves); rebuild = the base changed too */
  function frame(rb) {
    if (rb) R.base = true;
    if (R.raf) return;
    R.raf = requestAnimationFrame(() => {
      const t0 = performance.now(); R.raf = 0; const full = R.base; R.base = false; R.frames++;
      withGeo(() => {
        if (full) { paint(true); if (P.hl) hlOff(true); }
        else if (P.hl && P.live && P.live.length === 1 && P.live[0] === P.hl.s && !base._dirty) hlStep();
        else { const now = liveRect(), rc = union(cv._live, now); cv._live = now; if (rc) paint(false, rc); }
      });
      R.ms.push(performance.now() - t0); if (R.ms.length > 400) R.ms.shift();
    });
  }
  /** a finished stroke: ink is added to the base as it is; a highlighter rebuilds the base once (it sits under the ink) */
  function commit(s) {
    if (R.raf) { cancelAnimationFrame(R.raf); R.raf = 0; }
    const rb = R.base; R.base = false; P.live = null; P.hl = null;
    if (!rb && !base._dirty && !PEN_HL[s.c] && P.strokes.indexOf(s) >= 0) {
      withGeo(() => { P.live = [s]; const rc = union(cv._live, liveRect()); P.live = null; stroke(base.getContext("2d"), s); cv._live = null; paint(false, rc); });
      sync();
    } else draw();
  }
  function snap() { P.hist.push(clone(P.strokes)); if (P.hist.length > 60) P.hist.shift(); P.redo = []; }
  function inPoly(pt, poly) { let ins = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / ((yj - yi) || 1e-9) + xi)) ins = !ins; } return ins; }

  /* ---------- drawing with the pointer ---------- */
  const fingerDraws = () => { try { return localStorage.getItem(FINGER_KEY) === "on"; } catch (e) { return false; } };
  function bind() {
    let cur = null;
    const at = (e, b) => [e.clientX - b.left, e.clientY - b.top];
    const erase = (p) => {
      const hit = P.strokes.filter((s) => pts(s).some((q) => Math.abs(q[0] - p[0]) < 12 && Math.abs(q[1] - p[1]) < 12));
      if (!hit.length) return; if (!cur.saved) { snap(); cur.saved = true; }
      P.strokes = P.strokes.filter((s) => hit.indexOf(s) < 0); P.sel = []; frame(true);
    };
    const stylus = (e) => { const t = e.touches && e.touches[0]; if (P.on && t && t.touchType === "stylus") e.preventDefault(); };
    cv.addEventListener("touchstart", stylus, { passive: false }); cv.addEventListener("touchmove", stylus, { passive: false });
    cv.addEventListener("pointerdown", (e) => {
      if (!P.on || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.pointerType === "touch" && !fingerDraws()) return;          // a finger does nothing while the pen is on (Pencil draws)
      e.preventDefault(); size();
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      P.geo = null; P.geo = geo();                                         // read once for the whole gesture
      const b = cv.getBoundingClientRect(), p = at(e, b); cur = { b };
      if (P.tool === "eraser") { cur.erase = true; erase(p); return; }
      if (P.tool === "select") {
        const bx = P.sel.length ? box(P.sel) : null;
        if (bx && p[0] >= bx.l && p[0] <= bx.r && p[1] >= bx.t && p[1] <= bx.b) { snap(); cur.move = true; cur.x = p[0]; cur.y = p[1]; P.live = P.sel.slice(); frame(true); return; }
        P.sel = []; P.lasso = [p]; cur.lasso = true; draw(); return;
      }
      snap(); P.sel = [];
      const g = P.geo, a = inBox(p, g.st) ? "st" : inBox(p, g.sd) ? "sd" : "m";
      const s = { c: P.color, w: P.w, a, sw: scaleOf(g), pts: [toA(p, a, g)] };
      if (PEN_HL[s.c]) { P.hl = { s, n: 0 }; hlOff(true); }
      cur.s = s; P.strokes = P.strokes.concat([s]); P.live = [s]; frame(false);
    });
    cv.addEventListener("pointermove", (e) => {
      if (!cur) return; e.preventDefault();
      const b = cur.b, p = at(e, b);
      if (cur.erase) { erase(p); return; }
      if (cur.move) {
        const g = P.geo, dx = p[0] - cur.x, dy = p[1] - cur.y; cur.x = p[0]; cur.y = p[1];
        P.sel.forEach((s) => { const kx = s.a === "st" ? 1 / (g.st.a || g.st.w) : s.a === "m" ? 1 / g.W : 1, ky = s.a === "st" ? 1 / (g.st.d || g.st.w) : s.a === "m" ? 1 / g.H : 1; s.pts.forEach((q) => { q[0] += dx * kx; q[1] += dy * ky; }); });
        frame(false); return;
      }
      if (cur.lasso) { P.lasso.push(p); frame(false); return; }
      const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || []; (evs.length ? evs : [e]).forEach((x) => cur.s.pts.push(toA(at(x, b), cur.s.a, P.geo)));
      frame(false);
    });
    const end = () => {
      if (!cur) return;
      if (cur.lasso && P.lasso) {
        const poly = P.lasso;
        P.sel = poly.length > 2 ? P.strokes.filter((s) => { const q = pts(s), n = q.filter((x) => inPoly(x, poly)).length; return q.length && n >= Math.max(1, q.length / 2); }) : [];
        P.lasso = null; draw();
      } else if (cur.move) { P.live = null; draw(); }
      else if (cur.erase) { if (R.raf || R.base) draw(); }
      else if (cur.s) commit(cur.s);
      cur = null; P.geo = null; P.live = null; P.hl = null;
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => cv.addEventListener(t, end));
  }

  /* ---------- the bar ---------- */
  function sync() {
    if (!bar) return;
    $$("[data-pc]", bar).forEach((b) => b.classList.toggle("on", P.tool === "pen" && b.dataset.pc === P.color));
    $$("[data-pw]", bar).forEach((b) => b.classList.toggle("on", +b.dataset.pw === P.w));
    $('[data-pt="eraser"]', bar).classList.toggle("on", P.on && P.tool === "eraser");
    $('[data-pt="select"]', bar).classList.toggle("on", P.on && P.tool === "select");
    $('[data-pt="undo"]', bar).setAttribute("aria-disabled", P.hist.length ? "false" : "true");
    $('[data-pt="redo"]', bar).setAttribute("aria-disabled", P.redo.length ? "false" : "true");
    $('[data-pt="del"]', bar).setAttribute("aria-disabled", P.sel.length ? "false" : "true");
    const f = fingerDraws(), fb = $('[data-pt="finger"]', bar); fb.classList.toggle("on", f); fb.setAttribute("aria-pressed", String(f));
    document.body.classList.toggle("ill-pen-select", P.tool === "select");
  }
  function on(v) {
    P.on = !!v; document.body.classList.toggle("ill-pen-on", P.on);
    bar.hidden = !P.bar; startBtn.classList.toggle("on", P.bar); startBtn.setAttribute("aria-pressed", String(P.bar));
    tog.classList.toggle("on", P.on); tog.setAttribute("aria-pressed", String(P.on)); tog.title = P.on ? "Pen on · tap to turn it off" : "Pen off · tap to turn it on";
    if (!P.on) { P.sel = []; P.lasso = null; }
    size(); draw();
  }
  function open(v) { P.bar = !!v; on(!!v); }
  /** remove all ink (Clear keeps an Undo; Start over / a new activity do not) */
  function clear(keepUndo) {
    if (keepUndo) { if (P.strokes.length) snap(); } else { P.hist = []; P.redo = []; }
    P.strokes = []; P.sel = []; P.lasso = null; draw();
  }
  function build() {
    const ib = (pt, label, title, extra = "") => `<button type="button" class="pb-i${extra}" data-pt="${pt}" aria-label="${label}" title="${title}">${ICON[pt]}</button>`;
    bar = document.createElement("div"); bar.className = "ill-penbar"; bar.id = "ill-penbar"; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Pen"); bar.hidden = true;
    bar.innerHTML = `<button type="button" class="pb-i pb-pen on" data-pt="pen" aria-pressed="true" aria-label="Pen" title="Pen on · tap to turn it off">${ICON.pen}</button><i class="pb-sep"></i>` +
      ib("eraser", "Eraser", "Eraser") + ib("select", "Select", "Select: draw a loop around strokes, then drag them") + ib("del", "Delete", "Delete the selected strokes") +
      ib("undo", "Undo", "Undo") + ib("redo", "Redo", "Redo") + ib("clear", "Clear drawing", "Clear drawing (Undo brings it back)") + `<i class="pb-sep"></i>` +
      ib("finger", "Finger draws", "On: a finger draws too. Off: only the Apple Pencil (or a mouse) draws", " pb-finger") + `<i class="pb-sep"></i>` +
      `<button type="button" class="pb-i pb-w on" data-pw="1" aria-label="Thin" title="Thin">${ICON["1"]}</button><button type="button" class="pb-i pb-w" data-pw="2" aria-label="Thick" title="Thick">${ICON["2"]}</button>` +
      `<span class="pb-colors" role="group" aria-label="Colours">` +
      [["black", "Black", "#1b1b1b"], ["blue", "Blue", "#1f5fd6"], ["red", "Red", "#d0263c"], ["green", "Green", "#1f8a4c"]].map(([k, n, c]) => `<button type="button" class="pb-c${k === "blue" ? " on" : ""}" data-pc="${k}" aria-label="${n}" title="${n}" style="--c:${c}"></button>`).join("") +
      `<i class="pb-gap"></i>` +
      [["yellow", "Yellow highlighter", "#f5c400"], ["pink", "Pink highlighter", "#ff6fb5"], ["lgreen", "Light green highlighter", "#7fdc7f"]].map(([k, n, c]) => `<button type="button" class="pb-c pb-hl" data-pc="${k}" aria-label="${n}" title="${n}" style="--c:${c}"></button>`).join("") + `</span>`;
    tog = $('[data-pt="pen"]', bar);
    const nav = $(".ill-navbar"), btns = $(".ill-navbtns", nav); nav.insertBefore(bar, btns);
    // top bar: "Pen" button first in the tools
    startBtn = document.createElement("button"); startBtn.type = "button"; startBtn.className = "ill-btn ill-penbtn"; startBtn.id = "ill-penbtn";
    startBtn.setAttribute("aria-pressed", "false"); startBtn.title = "Pen: write and draw on the illustration";
    startBtn.innerHTML = ICON.pen.replace('class="i-on" ', "").replace(/<svg class="i-off"[\s\S]*$/, "") + "Pen";
    const tools = $(".ill-tools"); tools.insertBefore(startBtn, tools.firstChild);
    startBtn.addEventListener("click", () => open(!P.bar));
    const auto = () => { if (!P.on) on(true); };
    $$("[data-pc]", bar).forEach((b) => b.onclick = () => { P.color = b.dataset.pc; P.tool = "pen"; P.sel = []; auto(); draw(); });
    $$("[data-pw]", bar).forEach((b) => b.onclick = () => { P.w = +b.dataset.pw; P.tool = "pen"; P.sel = []; auto(); draw(); });
    $$("[data-pt]", bar).forEach((b) => b.onclick = () => {
      const t = b.dataset.pt;
      if (t === "pen") { on(!P.on); return; }
      if (t === "eraser" || t === "select") { P.tool = P.on && P.tool === t ? "pen" : t; P.sel = []; auto(); draw(); }
      else if (t === "undo") { if (P.hist.length) { P.redo.push(clone(P.strokes)); P.strokes = P.hist.pop(); P.sel = []; draw(); } }
      else if (t === "redo") { if (P.redo.length) { P.hist.push(clone(P.strokes)); P.strokes = P.redo.pop(); P.sel = []; draw(); } }
      else if (t === "clear") { if (P.strokes.length) clear(true); }
      else if (t === "del") { if (P.sel.length) { snap(); const gone = P.sel; P.strokes = P.strokes.filter((s) => gone.indexOf(s) < 0); P.sel = []; draw(); } }
      else if (t === "finger") { try { localStorage.setItem(FINGER_KEY, fingerDraws() ? "off" : "on"); } catch (x) {} }
      sync();
    });
    document.addEventListener("keydown", (e) => {
      if (!P.on || !P.sel.length || (e.key !== "Delete" && e.key !== "Backspace")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault(); snap(); const gone = P.sel; P.strokes = P.strokes.filter((s) => gone.indexOf(s) < 0); P.sel = []; draw();
    });
    // Start over and a new activity in the top-bar menu clear the ink (Next / Back keep it)
    const rs = document.getElementById("restart"); if (rs) rs.addEventListener("click", () => clear(false));
    $$(".ill-bar select").forEach((s) => s.addEventListener("change", () => clear(false)));
  }
  function init() {
    main = $(".ill-app .ill-main"); if (!main || main.dataset.pen === "off" || cv) return;
    cv = document.createElement("canvas"); cv.className = "ill-pen-cv"; cv.setAttribute("aria-hidden", "true"); main.appendChild(cv);
    base = document.createElement("canvas"); base._dirty = true; off = document.createElement("canvas");
    build(); bind(); size(); sync();
    let raf = 0; const re = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { P.geo = null; size(); draw(); }); };
    if (window.ResizeObserver) new ResizeObserver(re).observe(main); else window.addEventListener("resize", re);
    const sd = $(".ill-side", main); if (sd) sd.addEventListener("scroll", () => { if (P.strokes.some((s) => s.a === "sd")) frame(true); }, { passive: true });
  }
  window.IllusPen = { init, open, on, clear, get state() { return P; }, stats: R, redraw: draw };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
