// About page · draws the page from content.<lang>.json
// To change the TEXT, edit content.vi.json (and later content.en.json). This file is layout only.
(function () {
  "use strict";

  // Languages that have a finished content file. Add "en" here when content.en.json is approved:
  // the VI / EN switch then appears by itself (it stays hidden while only one language exists).
  var LANGS = ["vi"];
  var LANG_NAMES = { vi: "VI", en: "EN" };

  // One colour per timeline period: [shade, darker dash].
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
  // text with **bold** → <strong>; everything else stays plain text
  function rich(node, text) {
    String(text).split(/(\*\*[^*]+\*\*)/).forEach(function (part) {
      if (!part) return;
      var m = part.match(/^\*\*([^*]+)\*\*$/);
      if (m) { var s = document.createElement("strong"); s.textContent = m[1]; node.appendChild(s); }
      else node.appendChild(document.createTextNode(part));
    });
    return node;
  }
  function wrap() { return el("div", "wrap"); }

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
    page.appendChild(intro);
    seq.forEach(function (s) { if (reduce) s[0].classList.add("on"); else setTimeout(function () { s[0].classList.add("on"); }, s[1]); });

    // 2. timeline
    var P = C.profile;
    var prof = el("section", "profile");
    var hw = wrap(); hw.appendChild(el("h2", null, P.title)); prof.appendChild(hw);
    var band = el("div", "band");
    var axis = el("div", "axis"); axis.setAttribute("aria-hidden", "true");
    var aw = wrap(); axis.appendChild(aw);
    var lanes = el("div", "lanes"); aw.appendChild(lanes);
    var span = P.axis_to - P.axis_from;
    var segs = [];
    P.items.forEach(function (it, i) {
      var lane = el("div", "lane");
      var seg = el("div", "seg");
      seg.style.left = ((it.from - P.axis_from) / span * 100) + "%";
      seg.style.width = Math.max(1.2, (it.to - it.from) / span * 100) + "%";
      seg.style.background = COLOURS[i % COLOURS.length][0];
      lane.appendChild(seg); lanes.appendChild(lane); segs.push(seg);
    });
    var ticks = el("div", "ticks");
    for (var y = P.axis_from; y < P.axis_to; y += 5) {
      var t = el("span", null, String(y)); t.style.left = ((y - P.axis_from) / span * 100) + "%"; ticks.appendChild(t);
    }
    aw.appendChild(ticks);
    band.appendChild(axis);

    var iw = wrap(); var list = el("ol", "items"); iw.appendChild(list); band.appendChild(iw);
    var itemEls = [];
    P.items.forEach(function (it, i) {
      var c = COLOURS[i % COLOURS.length];
      var li = el("li", "item"); li.style.setProperty("--dot", c[1]);
      var yrs = el("span", "years", it.years); yrs.style.background = c[0];
      li.append(yrs, el("h3", null, it.title));
      if (it.bullets && it.bullets.length) {
        var ul = el("ul");
        it.bullets.forEach(function (b, k) {
          var muted = typeof b === "object";
          var bl = el("li", "bul" + (muted ? " muted" : ""), muted ? b.text : b);
          bl.style.transitionDelay = reduce ? "0s" : (0.25 + k * 0.12) + "s";
          ul.appendChild(bl);
        });
        li.appendChild(ul);
      }
      list.appendChild(li); itemEls.push(li);
    });
    prof.appendChild(band);
    page.appendChild(prof);

    function reveal(i) {
      // a period never shows before the ones above it
      for (var k = 0; k <= i; k++) { itemEls[k].classList.add("on"); segs[k].classList.add("on"); }
    }
    if (reduce || !("IntersectionObserver" in window)) {
      itemEls.forEach(function (_, i) { reveal(i); });
    } else {
      // reveal each period when it scrolls in; outline the one being read
      var show = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { reveal(itemEls.indexOf(e.target)); show.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -18% 0px" });
      var focus = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var i = itemEls.indexOf(e.target);
          segs.forEach(function (s, k) { s.classList.toggle("active", k === i); });
        });
      }, { rootMargin: "-35% 0px -55% 0px" });
      itemEls.forEach(function (x) { show.observe(x); focus.observe(x); });
    }

    // 3. teaching style
    var T = C.teaching;
    var teach = el("section", "teach wrap");
    teach.append(el("h2", null, T.title), el("p", "teach-intro", T.intro));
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
    teach.appendChild(qs);
    page.appendChild(teach);

    // 4. story
    var S = C.story;
    var story = el("section", "story wrap");
    story.append(el("h2", null, S.title), el("p", "story-short", S.short));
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

    // 5. now
    var N = C.now;
    var now = el("section", "now wrap");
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
    page.appendChild(now);

    // 6. contact
    var K = C.contact;
    var con = el("section", "contact wrap");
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
      row.append(el("dt", null, it.label), d2); cl.appendChild(row);
    });
    con.appendChild(cl);
    page.appendChild(con);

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
