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
