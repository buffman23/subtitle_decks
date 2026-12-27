// The page: a fill-in-the-blank drill over window.ITEMS, a reference of every pronoun set, and progress, saved in
// localStorage. Logic lives in core.js.

(function () {
  "use strict";
  var C = window.PronounCore;
  var CATS = window.CATEGORIES;
  var ITEMS = window.ITEMS;
  var STORE = "spanishPronounDrill.v1";
  var catById = {};
  CATS.forEach(function (c) { catById[c.id] = c; });

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) node.append(arguments[i]);
    return node;
  }

  // ------------------------------------------------------------ state
  var state = load();
  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (e) { s = {}; }
    var cats = (s.cats || CATS.map(function (c) { return c.id; })).filter(function (id) { return catById[id]; });
    return { view: s.view || "drill", cats: cats.length ? cats : CATS.map(function (c) { return c.id; }), vos: !!s.vos, progress: s.progress || {} };
  }
  function save() { localStorage.setItem(STORE, JSON.stringify(state)); if (sync) sync.changed(); }

  // On subtitledecks.com and signed in, progress follows you across devices (../sync.js). The filter and the
  // vosotros setting stay per device. Opened as a local file, there's no sync and everything stays here.
  var sync = window.DrillSync ? window.DrillSync.attach({
    key: "spanish-pronouns-progress",
    get: function () { return { progress: state.progress }; },
    set: function (merged) {
      var progress = (merged && merged.progress) || {};
      if (JSON.stringify(progress) === JSON.stringify(state.progress)) return;
      state.progress = progress;
      localStorage.setItem(STORE, JSON.stringify(state));
      if (state.view === "progress") renderProgress();
    },
  }) : null;
  function pool() { return C.pool(ITEMS, state.cats, state.vos); }

  // ------------------------------------------------------------ filter chips
  function renderChips() {
    var box = $("chips");
    box.replaceChildren();
    CATS.forEach(function (c) {
      var b = el("button", { type: "button", class: "chip" + (state.cats.length < CATS.length && state.cats.indexOf(c.id) >= 0 ? " on" : ""), title: c.name }, c.name);
      b.addEventListener("click", function (ev) {
        if (ev.shiftKey || ev.ctrlKey || ev.metaKey) { // add or remove one
          var i = state.cats.indexOf(c.id);
          if (i >= 0 && state.cats.length > 1) state.cats.splice(i, 1);
          else if (i < 0) state.cats.push(c.id);
        } else if (state.cats.length === 1 && state.cats[0] === c.id) {
          state.cats = CATS.map(function (x) { return x.id; }); // clicking the only one again = all
        } else {
          state.cats = [c.id];
        }
        filterChanged();
      });
      box.append(b);
    });
    $("chip-all").classList.toggle("on", state.cats.length === CATS.length);
    $("vos").checked = state.vos;
  }
  function filterChanged() {
    save();
    renderChips();
    if (state.view === "drill") next();
    else if (state.view === "progress") renderProgress();
  }

  // ------------------------------------------------------------ drill
  var current = null, last = null, answered = false;

  function renderSentence(item, answer, ok) {
    var parts = item.text.split("___");
    var p = $("d-sentence");
    p.replaceChildren(document.createTextNode(parts[0]));
    if (answer == null) p.append(el("span", { class: "blank" }, "\u00a0"));
    else p.append(el("b", { class: ok ? "good-text" : "bad-text" }, answer));
    p.append(document.createTextNode(parts[1]));
  }

  function next() {
    var list = pool();
    var pick = C.pickNext(list, state.progress, Date.now(), Math.random, last);
    answered = false;
    $("d-feedback").hidden = true;
    var input = $("d-answer");
    input.value = "";
    input.className = "";
    input.disabled = false;
    $("d-check").disabled = false;
    if (!pick) {
      current = null;
      $("d-sentence").textContent = "No sentences in this selection.";
      $("d-hint").textContent = $("d-english").textContent = $("d-cat").textContent = "";
      return;
    }
    current = pick.item;
    var cat = catById[current.cat];
    $("d-cat").textContent = cat.name;
    $("d-practice").hidden = !pick.practice;
    renderSentence(current);
    $("d-hint").replaceChildren(document.createTextNode("Blank = "), el("b", {}, current.hint));
    $("d-english").textContent = current.en;
    $("d-status").textContent = pick.practice
      ? "Nothing is due right now, so this is extra practice on your weakest sentences."
      : pick.due + " of " + list.length + " sentences " + (pick.due === 1 ? "is" : "are") + " due.";
    input.focus();
  }

  function check(ev) {
    ev.preventDefault();
    if (answered) return next();
    if (!current) return;
    var input = $("d-answer");
    if (!input.value.trim()) return;
    var r = C.check(input.value, current);
    C.record(state.progress, current.id, r.correct, Date.now());
    save();
    answered = true;
    last = current.id;
    input.className = r.correct ? "right" : "wrong";
    renderSentence(current, input.value.trim(), r.correct);
    var v = $("d-verdict");
    v.replaceChildren();
    if (r.correct) {
      v.append(el("span", { class: "good-text" }, "✓ Right."));
      if (current.answers.length > 1) v.append(document.createTextNode(" Also accepted: " + current.answers.filter(function (a) { return C.norm(a) !== C.norm(input.value); }).join(", ") + "."));
    } else {
      v.append(el("span", { class: "bad-text" }, r.accentOnly ? "✗ Check the accents." : "✗ Not quite."),
        document.createTextNode(" The answer is "), el("b", {}, r.expected),
        document.createTextNode(current.answers.length > 1 ? " (or " + current.answers.slice(1).join(", ") + ")." : "."));
    }
    var full = $("d-full"), parts = current.text.split("___");
    full.replaceChildren(document.createTextNode(parts[0]), el("b", {}, current.answers[0]), document.createTextNode(parts[1]));
    full.hidden = r.correct;
    $("d-note").hidden = !current.note;
    $("d-note").textContent = current.note || "";
    $("d-rule").textContent = catById[current.cat].rule;
    $("d-rule-box").open = !r.correct;
    $("d-feedback").hidden = false;
    $("d-next").focus();
  }

  function renderAccents() {
    var box = $("accents");
    ["á", "é", "í", "ó", "ú", "ñ", "ü"].forEach(function (k) {
      var b = el("button", { type: "button", class: "key", tabindex: "-1" }, k);
      b.addEventListener("mousedown", function (ev) { ev.preventDefault(); }); // keep focus in the input
      b.addEventListener("click", function () {
        var input = $("d-answer");
        if (input.disabled || answered) return;
        var s = input.selectionStart, e = input.selectionEnd;
        input.value = input.value.slice(0, s) + k + input.value.slice(e);
        input.setSelectionRange(s + 1, s + 1);
        input.focus();
      });
      box.append(b);
    });
  }

  // ------------------------------------------------------------ reference
  function renderReference() {
    var ref = $("reference");
    if (ref.childElementCount) return;
    CATS.forEach(function (c) {
      var t = el("table", { class: "rtable" });
      c.table.forEach(function (row) { t.append(el("tr", {}, el("td", {}, row[0]), el("td", { lang: "es" }, row[1]))); });
      ref.append(el("h2", {}, c.name), el("p", {}, c.rule), t);
    });
  }

  // ------------------------------------------------------------ progress
  function renderProgress() {
    var list = C.pool(ITEMS, CATS.map(function (c) { return c.id; }), state.vos);
    var sum = C.summary(list, state.progress);
    var t = $("p-cats");
    t.replaceChildren(el("tr", {}, el("th", {}, "Category"), el("th", {}, "Sentences"), el("th", {}, "Right / seen"), el("th", {}, "Avg box")));
    CATS.forEach(function (c) {
      var s = sum[c.id];
      if (!s) return;
      t.append(el("tr", {}, el("td", {}, c.name), el("td", { class: "box" }, String(s.items)),
        el("td", { class: "box" }, s.correct + " / " + s.seen),
        el("td", { class: "box b" + Math.round(s.avgBox) }, s.avgBox.toFixed(1))));
    });
    var weak = list.map(function (it) { return { it: it, p: C.progressOf(state.progress, it.id) }; })
      .filter(function (x) { return x.p.seen > x.p.correct; })
      .sort(function (a, b) { return a.p.correct / a.p.seen - b.p.correct / b.p.seen || a.p.box - b.p.box; });
    var w = $("p-weak");
    w.replaceChildren(el("tr", {}, el("th", {}, "Sentence"), el("th", {}, "Answer"), el("th", {}, "Right / seen")));
    if (!weak.length) w.append(el("tr", {}, el("td", { colspan: "3", class: "muted" }, "Nothing missed yet.")));
    weak.slice(0, 30).forEach(function (x) {
      w.append(el("tr", {}, el("td", { lang: "es" }, x.it.text), el("td", { lang: "es" }, x.it.answers[0]),
        el("td", { class: "box b" + x.p.box }, x.p.correct + " / " + x.p.seen)));
    });
  }

  // ------------------------------------------------------------ views and events
  function show(view) {
    state.view = view;
    save();
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.toggle("active", t.dataset.view === view); });
    document.querySelectorAll(".view").forEach(function (v) { v.hidden = v.id !== view; });
    $("filter").hidden = view === "reference";
    if (view === "drill") { if (!current) next(); else $(answered ? "d-next" : "d-answer").focus(); }
    if (view === "reference") renderReference();
    if (view === "progress") renderProgress();
  }

  document.querySelectorAll(".tab").forEach(function (t) { t.addEventListener("click", function () { show(t.dataset.view); }); });
  $("chip-all").addEventListener("click", function () { state.cats = CATS.map(function (c) { return c.id; }); filterChanged(); });
  $("vos").addEventListener("change", function () { state.vos = $("vos").checked; filterChanged(); });
  $("d-form").addEventListener("submit", check);
  $("d-next").addEventListener("click", next);
  $("reset").addEventListener("click", function () {
    if (!confirm("Clear all progress?")) return;
    state.progress = {};
    localStorage.setItem(STORE, JSON.stringify(state));
    if (sync) sync.reset();
    renderProgress();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && state.view === "drill" && answered && document.activeElement !== $("d-answer")) {
      ev.preventDefault();
      next();
    }
  });

  renderChips();
  renderAccents();
  show(state.view);
})();
