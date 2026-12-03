// About page · draws the page from content.<lang>.json
// To change the TEXT, edit content.vi.json (and later content.en.json). This file is layout only.
(function () {
  "use strict";

  // Languages that have a finished content file. Add "en" here when content.en.json is approved:
  // the VI / EN switch then appears by itself (it stays hidden while only one language exists).
  var LANGS = ["vi"];
  var LANG_NAMES = { vi: "VI", en: "EN" };

  // One colour per timeline period: [shade, darker].
  var COLOURS = [
    ["#f5cba7", "#c9743a"], ["#f1dd8f", "#a88a12"], ["#bfd8f1", "#3f78b5"], ["#d8ccf1", "#6b54b0"],
    ["#f4bdbd", "#b94848"], ["#bfe3cb", "#2f8a52"], ["#ade0e2", "#24828a"], ["#e9d1b3", "#8f6a3c"]
  ];

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pickLang() {
    var q = new URLSearchParams(location.search).get("lang");
    if (q && LANGS.indexOf(q) >= 0) return q;
    try { var s = localStorage.getItem("about-lang"); if (s && LANGS.indexOf(s) >= 0) return s; } catch (e) {}
    return LANGS[0];
  }

  // element helper
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) rich(e, text);
    return e;
  }
  // text with **bold** → <strong> and [text](https://…) → link; everything else stays plain text
  function rich(node, text) {
    String(text).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/).forEach(function (part) {
      if (!part) return;
      var m = part.match(/^\*\*([^*]+)\*\*$/), l = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (m) { var s = document.createElement("strong"); s.textContent = m[1]; node.appendChild(s); }
      else if (l) { var a = document.createElement("a"); a.textContent = l[1]; a.href = l[2]; node.appendChild(a); }
      else node.appendChild(document.createTextNode(part));
    });
    return node;
  }
  function wrap(extra) { return el("div", "wrap" + (extra ? " " + extra : "")); }

  // ---------- timeline: one maths x-axis ----------
  function buildTimeline(P) {
    var items = P.items, n = items.length;
    var x0 = P.axis_from, x1 = P.axis_to;
    function pos(y) { return (y - x0) / (x1 - x0) * 100; }   // % along the year scale

    var tl = el("div", "tl"); tl.tabIndex = 0;
    tl.setAttribute("role", "region");
    tl.setAttribute("aria-roledescription", "timeline");
    tl.setAttribute("aria-label", P.title);

    // ◀ 1 / 8 ▶
    var nav = el("div", "tl-nav");
    var CHEV = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    var prev = el("button"); prev.type = "button"; prev.setAttribute("aria-label", "Mốc trước"); prev.innerHTML = CHEV("M15 5l-7 7 7 7");
    var count = el("span", "tl-count"); count.setAttribute("aria-hidden", "true");
    var next = el("button"); next.type = "button"; next.setAttribute("aria-label", "Mốc sau"); next.innerHTML = CHEV("M9 5l7 7-7 7");
    nav.append(prev, count, next);

    // the axis
    var chart = el("div", "chart");
    var plot = el("div", "plot"); chart.appendChild(plot);
    var domain = el("div", "domain");
    var endA = el("div", "end"), endB = el("div", "end");
    plot.appendChild(domain);   // only the current milestone's interval is coloured (no fixed bands)
    var axis = el("div", "axis-line"); axis.setAttribute("aria-hidden", "true"); plot.appendChild(axis);
    for (var y = Math.ceil(x0); y < x1; y++) {
      var major = (y % 5 === 0);
      var t = el("div", "tick" + (major ? "" : " minor")); t.style.left = pos(y) + "%"; t.setAttribute("aria-hidden", "true");
      plot.appendChild(t);
      if (major) {
        var lab = el("span", "tlabel"); lab.style.left = pos(y) + "%"; lab.setAttribute("aria-hidden", "true");
        lab.append(el("span", "short", "'" + String(y).slice(2)), el("span", "full", String(y)));
        plot.appendChild(lab);
      }
    }
    plot.append(endA, endB);

    // one panel per milestone, shown under its own spot on the axis
    var panels = el("div", "panels"); panels.setAttribute("aria-live", "polite");
    var panelEls = items.map(function (it, i) {
      var c = COLOURS[i % COLOURS.length];
      var p = el("div", "panel"); p.setAttribute("aria-hidden", "true"); p.inert = true;
      p.style.setProperty("--c", c[0]); p.style.setProperty("--dot", c[1]);
      var box = el("div", "panel-box");
      var yrs = el("span", "years fx", it.years); yrs.style.background = c[0];
      var h = el("h3", "fx", it.title);
      h.style.transitionDelay = reduce ? "0s" : ".08s";
      box.append(yrs, h);
      if (it.bullets && it.bullets.length) {
        var ul = el("ul"), k = 0;
        function delay(li) { li.style.transitionDelay = reduce ? "0s" : (0.3 + (k++) * 0.11) + "s"; }
        it.bullets.forEach(function (b) {
          var o = typeof b === "object" ? b : { text: b };
          var li = el("li", "fx" + (o.muted ? " muted" : "") + (o.sub ? " group" : ""));
          var t = el("span", "bt", o.text); li.appendChild(t); delay(li);
          if (o.sub && o.sub.length) {
            var sub = el("ul", "sub");
            o.sub.forEach(function (s) { var sl = el("li", "fx", s); delay(sl); sub.appendChild(sl); });
            li.appendChild(sub);
          }
          ul.appendChild(li);
        });
        box.appendChild(ul);
      }
      p.appendChild(box);
      panels.appendChild(p);
      return p;
    });

    tl.append(chart, panels, nav);   // ‹ 1 / 7 › at the bottom of the white band

    var cur = -1;
    function place() {
      if (cur < 0) return;
      var it = items[cur], p = panelEls[cur];
      var W = plot.clientWidth, PW = panels.clientWidth, w = p.offsetWidth;
      var centre = (pos(it.from) + pos(it.to)) / 2 / 100 * W;
      var left = Math.max(0, Math.min(centre - w / 2, PW - w));
      p.style.marginLeft = left + "px";
    }
    function go(i, fromUser) {
      i = Math.max(0, Math.min(n - 1, i));
      if (i === cur) return;
      var it = items[i], c = COLOURS[i % COLOURS.length];
      if (cur >= 0) { var old = panelEls[cur]; old.classList.remove("on", "cur"); old.setAttribute("aria-hidden", "true"); old.inert = true; }
      cur = i;
      var p = panelEls[i];
      p.classList.add("cur"); p.removeAttribute("aria-hidden"); p.inert = false;
      domain.style.left = pos(it.from) + "%";
      domain.style.width = (pos(it.to) - pos(it.from)) + "%";
      domain.style.background = c[0];
      endA.style.left = pos(it.from) + "%";
      endB.style.left = pos(it.to) + "%";
      endB.classList.toggle("open", /nay|now/i.test(it.years));
      count.textContent = (i + 1) + " / " + n;
      prev.disabled = i === 0; next.disabled = i === n - 1;
      place();
      if (reduce) p.classList.add("on");
      else { void p.offsetWidth; requestAnimationFrame(function () { p.classList.add("on"); }); }
    }
    prev.addEventListener("click", function () { go(cur - 1, true); });
    next.addEventListener("click", function () { go(cur + 1, true); });
    window.addEventListener("resize", place);

    // swipe on phone
    var sx = null, sy = null;
    tl.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    tl.addEventListener("touchend", function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.3 * Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1), true);
      sx = null;
    }, { passive: true });

    // arrow keys while the timeline is on screen
    var inView = false;
    document.addEventListener("keydown", function (e) {
      if (!inView || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target && e.target.tagName;
      if (t === "INPUT" || t === "TEXTAREA") return;
      if (e.key === "ArrowRight") { go(cur + 1, true); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { go(cur - 1, true); e.preventDefault(); }
    });

    // first milestone appears when the timeline scrolls into view
    function start() { if (cur < 0) { go(0); } tl.classList.add("ready"); }
    if (reduce || !("IntersectionObserver" in window)) { start(); inView = true; }
    else {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { inView = e.isIntersecting; if (e.isIntersecting) start(); });
      }, { threshold: 0.25 }).observe(tl);
    }
    return { node: tl, go: go };
  }

  function build(C) {
    var page = document.getElementById("page");
    page.textContent = "";
    document.title = C.meta.title;
    document.documentElement.lang = C.lang;
    var back = document.getElementById("back");
    back.textContent = C.meta.back; back.href = C.meta.back_url;

    // 1. opening
    var intro = el("section", "intro wrap");
    var h1 = el("h1", "seq", C.intro.name);
    var tag = el("p", "tagline seq", C.intro.tagline);
    var lead = el("p", "lead seq", C.intro.text);
    intro.append(h1, tag, lead);
    var seq = [[h1, 200], [tag, 1500], [lead, 3200]];
    if (C.intro.photo) {
      var ph = el("img", "photo seq"); ph.src = C.intro.photo; ph.alt = C.intro.name;
      intro.appendChild(ph); seq.push([ph, 4400]);
    }
    // arrow at the bottom of the first screen → scrolls to "Profile của tôi"
    var dw = el("div", "down-wrap seq");
    var down = el("button", "down"); down.type = "button"; down.setAttribute("aria-label", "Xem tiếp");
    down.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>';
    down.addEventListener("click", function () {
      var t = document.querySelector(".profile");
      if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
    dw.appendChild(down); intro.appendChild(dw);
    seq.push([dw, C.intro.photo ? 5200 : 4200]);
    page.appendChild(intro);
    seq.forEach(function (s) { if (reduce) s[0].classList.add("on"); else setTimeout(function () { s[0].classList.add("on"); }, s[1]); });

    // 2. timeline
    var P = C.profile;
    var prof = el("section", "profile");
    var hw = wrap(); hw.appendChild(el("h2", null, P.title)); prof.appendChild(hw);
    var band = el("div", "band");
    var bw = wrap(); band.appendChild(bw);
    prof.appendChild(band);
    page.appendChild(prof);
    bw.appendChild(buildTimeline(P).node);   // built after it is on the page so widths can be measured

    // 3. teaching style
    var T = C.teaching;
    var teach = el("section", "teach wrap");
    var tsplit = el("div", "split"); teach.appendChild(tsplit);
    var tside = el("div", "side");
    tside.append(el("h2", null, T.title), el("p", "teach-intro", T.intro));
    var qs = el("div", "qs");
    T.questions.forEach(function (q) {
      var d = el("details"); d.setAttribute("name", "hoi");
      var s = el("summary"); s.appendChild(el("span", null, q.q)); var pm = el("span", "pm"); pm.setAttribute("aria-hidden", "true"); s.appendChild(pm);
      var a = el("div", "answer");
      q.a.forEach(function (p) { a.appendChild(el("p", null, p)); });
      d.append(s, a); qs.appendChild(d);
      // one open at a time (also for browsers without <details name>)
      d.addEventListener("toggle", function () {
        if (d.open) qs.querySelectorAll("details[open]").forEach(function (o) { if (o !== d) o.open = false; });
      });
    });
    tsplit.append(tside, qs);
    page.appendChild(teach);

    // 4. story
    var S = C.story;
    var story = el("section", "story wrap");
    story.append(el("h2", "story-title", S.title), el("p", "story-short", S.short));
    var long = el("div", "story-long"); long.id = "story-more"; long.hidden = true;
    S.paragraphs.forEach(function (p) { long.appendChild(el("p", null, p)); });
    var btn = el("button", "more", S.more); btn.type = "button";
    btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "story-more");
    btn.addEventListener("click", function () {
      long.hidden = false; long.classList.add("on"); btn.setAttribute("aria-expanded", "true"); btn.hidden = true;
      var first = long.querySelector("p"); if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); }
    });
    story.append(btn, long);
    page.appendChild(story);

    // 5. now  +  6. contact (side by side on a computer)
    var pair = wrap("pair");
    var N = C.now;
    var now = el("section", "now");
    now.appendChild(el("h2", null, N.title));
    var dl = el("dl", "facts");
    N.lines.forEach(function (l) {
      var row = el("div"); row.append(el("dt", null, l.label), el("dd", null, l.text)); dl.appendChild(row);
    });
    if (N.hsk5_link) {
      var r = el("div"); var dd = el("dd"); var a = el("a", null, N.hsk5_link_text || "HSK5"); a.href = N.hsk5_link;
      dd.appendChild(a); r.appendChild(dd); dl.appendChild(r);
    }
    now.appendChild(dl);

    var K = C.contact;
    var con = el("section", "contact");
    con.appendChild(el("h2", null, K.title));
    var cl = el("dl", "facts");
    if (K.zalo_qr) {
      var z = el("div"); var zd = el("dd"); var img = el("img", "qr"); img.src = K.zalo_qr; img.alt = "Zalo QR";
      zd.appendChild(img); z.append(el("dt", null, "Zalo"), zd); cl.appendChild(z);
    }
    K.items.forEach(function (it) {
      var row = el("div"); var d2 = el("dd");
      if (it.url) { var a2 = el("a", null, it.text); a2.href = it.url; a2.rel = "noopener"; d2.appendChild(a2); }
      else rich(d2, it.text);
      if (it.label) row.appendChild(el("dt", null, it.label));
      row.appendChild(d2); cl.appendChild(row);
    });
    con.appendChild(cl);
    pair.append(now, con);
    page.appendChild(pair);

    var foot = el("footer"); var fw = wrap(); var b2 = el("a", "back", C.meta.back); b2.href = C.meta.back_url;
    fw.appendChild(b2); foot.appendChild(fw); page.appendChild(foot);

  }

  function langSwitch(cur) {
    var box = document.getElementById("lang");
    if (LANGS.length < 2) { box.hidden = true; return; }
    box.hidden = false; box.textContent = "";
    LANGS.forEach(function (l) {
      var b = el("button", null, LANG_NAMES[l] || l.toUpperCase()); b.type = "button";
      b.setAttribute("aria-pressed", l === cur ? "true" : "false");
      b.addEventListener("click", function () {
        try { localStorage.setItem("about-lang", l); } catch (e) {}
        var u = new URL(location.href); u.searchParams.set("lang", l); history.replaceState(null, "", u);
        load(l);
      });
      box.appendChild(b);
    });
  }

  function load(lang) {
    fetch("content." + lang + ".json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (C) { build(C); langSwitch(lang); })
      .catch(function () {
        var p = document.getElementById("page"); p.textContent = "";
        var w = el("p", "wrap error", "Không tải được nội dung trang. Hãy tải lại trang."); p.appendChild(w);
      });
  }

  load(pickLang());
})();
