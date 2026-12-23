// The page: four drills over window.PATTERNS, window.ROOTS and window.TERMS, progress in localStorage. Logic lives in core.js.

(function () {
  "use strict";
  var C = window.PatternCore;
  var ALL = window.PATTERNS;
  var STORE = "patternDrill.v1";

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") node.className = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k]; // only our own pattern data, which may contain <b>
      else node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) node.append(arguments[i]);
    return node;
  }
  var ARABIC_RUN = /[\u0600-\u06FF]+(?:[\s\u2011-]*[\u0600-\u06FF]+)*/g;
  function mask(html) {
    return html.replace(ARABIC_RUN, '<span class="masked" title="shown after you answer">…</span>');
  }
  function escapeHtml(text) {
    return text.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  var kindLabel = function (e) { return e.kind === "verb" ? "Verb" : "Noun / adjective"; };

  // ------------------------------------------------------------ state
  // New patterns, roots and terms unlock gradually: a few to start, more once every one being learned has been
  // answered right. Each kind of item is a "track".
  var ORDERED = C.inOrder(ALL, window.PATTERN_ORDER || []);
  var ROOTS = window.ROOTS;
  var TERMS = window.TERMS;
  var TRACKS = {
    patterns: { all: ORDERED, start: 4, step: 2, one: "pattern", many: "patterns" },
    roots: { all: ROOTS, start: 3, step: 1, one: "root", many: "root families" },
    terms: { all: TERMS, start: 4, step: 2, one: "term", many: "grammar terms" },
  };
  var MODE_TRACK = { type: "patterns", choose: "patterns", match: "roots", terms: "terms" };
  function trackOf(view) { return MODE_TRACK[view] || "patterns"; }

  var state = load();
  function load() {
    var s;
    try { s = JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (e) { s = {}; }
    return normalize(s);
  }
  function normalize(s) {
    var st = { kind: s.kind || "all", view: s.view || "type", progress: s.progress || {}, unlocked: s.unlocked || {}, introduced: s.introduced || [] };
    if (!s.unlocked) {
      // First run, or progress saved before unlocking existed: keep whatever has already been practised.
      ["patterns", "roots"].forEach(function (t) {
        st.unlocked[t] = TRACKS[t].all.map(function (e) { return e.id; }).filter(function (id) {
          return ["type", "choose", "match"].some(function (m) { return C.progressOf(st.progress, m, id).seen > 0; });
        });
        st.introduced = st.introduced.concat(st.unlocked[t]);
      });
    }
    startTracks(st);
    return st;
  }
  function startTracks(st) {
    Object.keys(TRACKS).forEach(function (t) {
      st.unlocked[t] = st.unlocked[t] || [];
      C.ensureStarted(TRACKS[t].all, st.unlocked[t], TRACKS[t].start);
    });
  }
  function save() {
    localStorage.setItem(STORE, JSON.stringify(state));
    if (sync) sync.changed();
  }
  // Signed in to Subtitle Decks: progress follows you across devices (sync.js). Signed out, it stays here.
  var sync = window.DrillSync ? window.DrillSync.attach({
    key: "patterns",
    get: function () { return state; },
    set: function (merged) {
      if (JSON.stringify(merged) === JSON.stringify(state)) return;
      state = normalize(merged);
      localStorage.setItem(STORE, JSON.stringify(state));
      // An introduction drawn before the synced progress arrived, for something already met on another device.
      if (introFor && state.introduced.indexOf(introFor.id) >= 0) { introFor = null; $("intro").hidden = true; }
      if (!introFor) setKind(state.kind); // redraw with the merged progress (not mid-introduction)
    },
  }) : null;
  function ofKind(list) {
    return state.kind === "all" ? list : list.filter(function (e) { return e.kind === state.kind; });
  }
  /** The patterns being learned, in the current filter. */
  function entries() {
    var list = ofKind(C.learning(ORDERED, state.unlocked.patterns));
    if (!list.length) { // e.g. the Verbs filter before any verb is unlocked
      C.unlockNext(ofKind(ORDERED), state.unlocked.patterns, TRACKS.patterns.step);
      save();
      list = ofKind(C.learning(ORDERED, state.unlocked.patterns));
    }
    return list;
  }
  function learningRoots() { return C.learning(ROOTS, state.unlocked.roots); }
  function learningTerms() { return C.learning(TERMS, state.unlocked.terms); }
  /** What a drill asks about: the items being learned. */
  function learningFor(view) {
    return view === "match" ? learningRoots() : view === "terms" ? learningTerms() : entries();
  }

  var notice = ""; // shown once in the learning bar, e.g. after an unlock

  /** Unlock the next few of a drill's track (patterns follow the Verbs / Nouns filter). Returns how many. */
  function unlockFor(view) {
    var t = trackOf(view), tr = TRACKS[t];
    var added = C.unlockNext(t === "patterns" ? ofKind(ORDERED) : tr.all, state.unlocked[t], tr.step);
    if (added.length) notice = "🔓 " + added.length + " new " + (added.length === 1 ? tr.one : tr.many) + " unlocked. ";
    return added.length;
  }
  /** After an answer: unlock more if every item being learned has been answered right in this drill. */
  function maybeUnlock(mode) {
    if (C.readyForMore(learningFor(mode), state.progress, mode)) unlockFor(mode);
  }

  function updateLearning() {
    var bar = $("learning");
    bar.hidden = state.view === "progress";
    if (bar.hidden) return;
    var t = trackOf(state.view), tr = TRACKS[t];
    var have = C.learning(tr.all, state.unlocked[t]).length;
    var total = tr.all.length;
    var text = $("learning-text");
    text.replaceChildren();
    if (notice) text.append(el("strong", { class: "unlocked" }, notice));
    notice = "";
    var more = have < total;
    text.append(document.createTextNode("Learning " + have + " of " + total + " " + tr.many + "." +
      (more ? " Get each one right to unlock " + (tr.step === 1 ? "the next" : "more") + "." : " All unlocked.")));
    $("unlock-more").hidden = !more;
    $("unlock-more").textContent = "Unlock " + tr.step + " more now";
  }

  // ------------------------------------------------------------ intro card for a new pattern, root or term
  /** The first item of `list` not yet introduced, or null. */
  function unintroduced(list) {
    if (justIntroduced) return null;
    for (var i = 0; i < list.length; i++) if (state.introduced.indexOf(list[i].id) < 0) return list[i];
    return null;
  }
  var introFor = null;
  var justIntroduced = null; // the next question is about the item just introduced
  /** pickNext, except that right after an intro the question is about what was just introduced. */
  function pickFor(list, mode) {
    var pick = C.pickNext(list, state.progress, mode, Date.now(), Math.random, last[mode]);
    var id = justIntroduced;
    justIntroduced = null;
    var item = id && list.filter(function (e) { return e.id === id; })[0];
    if (item) pick.entry = item;
    return pick;
  }
  function showIntro(item) {
    var t = trackOf(state.view);
    introFor = item;
    $(state.view).hidden = true;
    $("intro").hidden = false;
    var big = $("i-big");
    big.className = "pattern";
    big.setAttribute("dir", "rtl");
    var words = $("i-words");
    words.hidden = t !== "roots";
    $("i-examples").textContent = "";
    if (t === "roots") {
      $("i-kind").textContent = "Root family";
      big.textContent = item.root.split(" ").join(" - ");
      $("i-label").textContent = "Words from this root";
      $("i-text").textContent = item.note || "";
      words.replaceChildren();
      item.words.forEach(function (w) {
        words.append(el("tr", {}, el("td", { class: "ar", lang: "ar", dir: "rtl" }, w.ar), el("td", {}, w.en), el("td", { class: "pat", lang: "ar", dir: "rtl" }, w.pattern)));
      });
    } else if (t === "terms") {
      $("i-kind").textContent = "Grammar term";
      big.replaceChildren(document.createTextNode(item.ar), el("span", { class: "tname", dir: "ltr" }, item.name));
      $("i-label").textContent = item.en;
      $("i-text").textContent = item.explain;
    } else {
      $("i-kind").textContent = kindLabel(item);
      big.textContent = item.patterns.join("  ·  ");
      $("i-label").textContent = item.label;
      $("i-text").innerHTML = item.definition;
      $("i-examples").textContent = item.examples;
    }
    updateLearning();
    $("i-start").focus();
  }
  function endIntro() {
    if (!introFor) return;
    state.introduced.push(introFor.id);
    justIntroduced = introFor.id;
    introFor = null;
    save();
    $("intro").hidden = true;
    $(state.view).hidden = false;
    nextFor(state.view);
  }
  var last = { type: null, choose: null, match: null, terms: null };
  var current = { type: null, choose: null, match: null, terms: null };
  var answered = { type: false, choose: false, match: false, terms: false };

  function status(id, pick) {
    $(id).textContent = pick.practice
      ? "Nothing is due right now, so this is extra practice on your weakest patterns."
      : pick.due + " of the patterns you're learning " + (pick.due === 1 ? "is" : "are") + " due.";
  }

  // ------------------------------------------------------------ drill 1: definition → type the pattern
  function nextType() {
    var fresh = unintroduced(entries());
    if (fresh) return showIntro(fresh);
    updateLearning();
    var pick = pickFor(entries(), "type");
    var e = pick.entry;
    current.type = e;
    answered.type = false;
    $("t-kind").textContent = kindLabel(e);
    $("t-practice").hidden = !pick.practice;
    // Arabic words in a label or definition (فَعْلَل, بُيُوت, تالِت …) would give the pattern away: hide them until
    // it's answered.
    $("t-label").innerHTML = mask(escapeHtml(e.label));
    $("t-definition").innerHTML = mask(e.definition);
    var n = C.requiredForms(e).length;
    var extras = [(e.feminine || []).length ? "feminine ـة" : "", (e.egyptian || []).length ? "Egyptian" : ""].filter(Boolean).join(" and ");
    var optional = extras ? " " + extras.charAt(0).toUpperCase() + extras.slice(1) + " forms are optional." : "";
    $("t-count").textContent = (n === 1 ? "Write its 1 form." : "Write all " + n + " forms, separated by spaces or commas (any order).") + optional;
    $("t-feedback").hidden = true;
    $("t-answer").value = "";
    $("t-answer").disabled = false;
    $("t-check").disabled = false;
    status("t-status", pick);
    $("t-answer").focus();
  }

  function checkType(event) {
    event.preventDefault();
    var e = current.type;
    var answer = $("t-answer").value.trim();
    if (!e || answered.type || !answer) return;
    answered.type = true;
    last.type = e.id;
    var r = C.checkTyped(answer, e, ALL);
    C.record(state.progress, "type", e.id, r.correct, Date.now());
    maybeUnlock("type");
    save();
    updateLearning();

    $("t-answer").disabled = true;
    $("t-check").disabled = true;
    $("t-definition").innerHTML = e.definition;
    $("t-label").textContent = e.label;
    var verdict = $("t-verdict");
    verdict.replaceChildren(
      el("span", { class: r.correct ? "good-text" : "bad-text" }, C.verdictText(r) + " "),
      el("span", {}, r.expected.length > 1 ? "The forms: " : "It's "),
      el("span", { class: "ar", lang: "ar", dir: "rtl" }, r.expected.join("  ·  ")),
    );
    if (r.optional.length)
      verdict.append(el("br"), el("span", { class: "muted" }, "Feminine (optional, not counted): "), el("span", { class: "ar", lang: "ar", dir: "rtl" }, r.optional.join("  ·  ")));
    if (r.egyptian.length)
      verdict.append(el("br"), el("span", { class: "muted" }, "Egyptian (optional, not counted): "), el("span", { class: "ar", lang: "ar", dir: "rtl" }, r.egyptian.join("  ·  ")));
    if (!r.correct) {
      // Each typed form, green if it's one of them, red if not; then what was left out.
      var mine = el("span", { class: "ar", lang: "ar", dir: "rtl" });
      r.typed.forEach(function (m, i) {
        if (i) mine.append("  ·  ");
        mine.append(el("span", { class: m.ok ? "good-text" : "bad-text strike" }, m.text));
      });
      verdict.append(el("br"), el("span", { class: "muted" }, "You wrote "), mine);
      if (r.missing.length) verdict.append(el("br"), el("span", { class: "muted" }, "Missing: "), el("span", { class: "ar", lang: "ar", dir: "rtl" }, r.missing.join("  ·  ")));
    }
    var others = r.accepted.filter(function (p) { return r.expected.indexOf(p) < 0 && r.optional.indexOf(p) < 0 && r.egyptian.indexOf(p) < 0; });
    if (others.length) verdict.append(el("br"), el("span", { class: "muted" }, "Also accepted for this meaning: "), el("span", { class: "ar", lang: "ar", dir: "rtl" }, others.join("  ·  ")));
    $("t-examples").textContent = e.examples;
    $("t-feedback").hidden = false;
    document.querySelector("#t-feedback .next").focus();
  }

  // ------------------------------------------------------------ drill 2: pattern → pick the definition
  function nextChoose() {
    var fresh = unintroduced(entries());
    if (fresh) return showIntro(fresh);
    updateLearning();
    var pick = pickFor(entries(), "choose");
    var e = pick.entry;
    var shown = e.patterns[Math.floor(Math.random() * e.patterns.length)];
    current.choose = e;
    answered.choose = false;
    $("c-kind").textContent = kindLabel(e);
    $("c-practice").hidden = !pick.practice;
    $("c-pattern").textContent = shown;
    var list = $("c-options");
    list.replaceChildren();
    C.choices(e, shown, ALL, Math.random).forEach(function (o, i) {
      var text = el("span", {}, el("span", { class: "lbl", html: mask(escapeHtml(o.label)) }), el("span", { html: mask(o.definition) }));
      var btn = el("button", { type: "button", class: "option" }, el("span", { class: "num" }, String(i + 1)), text);
      btn.dataset.id = o.id;
      btn.reveal = function () {
        text.replaceChildren(el("span", { class: "lbl" }, o.label), el("span", { html: o.definition }));
      };
      btn.addEventListener("click", function () { choose(btn); });
      list.append(el("li", {}, btn));
    });
    $("c-feedback").hidden = true;
    status("c-status", pick);
  }

  function choose(btn) {
    var e = current.choose;
    if (!e || answered.choose) return;
    answered.choose = true;
    last.choose = e.id;
    var correct = btn.dataset.id === e.id;
    C.record(state.progress, "choose", e.id, correct, Date.now());
    maybeUnlock("choose");
    save();
    updateLearning();
    document.querySelectorAll("#c-options .option").forEach(function (b) {
      b.disabled = true;
      b.reveal();
      if (b.dataset.id === e.id) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    $("c-verdict").replaceChildren(
      el("span", { class: correct ? "good-text" : "bad-text" }, correct ? "✓ Right: " : "✗ It's "),
      el("strong", {}, e.label),
      el("span", { class: "muted" }, "  ·  all forms: "),
      el("span", { class: "ar", lang: "ar", dir: "rtl" }, e.patterns.join("  ·  ")),
    );
    $("c-examples").textContent = e.examples;
    $("c-feedback").hidden = false;
    document.querySelector("#c-feedback .next").focus();
  }

  // ------------------------------------------------------------ drill 3: root families, matching pairs
  var match = { selected: null, done: 0, mistakes: 0 };

  function shuffled(items) {
    var a = items.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function nextMatch() {
    var fresh = unintroduced(learningRoots());
    if (fresh) return showIntro(fresh);
    updateLearning();
    var pick = pickFor(learningRoots(), "match");
    var r = pick.entry;
    current.match = r;
    answered.match = false;
    match = { selected: null, done: 0, mistakes: 0 };
    $("m-practice").hidden = !pick.practice;
    $("m-root").textContent = r.root.split(" ").join(" - ");
    $("m-note").textContent = r.note || "";
    $("m-note").hidden = !r.note;
    var ar = $("m-arabic"), en = $("m-english");
    ar.replaceChildren();
    en.replaceChildren();
    shuffled(r.words.map(function (w, i) { return i; })).forEach(function (i) {
      var w = r.words[i];
      ar.append(el("li", {}, tile("ar", i, el("span", { class: "word" }, w.ar), el("span", { class: "pat", hidden: "" }, w.pattern))));
    });
    shuffled(r.words.map(function (w, i) { return i; })).forEach(function (i) {
      en.append(el("li", {}, tile("en", i, r.words[i].en)));
    });
    $("m-feedback").hidden = true;
    $("m-status").textContent = pick.practice
      ? "Nothing is due right now, so this is extra practice on your weakest roots."
      : pick.due + " of the roots you're learning " + (pick.due === 1 ? "is" : "are") + " due.";
  }

  function tile(side, index) {
    var b = el("button", { type: "button", class: "tile" });
    for (var i = 2; i < arguments.length; i++) b.append(arguments[i]);
    b.dataset.side = side;
    b.dataset.index = String(index);
    b.addEventListener("click", function () { pickTile(b); });
    return b;
  }

  function pickTile(b) {
    if (answered.match || b.classList.contains("matched")) return;
    var sel = match.selected;
    if (!sel || sel.dataset.side === b.dataset.side) {
      // First pick, or a change of mind on the same side.
      if (sel) sel.classList.remove("selected");
      match.selected = sel === b ? null : b;
      if (match.selected) b.classList.add("selected");
      return;
    }
    sel.classList.remove("selected");
    match.selected = null;
    if (sel.dataset.index === b.dataset.index) {
      [sel, b].forEach(function (t) {
        t.classList.add("matched");
        t.disabled = true;
        var pat = t.querySelector(".pat");
        if (pat) pat.hidden = false;
      });
      match.done += 1;
      if (match.done === current.match.words.length) finishMatch();
    } else {
      match.mistakes += 1;
      [sel, b].forEach(function (t) {
        t.classList.add("miss");
        setTimeout(function () { t.classList.remove("miss"); }, 700);
      });
    }
  }

  function finishMatch() {
    var r = current.match;
    answered.match = true;
    last.match = r.id;
    var perfect = match.mistakes === 0;
    C.record(state.progress, "match", r.id, perfect, Date.now());
    maybeUnlock("match");
    save();
    updateLearning();
    $("m-verdict").replaceChildren(
      el("span", { class: perfect ? "good-text" : "bad-text" },
        perfect ? "✓ All matched with no mistakes." : "Done, with " + match.mistakes + " mistake" + (match.mistakes === 1 ? "" : "s") + ". This root will come back soon."),
      el("br"),
      el("span", { class: "muted" }, "Each word's pattern is shown under it."),
    );
    $("m-feedback").hidden = false;
    document.querySelector("#m-feedback .next").focus();
  }

  // ------------------------------------------------------------ drill 4: grammar terms, either direction
  function nextTerms() {
    var fresh = unintroduced(learningTerms());
    if (fresh) return showIntro(fresh);
    updateLearning();
    var pick = pickFor(learningTerms(), "terms");
    var t = pick.entry;
    var toEnglish = Math.random() < 0.5; // Arabic term → meaning, or meaning → Arabic term
    current.terms = t;
    answered.terms = false;
    $("g-dir").textContent = toEnglish ? "What does this mean?" : "Which term is this?";
    $("g-practice").hidden = !pick.practice;
    var prompt = $("g-prompt");
    prompt.className = "pattern " + (toEnglish ? "ar-term" : "en-term");
    prompt.setAttribute("dir", toEnglish ? "rtl" : "ltr");
    prompt.setAttribute("lang", toEnglish ? "ar" : "en");
    prompt.replaceChildren(toEnglish ? t.ar : t.en);
    var list = $("g-options");
    list.replaceChildren();
    C.termChoices(t, TERMS, Math.random).forEach(function (o, i) {
      var text = toEnglish ? el("span", {}, o.en) : el("span", { class: "term", lang: "ar", dir: "rtl" }, o.ar);
      var btn = el("button", { type: "button", class: "option" }, el("span", { class: "num" }, String(i + 1)), text);
      btn.dataset.id = o.id;
      // After answering, show both sides of every choice, so the wrong ones teach something too.
      btn.reveal = function () {
        text.replaceChildren();
        text.className = "";
        text.append(el("span", { class: "term", lang: "ar", dir: "rtl" }, o.ar), el("span", { class: "tname" }, o.name), el("br"), document.createTextNode(o.en));
      };
      btn.addEventListener("click", function () { answerTerm(btn); });
      list.append(el("li", {}, btn));
    });
    $("g-feedback").hidden = true;
    $("g-status").textContent = pick.practice
      ? "Nothing is due right now, so this is extra practice on your weakest terms."
      : pick.due + " of the terms you're learning " + (pick.due === 1 ? "is" : "are") + " due.";
  }

  function answerTerm(btn) {
    var t = current.terms;
    if (!t || answered.terms) return;
    answered.terms = true;
    last.terms = t.id;
    var correct = btn.dataset.id === t.id;
    C.record(state.progress, "terms", t.id, correct, Date.now());
    maybeUnlock("terms");
    save();
    updateLearning();
    document.querySelectorAll("#g-options .option").forEach(function (b) {
      b.disabled = true;
      b.reveal();
      if (b.dataset.id === t.id) b.classList.add("right");
      else if (b === btn) b.classList.add("wrong");
    });
    $("g-verdict").replaceChildren(
      el("span", { class: correct ? "good-text" : "bad-text" }, correct ? "✓ Right: " : "✗ It's "),
      el("span", { class: "ar", lang: "ar", dir: "rtl" }, t.ar),
      el("span", { class: "tname" }, t.name),
      el("span", {}, " = "),
      el("strong", {}, t.en),
    );
    $("g-explain").textContent = t.explain;
    $("g-feedback").hidden = false;
    document.querySelector("#g-feedback .next").focus();
  }

  // ------------------------------------------------------------ progress
  function showProgress() {
    var terms = $("p-terms");
    terms.replaceChildren(el("tr", {}, el("th", {}, "Term"), el("th", {}, "Meaning"), el("th", {}, "Right / seen")));
    TERMS.forEach(function (t) {
      var p = C.progressOf(state.progress, "terms", t.id);
      terms.append(el("tr", state.unlocked.terms.indexOf(t.id) < 0 ? { class: "locked", title: "not unlocked yet" } : {},
        el("td", { class: "pats", lang: "ar", dir: "rtl" }, t.ar),
        el("td", {}, t.en),
        el("td", { class: "box b" + p.box }, p.seen ? p.correct + "/" + p.seen : "–")));
    });
    var roots = $("p-roots");
    roots.replaceChildren(el("tr", {}, el("th", {}, "Root"), el("th", {}, "Words"), el("th", {}, "Perfect rounds")));
    ROOTS.forEach(function (r) {
      var p = C.progressOf(state.progress, "match", r.id);
      roots.append(el("tr", state.unlocked.roots.indexOf(r.id) < 0 ? { class: "locked", title: "not unlocked yet" } : {},
        el("td", { class: "pats", lang: "ar", dir: "rtl" }, r.root.split(" ").join(" - ")),
        el("td", { class: "pats", lang: "ar", dir: "rtl" }, r.words.map(function (w) { return w.ar; }).join("، ")),
        el("td", { class: "box b" + p.box }, p.seen ? p.correct + "/" + p.seen : "–")));
    });
    var table = $("p-table");
    table.replaceChildren(el("tr", {}, el("th", {}, "Pattern"), el("th", {}, "Meaning"), el("th", {}, "Type it"), el("th", {}, "Pick it")));
    ["verb", "noun"].forEach(function (kind) {
      var list = ofKind(ORDERED).filter(function (e) { return e.kind === kind; });
      if (!list.length) return;
      table.append(el("tr", { class: "group" }, el("th", { colspan: "4" }, kind === "verb" ? "Verbs" : "Nouns & adjectives")));
      list.forEach(function (e) {
        var cell = function (mode) {
          var p = C.progressOf(state.progress, mode, e.id);
          return el("td", { class: "box b" + p.box }, p.seen ? p.correct + "/" + p.seen : "–");
        };
        table.append(el("tr", state.unlocked.patterns.indexOf(e.id) < 0 ? { class: "locked", title: "not unlocked yet" } : {}, el("td", { class: "pats", lang: "ar", dir: "rtl" }, e.patterns[0]), el("td", {}, e.label), cell("type"), cell("choose")));
      });
    });
  }

  // ------------------------------------------------------------ on-screen keyboard
  var KEYS = [
    ["\u064E", "\u0650", "\u064F", "\u0651", "\u0652"],
    ["ف", "ع", "ل", "ا", "و", "ي", "م", "ت", "ن", "س", "ة"],
    ["أ", "إ", "ء", "ئ"],
  ];
  function buildKeyboard() {
    var kb = $("keyboard");
    var input = $("t-answer");
    var type = function (text) {
      if (input.disabled) return;
      var start = input.selectionStart == null ? input.value.length : input.selectionStart;
      var end = input.selectionEnd == null ? input.value.length : input.selectionEnd;
      input.value = input.value.slice(0, start) + text + input.value.slice(end);
      input.setSelectionRange(start + text.length, start + text.length);
      input.focus();
    };
    KEYS.forEach(function (row, r) {
      var div = el("div", { class: "krow" });
      row.forEach(function (k) {
        var b = el("button", { type: "button", class: "key" + (r === 0 ? " vowel" : ""), title: r === 0 ? "diacritic" : k }, r === 0 ? "ـ" + k : k);
        b.addEventListener("click", function () { type(k); });
        div.append(b);
      });
      kb.append(div);
    });
    var back = el("button", { type: "button", class: "key wide" }, "⌫ delete");
    back.addEventListener("click", function () { input.value = input.value.slice(0, -1); input.focus(); });
    var comma = el("button", { type: "button", class: "key", title: "comma, between forms" }, "،");
    comma.addEventListener("click", function () { type("، "); });
    var space = el("button", { type: "button", class: "key wide" }, "space");
    space.addEventListener("click", function () { type(" "); });
    kb.append(el("div", { class: "krow" }, comma, space, back));
    kb.hidden = localStorage.getItem(STORE + ".keyboard") === "off";
  }

  // ------------------------------------------------------------ views and wiring
  function show(view) {
    state.view = view;
    save();
    document.querySelectorAll(".tab").forEach(function (t) { t.classList.toggle("active", t.dataset.view === view); });
    ["type", "choose", "match", "terms", "progress"].forEach(function (v) { $(v).hidden = v !== view; });
    $("intro").hidden = true;
    introFor = null;
    updateLearning();
    $("filter").hidden = view === "match" || view === "terms"; // only patterns are split into verbs and nouns
    if (view === "type") nextType();
    else if (view === "choose") nextChoose();
    else if (view === "match") nextMatch();
    else if (view === "terms") nextTerms();
    else showProgress();
  }
  function nextFor(view) {
    if (view === "type") nextType();
    else if (view === "choose") nextChoose();
    else if (view === "match") nextMatch();
    else if (view === "terms") nextTerms();
  }
  function setKind(kind) {
    state.kind = kind;
    last = { type: null, choose: null, match: last.match, terms: last.terms };
    document.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", c.dataset.kind === kind); });
    show(state.view);
  }

  document.querySelectorAll(".tab").forEach(function (t) { t.addEventListener("click", function () { show(t.dataset.view); }); });
  document.querySelectorAll(".chip").forEach(function (c) { c.addEventListener("click", function () { setKind(c.dataset.kind); }); });
  document.querySelectorAll(".next").forEach(function (b) {
    b.addEventListener("click", function () { nextFor(state.view); });
  });
  $("t-form").addEventListener("submit", checkType);
  $("i-start").addEventListener("click", endIntro);
  $("unlock-more").addEventListener("click", function () {
    if (!unlockFor(state.view)) return;
    save();
    if (introFor) updateLearning();
    else if (answered[state.view] || state.view === "match") nextFor(state.view); // a new one is introduced next
    else updateLearning(); // don't throw away a question in progress; the intro comes after it
  });
  $("kbd-toggle").addEventListener("click", function () {
    var kb = $("keyboard");
    kb.hidden = !kb.hidden;
    localStorage.setItem(STORE + ".keyboard", kb.hidden ? "off" : "on");
    $("t-answer").focus();
  });
  $("reset").addEventListener("click", function () {
    if (!confirm("Reset your progress in all drills, and start again from the first few patterns, roots and terms? This can't be undone.")) return;
    state.progress = {};
    state.unlocked = {};
    state.introduced = [];
    startTracks(state);
    localStorage.setItem(STORE, JSON.stringify(state));
    if (sync) sync.reset();
    showProgress();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.target.tagName === "BUTTON" && ev.key === "Enter") return; // the focused button handles it
    if (introFor) { if (ev.key === "Enter") { ev.preventDefault(); endIntro(); } return; }
    if (state.view === "choose" && !answered.choose && /^[1-4]$/.test(ev.key)) {
      var btn = document.querySelectorAll("#c-options .option")[Number(ev.key) - 1];
      if (btn) choose(btn);
    } else if (state.view === "terms" && !answered.terms && /^[1-4]$/.test(ev.key)) {
      var tb = document.querySelectorAll("#g-options .option")[Number(ev.key) - 1];
      if (tb) answerTerm(tb);
    } else if (ev.key === "Enter" && answered[state.view]) {
      ev.preventDefault();
      nextFor(state.view);
    }
  });

  buildKeyboard();
  setKind(state.kind);
})();
