// The page: three drills (write a number in words, read words as a number, hear a number and type it), a
// reference and progress, saved in localStorage and synced across devices by ../sync.js. Logic lives in core.js.

(function () {
  "use strict";
  var C = window.NumbersCore;
  var LEVELS = C.LEVELS;
  var CONTEXT = window.NUMBER_CONTEXT;
  var STORE = "spanishNumbersDrill.v1";
  var MODES = { write: "Write it", read: "Read it", listen: "Listen" };
  var levelById = {};
  LEVELS.forEach(function (l) { levelById[l.id] = l; });
  var allIds = function () { return LEVELS.map(function (l) { return l.id; }); };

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
    var levels = (s.levels || ["n0", "n16", "n31"]).filter(function (id) { return levelById[id]; });
    return {
      view: MODES[s.view] || s.view === "reference" || s.view === "progress" ? s.view : "write",
      levels: levels.length ? levels : ["n0"],
      stats: s.stats || {},
      queue: s.queue || [],
      count: s.count || 0,
    };
  }
  function save() { localStorage.setItem(STORE, JSON.stringify(state)); if (sync) sync.changed(); }

  // Signed in on subtitledecks.com, the scores follow you across devices. Missed-number retries and the level
  // filter stay on each device.
  var sync = window.DrillSync ? window.DrillSync.attach({
    key: "spanish-numbers-progress",
    get: function () { return { stats: state.stats }; },
    set: function (merged) {
      var stats = (merged && merged.stats) || {};
      if (JSON.stringify(stats) === JSON.stringify(state.stats)) return;
      state.stats = stats;
      localStorage.setItem(STORE, JSON.stringify(state));
      if (state.view === "progress") renderProgress();
    },
  }) : null;

  /** The levels a drill can ask: "In a sentence" is for writing only. */
  function levelsFor(mode) {
    return state.levels.filter(function (id) { return mode === "write" || !levelById[id].writeOnly; });
  }

  // ------------------------------------------------------------ filter chips
  function renderChips() {
    var box = $("chips");
    box.replaceChildren();
    var all = state.levels.length === LEVELS.length;
    LEVELS.forEach(function (l) {
      var on = !all && state.levels.indexOf(l.id) >= 0;
      var b = el("button", { type: "button", class: "chip" + (on ? " on" : "") }, l.name);
      b.addEventListener("click", function () {
        if (all) state.levels = [l.id];
        else {
          var i = state.levels.indexOf(l.id);
          if (i >= 0 && state.levels.length > 1) state.levels.splice(i, 1);
          else if (i < 0) state.levels.push(l.id);
        }
        filterChanged();
      });
      box.append(b);
    });
    $("chip-all").classList.toggle("on", all);
  }
  function filterChanged() {
    save();
    renderChips();
    if (MODES[state.view]) next();
  }

  // ------------------------------------------------------------ speech
  var voice = null;
  function findVoice() {
    if (!window.speechSynthesis) return null;
    var voices = speechSynthesis.getVoices().filter(function (v) { return /^es([-_]|$)/i.test(v.lang); });
    var pref = ["es-ES", "es-MX", "es-US"];
    voices.sort(function (a, b) {
      var ia = pref.indexOf(a.lang.replace("_", "-")), ib = pref.indexOf(b.lang.replace("_", "-"));
      return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib) || (b.localService ? 1 : 0) - (a.localService ? 1 : 0);
    });
    return voices[0] || null;
  }
  function speak(text) {
    if (!window.speechSynthesis) return false;
    voice = voice || findVoice();
    if (!voice) return false;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    speechSynthesis.speak(u);
    return true;
  }
  if (window.speechSynthesis) speechSynthesis.addEventListener("voiceschanged", function () {
    voice = findVoice();
    if (state.view === "listen") $("q-novoice").hidden = !!voice;
  });

  // ------------------------------------------------------------ drill
  var current = null, answered = false;
  var mode = function () { return state.view; };

  function next() {
    var m = mode(), levels = levelsFor(m);
    answered = false;
    $("q-feedback").hidden = true;
    var input = $("q-answer");
    input.value = "";
    input.className = "";
    var empty = !levels.length;
    $("q-form").hidden = $("q-level").hidden = empty;
    if (empty) {
      current = null;
      $("q-instr").textContent = "";
      $("q-prompt").textContent = "In a sentence is only in Write it. Pick another kind of number above.";
      $("q-prompt").className = "prompt msg";
      $("q-prompt").hidden = false;
      ["q-sentence", "q-hint", "q-english", "q-play", "q-novoice", "q-retry", "accents"].forEach(function (id) { $(id).hidden = true; });
      $("q-status").textContent = "";
      return;
    }
    var retry = C.dueMiss(state.queue, m, levels, state.count);
    var q = retry && C.questionFromKey(retry.key, retry.level, m, CONTEXT);
    if (retry && !q) C.clearMiss(state.queue, retry.key, m);
    if (!q) q = C.makeQuestion(levels[Math.floor(Math.random() * levels.length)], m, Math.random, CONTEXT);
    current = q;
    $("q-retry").hidden = !retry || !q || retry.key !== q.key;
    $("q-level").textContent = levelById[q.level].name;

    var prompt = $("q-prompt"), sentence = $("q-sentence");
    prompt.hidden = sentence.hidden = $("q-english").hidden = $("q-hint").hidden = $("q-play").hidden = $("q-novoice").hidden = true;
    var isWords = m === "write";
    input.setAttribute("inputmode", isWords ? "text" : "numeric");
    input.setAttribute("lang", isWords ? "es" : "en");
    input.placeholder = isWords ? "Type it in Spanish…" : "Type the number…";
    $("accents").hidden = !isWords;

    if (m === "write" && q.sentence) {
      $("q-instr").textContent = "Fill in the number, in the form the sentence needs:";
      var parts = q.sentence.split("___");
      sentence.replaceChildren(document.createTextNode(parts[0]), el("span", { class: "blank" }, q.prompt), document.createTextNode(parts[1]));
      sentence.hidden = false;
      $("q-english").textContent = q.en;
      $("q-english").hidden = false;
    } else if (m === "write") {
      $("q-instr").textContent = q.level === "ordinals" ? "Write this ordinal in Spanish:" : "Write this number in Spanish:";
      prompt.textContent = q.prompt;
      prompt.className = "prompt";
      prompt.removeAttribute("lang");
      prompt.hidden = false;
      if (q.hint) { $("q-hint").textContent = q.hint; $("q-hint").hidden = false; }
    } else if (m === "read") {
      $("q-instr").textContent = q.level === "ordinals" ? "Which number is this ordinal?" : "Type this number in digits:";
      prompt.textContent = q.words;
      prompt.className = "prompt words";
      prompt.setAttribute("lang", "es");
      prompt.hidden = false;
    } else {
      $("q-instr").textContent = "Listen, then type the number in digits:";
      $("q-play").hidden = false;
      var ok = speak(q.words);
      $("q-novoice").hidden = ok || !!findVoice();
    }
    var waiting = state.queue.filter(function (x) { return x.mode === m; }).length;
    $("q-status").textContent = !waiting ? "" : waiting === 1
      ? "1 missed question will come back in a few turns."
      : waiting + " missed questions will come back in a few turns.";
    input.focus();
  }

  function check(ev) {
    ev.preventDefault();
    if (answered) return next();
    if (!current) return;
    var input = $("q-answer");
    if (!input.value.trim()) return;
    var m = mode(), q = current;
    var r = C.check(input.value, q, m);
    state.count += 1;
    C.record(state.stats, m, q.level, r.correct);
    var wasRetry = !$("q-retry").hidden;
    if (!r.correct) C.queueMiss(state.queue, q, m, state.count);
    else if (wasRetry) C.clearMiss(state.queue, q.key, m);
    save();
    answered = true;
    input.className = r.correct ? "right" : "wrong";

    var v = $("q-verdict");
    v.replaceChildren();
    if (r.correct) {
      v.append(el("span", { class: "good-text" }, "✓ Right."));
      if (q.answers.length > 1 && m === "write") v.append(document.createTextNode(" Also accepted: " + q.answers.filter(function (a) { return C.norm(a) !== C.norm(input.value); }).join(", ") + "."));
    } else {
      v.append(el("span", { class: "bad-text" }, r.accentOnly ? "✗ Check the accents." : "✗ Not quite."),
        document.createTextNode(" The answer is "), el("b", {}, m === "write" ? r.expected : q.prompt.replace(/\.[ºª]$/, "")), document.createTextNode("."));
    }
    var full = $("q-full");
    if (q.sentence) {
      var parts = q.sentence.split("___");
      full.replaceChildren(document.createTextNode(parts[0]), el("b", {}, q.answers[0]), document.createTextNode(parts[1]));
    } else {
      full.replaceChildren(document.createTextNode(q.prompt + " = "), el("b", {}, q.words));
    }
    $("q-note").hidden = !q.note;
    $("q-note").textContent = q.note || "";
    $("q-feedback").hidden = false;
    if (m === "listen" && !r.correct) speak(q.words);
    $("q-next").focus();
  }

  function renderAccents() {
    var box = $("accents");
    ["á", "é", "í", "ó", "ú", "ñ"].forEach(function (k) {
      var b = el("button", { type: "button", class: "key", tabindex: "-1" }, k);
      b.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
      b.addEventListener("click", function () {
        var input = $("q-answer");
        if (answered) return;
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
    window.NUMBER_REFERENCE.forEach(function (sec) {
      var t = el("table", { class: "rtable" });
      sec.rows.forEach(function (row) {
        var num = typeof row[0] === "number" ? C.formatNumber(row[0]) : row[0];
        t.append(el("tr", {}, el("td", {}, num), el("td", { lang: "es" }, row[1])));
      });
      ref.append(el("h2", {}, sec.title), el("p", {}, sec.text), t);
    });
  }

  // ------------------------------------------------------------ progress
  function renderProgress() {
    var t = $("p-table");
    var head = el("tr", {}, el("th", {}, "Numbers"));
    Object.keys(MODES).forEach(function (m) { head.append(el("th", {}, MODES[m])); });
    t.replaceChildren(head);
    LEVELS.forEach(function (l) {
      var row = el("tr", {}, el("td", {}, l.name));
      Object.keys(MODES).forEach(function (m) {
        if (l.writeOnly && m !== "write") { row.append(el("td", { class: "box muted" }, "—")); return; }
        var s = (state.stats[m] || {})[l.id];
        var acc = s && s.seen ? s.correct / s.seen : 0;
        var shade = !s || !s.seen ? 0 : Math.max(1, Math.round(acc * 4));
        row.append(el("td", { class: "box b" + shade }, s ? s.correct + " / " + s.seen : "0 / 0"));
      });
      t.append(row);
    });
  }

  // ------------------------------------------------------------ views and events
  function show(view) {
    if (window.speechSynthesis) speechSynthesis.cancel();
    state.view = view;
    save();
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.toggle("active", t.dataset.view === view); });
    var isDrill = !!MODES[view];
    $("drill").hidden = !isDrill;
    $("reference").hidden = view !== "reference";
    $("progress").hidden = view !== "progress";
    $("filter").hidden = !isDrill;
    if (isDrill) next();
    if (view === "reference") renderReference();
    if (view === "progress") renderProgress();
  }

  document.querySelectorAll(".tab").forEach(function (t) { t.addEventListener("click", function () { show(t.dataset.view); }); });
  $("chip-all").addEventListener("click", function () { state.levels = allIds(); filterChanged(); });
  $("q-form").addEventListener("submit", check);
  $("q-next").addEventListener("click", next);
  $("q-play").addEventListener("click", function () { if (current) speak(current.words); $("q-answer").focus(); });
  $("q-hear").addEventListener("click", function () { if (current) speak(current.words); });
  $("reset").addEventListener("click", function () {
    if (!confirm("Clear all progress?")) return;
    state.stats = {};
    state.queue = [];
    localStorage.setItem(STORE, JSON.stringify(state));
    if (sync) sync.reset();
    renderProgress();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && MODES[state.view] && answered && document.activeElement !== $("q-answer")) {
      ev.preventDefault();
      next();
    }
  });

  renderChips();
  renderAccents();
  show(state.view);
})();
