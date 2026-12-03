/* Math illustrations · bookshelf (ticket #11).
   Reads illustrations.json: [{title, topic, description, path, date, thumb?, shelf?}]
   One shelf per "shelf" (or "topic" when there is no "shelf"). Shelves A→Z, newest book first.
   "New" = added in the last 30 days. Empty shelves are never drawn. */
(function () {
  var NEW_DAYS = 30;
  var box = document.getElementById("case");

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function day(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || "");
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function isNew(i) {
    var d = day(i.date);
    if (!d) return false;
    var age = (Date.now() - d.getTime()) / 864e5;
    return age >= -1 && age < NEW_DAYS;
  }
  function shelfOf(i) { return String(i.shelf || i.topic || "Other").trim() || "Other"; }

  function book(i) {
    var a = el("a", "book");
    a.href = i.path;
    if (i.description) a.title = i.description;
    var cover = el("div", "cover");
    if (i.thumb) {
      var img = el("img");
      img.src = i.thumb; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.width = 600; img.height = 450;
      img.onerror = function () { cover.textContent = ""; cover.className = "cover plain"; cover.appendChild(el("span", null, i.title)); addNew(); };
      cover.appendChild(img);
    } else {
      cover.className = "cover plain";
      cover.appendChild(el("span", null, i.title));
    }
    function addNew() { if (isNew(i)) cover.appendChild(el("span", "new", "New")); }
    addNew();
    a.appendChild(cover);
    var t = el("div", "text");
    t.appendChild(el("div", "title", i.title));
    if (i.description) t.appendChild(el("div", "desc", i.description));
    a.appendChild(t);
    return a;
  }

  function render(items) {
    box.textContent = "";
    items = items.filter(function (i) { return i && i.title && i.path; });
    if (!items.length) { box.replaceWith(el("p", "note", "No illustrations on the shelves yet.")); return; }
    var groups = {};
    items.forEach(function (i) { var s = shelfOf(i); (groups[s] = groups[s] || []).push(i); });
    Object.keys(groups).sort(function (a, b) { return a.localeCompare(b); }).forEach(function (name, n) {
      var list = groups[name].sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")) || String(a.title).localeCompare(String(b.title)); });
      var sec = el("section", "shelf");
      sec.setAttribute("data-n", String(Math.min(list.length, 3)));
      var id = "shelf-" + n;
      sec.setAttribute("aria-labelledby", id);
      var wall = el("div", "wall");
      var row = el("div", "row");
      list.forEach(function (i) { row.appendChild(book(i)); });
      wall.appendChild(row);
      sec.appendChild(wall);
      var plank = el("div", "plank");
      var h = el("h2", "label", name); h.id = id;
      plank.appendChild(h);
      sec.appendChild(plank);
      box.appendChild(sec);
    });
  }

  /* Give each cubby a width (in columns) so every row of the bookcase is full:
     a shelf wants as many columns as it has books (max = columns); the last shelf in a row takes what is left. */
  var mq2 = window.matchMedia("(min-width: 640px)"), mq3 = window.matchMedia("(min-width: 1024px)");
  function layout() {
    var cols = mq3.matches ? 3 : mq2.matches ? 2 : 1;
    var shelves = box.querySelectorAll ? box.querySelectorAll(".shelf") : [];
    var used = 0, prev = null, prevSpan = 0;
    Array.prototype.forEach.call(shelves, function (s) {
      var span = Math.min(+s.getAttribute("data-n") || 1, cols);
      if (used + span > cols) { if (prev) prev.style.gridColumn = "span " + (prevSpan + cols - used); used = 0; }
      s.style.gridColumn = "span " + span;
      used += span; prev = s; prevSpan = span;
      if (used === cols) { used = 0; prev = null; }
    });
    if (prev && used) prev.style.gridColumn = "span " + (prevSpan + cols - used);
  }
  [mq2, mq3].forEach(function (m) { if (m.addEventListener) m.addEventListener("change", layout); else if (m.addListener) m.addListener(layout); });

  fetch("illustrations.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { render(Array.isArray(d) ? d : []); layout(); })
    .catch(function () {
      box.replaceWith(el("p", "note", "The shelves could not load. Check your internet connection and reload the page."));
    });
})();
