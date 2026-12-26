// The Spanish conjugation drill on subtitledecks.com. The page's "API" is answered in the browser by engine.js:
//   - verbs and sentences: built in (data.js), plus any saved to /api/drills/state/spanish-conjugation-content
//     (a saved verb or sentence replaces the built-in one with the same id),
//   - progress: /api/drills/state/spanish-conjugation-progress, merged across devices by ../sync.js.
// Both are cached in localStorage, so the drill also works offline and signed out.

const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
};

const E = window.SpanishConjugationEngine;
const BUILT_IN = window.SPANISH_CONJUGATION;
const CONTENT_KEY = "spanishConjugation.content";
const PROGRESS_KEY = "spanishConjugation.progress";
const SETTINGS_KEY = "spanishConjugation.settings";
const readLocal = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };

let saved = readLocal(CONTENT_KEY, { verbs: [], sentences: [] });
const data = { ...E.combine(BUILT_IN, saved), progress: readLocal(PROGRESS_KEY, {}).progress || {} };
// A first visit starts with the present tense and no vosotros: the usual beginner's path.
const settings = Object.assign({ verbs: [], tense: "present", vosotros: false, forgiving: false }, readLocal(SETTINGS_KEY, {}));

let current = null; // the question on screen
let answered = false;
let lastSentence = "";

const query = () => `vosotros=${settings.vosotros ? 1 : 0}`;
const api = (path, body) => {
  const result = E.handle(data, path, body);
  if (path.startsWith("/api/answer")) saveProgress();
  return result;
};

function saveProgress() {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ progress: data.progress }));
  if (sync) sync.changed();
}
function saveSettings() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }

const sync = window.DrillSync ? window.DrillSync.attach({
  key: "spanish-conjugation-progress",
  get: () => ({ progress: data.progress }),
  set: (merged) => {
    data.progress = merged.progress || {};
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ progress: data.progress }));
    if (!$("stats").hidden) showStats();
  },
}) : null;

/** Fetch extra verbs and sentences saved on the site, if any; true if they changed. */
async function loadContent() {
  const res = await fetch("/api/drills/state/spanish-conjugation-content", { credentials: "same-origin" });
  if (res.status === 401 || !res.ok) return false;
  const { state } = await res.json();
  const fresh = { verbs: (state && state.verbs) || [], sentences: (state && state.sentences) || [] };
  if (JSON.stringify(fresh) === JSON.stringify(saved)) return false;
  saved = fresh;
  localStorage.setItem(CONTENT_KEY, JSON.stringify(saved));
  Object.assign(data, E.combine(BUILT_IN, saved));
  return true;
}

// ---------------------------------------------------------------- settings: verbs, tense, options
function showSettings() {
  const { verbs } = api("/api/verbs?" + query());
  const known = new Set(verbs.map((v) => v.id));
  settings.verbs = settings.verbs.filter((id) => known.has(id));
  const box = $("verbs");
  box.replaceChildren(el("button", { class: "chip" + (settings.verbs.length === 0 ? " on" : ""), onclick: () => { settings.verbs = []; changed(); } }, "All verbs"));
  for (const v of verbs) {
    const on = settings.verbs.includes(v.id);
    const chip = el("button", { class: "chip" + (on ? " on" : ""), title: `${v.gloss} · ${v.tenses.join(", ")}`, lang: "es" }, v.lemma + " ", el("small", {}, v.gloss.replace(/ \(.*\)$/, "")));
    chip.addEventListener("click", () => {
      settings.verbs = on ? settings.verbs.filter((id) => id !== v.id) : [...settings.verbs, v.id];
      changed();
    });
    box.append(chip);
  }
  for (const c of document.querySelectorAll("[data-tense]")) c.classList.toggle("on", c.dataset.tense === settings.tense);
  $("opt-vosotros").classList.toggle("on", settings.vosotros);
  $("opt-forgiving").classList.toggle("on", settings.forgiving);
  const verbText = settings.verbs.length ? `${settings.verbs.length} verb${settings.verbs.length === 1 ? "" : "s"}` : "all verbs";
  const tenseText = { present: "present", preterite: "preterite", all: "present + preterite" }[settings.tense];
  $("settings-summary").textContent = `· ${verbText} · ${tenseText}${settings.vosotros ? " · vosotros" : ""}`;
}

function changed() {
  saveSettings();
  showSettings();
  if (!$("drill").hidden) next();
  else showStats();
}
for (const c of document.querySelectorAll("[data-tense]")) c.addEventListener("click", () => { settings.tense = c.dataset.tense; changed(); });
$("opt-vosotros").addEventListener("click", () => { settings.vosotros = !settings.vosotros; changed(); });
$("opt-forgiving").addEventListener("click", () => { settings.forgiving = !settings.forgiving; saveSettings(); showSettings(); });

// ---------------------------------------------------------------- drilling
function next() {
  answered = false;
  const params = `${query()}&verbs=${encodeURIComponent(settings.verbs.join(","))}&tense=${settings.tense}&avoid=${encodeURIComponent(lastSentence)}`;
  const { question } = api("/api/next?" + params);
  current = question;
  $("empty").hidden = !!question;
  $("card").hidden = !question;
  if (!question) { $("status").textContent = ""; return; }

  $("verb-lemma").textContent = question.verb.lemma;
  $("verb-gloss").textContent = question.verb.gloss;
  $("tense").textContent = question.tenseLabel;
  $("person").textContent = question.personLabel;
  $("reflexive").hidden = !question.verb.reflexive;
  $("kind").hidden = question.kind === "review";
  $("kind").textContent = question.kind === "new" ? "new" : "extra practice";
  $("english").textContent = question.english;
  $("sentence").replaceChildren(question.before, el("span", { class: "blank", id: "blank" }, "\u00a0"), question.after);
  $("feedback").hidden = true;
  $("answer").value = "";
  $("answer").disabled = false;
  $("check").disabled = false;
  const learned = question.total - question.newCount;
  $("status").textContent = question.kind === "practice"
    ? "Nothing is due right now, so this is extra practice on your weakest forms."
    : `${question.dueCount} due · ${learned} of ${question.total} forms started.`;
  $("answer").focus();
}

function check(event) {
  event.preventDefault();
  if (!current || answered) return;
  const answer = $("answer").value.trim();
  if (!answer) return;
  answered = true;
  lastSentence = current.sentenceId;
  const r = api("/api/answer", { sentenceId: current.sentenceId, answer, forgiving: settings.forgiving });

  const blank = $("blank");
  blank.textContent = r.expected;
  blank.className = "blank " + (r.correct ? "good" : "bad");
  $("answer").disabled = true;
  $("check").disabled = true;

  const verdict = $("verdict");
  verdict.replaceChildren();
  if (r.correct) {
    verdict.append(el("span", { class: "good-text" }, "✓ Right: "), el("span", { class: "es", lang: "es" }, r.expected));
    if (r.accentMissing) verdict.append(el("br"), el("span", { class: "muted" }, `Counted as right, but it's written with an accent: ${r.expected}.`));
  } else {
    verdict.append(
      el("span", { class: "bad-text" }, "✗ You wrote "),
      el("span", { class: "es", lang: "es" }, answer),
      el("span", {}, " · it's "),
      el("span", { class: "es good-text", lang: "es" }, r.expected),
    );
    if (r.accentMissing) verdict.append(el("br"), el("span", { class: "muted" }, "The letters are right; it just needs its accent. (Turn on “Forgive missing accents” in settings to let this pass.)"));
    else if (r.accentWrong) verdict.append(el("br"), el("span", { class: "muted" }, "The letters are right, but the accent is on the wrong letter."));
  }

  const table = $("table");
  table.replaceChildren(el("caption", { class: "muted" }, `${r.verb.lemma} · ${r.tenseLabel}`));
  for (const row of r.table) {
    if (row.person === "vosotros" && !settings.vosotros && r.person !== "vosotros") continue;
    table.append(el("tr", { class: row.person === r.person ? "asked" + (r.correct ? "" : " missed") : "" },
      el("td", { class: "who" }, row.label), el("td", {}, row.forms[0] || "–")));
  }
  $("notes").textContent = r.verb.notes;
  $("feedback").hidden = false;
  $("next").focus();
}

// ---------------------------------------------------------------- accent buttons and keyboard shortcuts
const IS_MAC = /Mac|iPhone|iPad/.test((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent);
// Mac: a dead key, then the letter. Windows: hold Alt and type the code on the number pad (Num Lock on).
const SHORTCUTS = IS_MAC
  ? { á: ["⌥ Option", "e", "a"], é: ["⌥ Option", "e", "e"], í: ["⌥ Option", "e", "i"], ó: ["⌥ Option", "e", "o"], ú: ["⌥ Option", "e", "u"], ñ: ["⌥ Option", "n", "n"], ü: ["⌥ Option", "u", "u"] }
  : { á: "0225", é: "0233", í: "0237", ó: "0243", ú: "0250", ñ: "0241", ü: "0252" };
const shortcutText = (ch) => IS_MAC ? `Option+${SHORTCUTS[ch][1]}, then ${SHORTCUTS[ch][2]}` : `Alt+${SHORTCUTS[ch]} (number pad)`;
function showShortcuts() {
  const kbd = (text) => el("kbd", {}, text);
  const table = $("shortcut-table");
  for (const [ch, keys] of Object.entries(SHORTCUTS)) {
    const how = IS_MAC
      ? el("td", {}, kbd(keys[0]), " + ", kbd(keys[1]), ", then ", kbd(keys[2]))
      : el("td", {}, "hold ", kbd("Alt"), " and type ", kbd(keys), " on the number pad");
    table.append(el("tr", {}, el("td", { lang: "es" }, ch), how));
  }
  $("shortcut-tip").textContent = IS_MAC
    ? "Press Option with the first key, let go, then type the letter. For capitals, hold Shift on the letter (Option+e, then Shift+a = Á)."
    : "Num Lock must be on; laptops without a number pad can use the buttons above. Tip: the “United States-International” keyboard in Windows settings lets you type ' then a for á, and ~ then n for ñ.";
}

for (const ch of ["á", "é", "í", "ó", "ú", "ñ", "ü"]) {
  $("accents").append(el("button", {
    type: "button", class: "key", "aria-label": "type " + ch, title: shortcutText(ch),
    // Keep focus (and the phone's keyboard) in the input.
    onmousedown: (e) => e.preventDefault(),
    onclick: () => {
      const input = $("answer");
      if (input.disabled) return;
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      input.value = input.value.slice(0, start) + ch + input.value.slice(end);
      input.setSelectionRange(start + 1, start + 1);
      input.focus();
    },
  }, ch));
}

// ---------------------------------------------------------------- progress grid
function showStats() {
  const { verbs, persons, tenses } = api("/api/stats?" + query());
  const view = $("stats");
  view.replaceChildren(el("p", { class: "legend" }, "Darker = remembered longer (Leitner box 0–5). Numbers are right / seen; faded forms haven't come up yet."));
  const shown = settings.verbs.length ? verbs.filter((v) => settings.verbs.includes(v.id)) : verbs;
  for (const v of shown) {
    view.append(el("h2", { lang: "es" }, v.lemma), el("p", { class: "muted" }, v.gloss));
    const grid = el("table", { class: "grid", lang: "es" });
    const head = el("tr", {}, el("th", {}, ""));
    for (const p of persons) head.append(el("th", {}, p.short));
    grid.append(head);
    for (const t of tenses) {
      const row = v.cells.filter((c) => c.tense === t.id);
      if (!row.length) continue;
      const tr = el("tr", {}, el("th", {}, t.id === "present" ? "present" : "preterite"));
      for (const p of persons) {
        const c = row.find((x) => x.person === p.id);
        if (!c) { tr.append(el("td", {}, "")); continue; }
        const td = el("td", { class: `b${c.box}` + (c.seen ? "" : " unseen"), title: `${c.sentences} sentence(s)` }, c.form);
        td.append(el("small", {}, c.seen ? `${c.correct}/${c.seen}` : "–"));
        tr.append(td);
      }
      grid.append(tr);
    }
    view.append(grid);
  }
}

// ---------------------------------------------------------------- wiring
for (const tab of document.querySelectorAll(".tab")) {
  tab.addEventListener("click", () => {
    for (const t of document.querySelectorAll(".tab")) t.classList.toggle("active", t === tab);
    const view = tab.dataset.view;
    $("drill").hidden = view !== "drill";
    $("stats").hidden = view !== "stats";
    if (view === "stats") showStats();
    else next();
  });
}
function guard(fn) { return (...args) => { try { fn(...args); } catch (error) { $("status").textContent = "Something went wrong: " + error.message; } }; }
$("answer-form").addEventListener("submit", guard(check));
$("next").addEventListener("click", guard(next));
document.addEventListener("keydown", (e) => {
  // A focused button already acts on Enter itself (the Next button has focus after checking).
  if (e.key === "Enter" && answered && !$("drill").hidden && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    guard(next)();
  }
});

showShortcuts();
showSettings();
guard(next)();
loadContent().then((changedContent) => { if (changedContent) { showSettings(); if (!current || answered) next(); } }).catch(() => {});
