// The conjugation drill on subtitledecks.com. The same page as the MCP project's public/app.js, but the "API"
// is answered in the browser by engine.js, from data loaded from the site:
//   - verbs and sentences: /api/drills/state/conjugation-content (written by the MCP server with an API token),
//   - progress: /api/drills/state/conjugation-progress, merged across devices by ../sync.js.
// Both are cached in localStorage, so the drill also works offline.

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

const CONTENT_KEY = "conjugationDrill.content";
const PROGRESS_KEY = "conjugationDrill.progress";
const readLocal = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
const content = readLocal(CONTENT_KEY, { verbs: [], sentences: [] });
const data = { verbs: content.verbs || [], sentences: content.sentences || [], progress: readLocal(PROGRESS_KEY, {}).progress || {} };
let signedIn = null; // unknown until /api/drills/me answers

const api = async (path, body) => {
  const result = window.ConjugationEngine.handle(data, path, body);
  if (path.startsWith("/api/answer")) saveProgress();
  return result;
};

function saveProgress() {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ progress: data.progress }));
  if (sync) sync.changed();
}

const sync = window.DrillSync ? window.DrillSync.attach({
  key: "conjugation-progress",
  get: () => ({ progress: data.progress }),
  set: (merged) => {
    data.progress = merged.progress || {};
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ progress: data.progress }));
    if (!$("stats").hidden) showStats().catch(showError);
  },
}) : null;

/** Fetch the verbs and sentences saved on the site (Claude adds them there); true if they changed. */
async function loadContent() {
  const res = await fetch("/api/drills/state/conjugation-content", { credentials: "same-origin" });
  if (res.status === 401) { signedIn = false; return false; }
  if (!res.ok) throw new Error(res.statusText);
  signedIn = true;
  const { state } = await res.json();
  const fresh = { verbs: (state && state.verbs) || [], sentences: (state && state.sentences) || [] };
  const changed = JSON.stringify(fresh) !== JSON.stringify({ verbs: data.verbs, sentences: data.sentences });
  data.verbs = fresh.verbs;
  data.sentences = fresh.sentences;
  localStorage.setItem(CONTENT_KEY, JSON.stringify(fresh));
  return changed;
}

let selected = new Set(JSON.parse(localStorage.getItem("drill.verbs") || "[]"));
let kind = localStorage.getItem("drill.kind") || "all"; // plain | objects | all
let polarity = localStorage.getItem("drill.polarity") || "all"; // affirmative | negative | all
let current = null; // the question on screen
let answered = false;
let lastSentence = "";

// ---------------------------------------------------------------- verb chips
async function loadVerbs() {
  const { verbs } = await api("/api/verbs");
  const known = new Set(verbs.map((v) => v.id));
  selected = new Set([...selected].filter((id) => known.has(id)));
  const box = $("verbs");
  box.replaceChildren();
  if (verbs.length > 1) {
    box.append(el("button", { class: "chip" + (selected.size === 0 ? " on" : ""), onclick: () => { selected.clear(); saveSelection(); } }, "All verbs"));
  }
  for (const v of verbs) {
    const chip = el(
      "button",
      { class: "chip" + (selected.has(v.id) ? " on" : ""), title: `${v.gloss} · ${v.sentences} sentences`, lang: "ar" },
      v.lemma + " ",
      el("small", {}, v.gloss),
    );
    chip.addEventListener("click", () => {
      selected.has(v.id) ? selected.delete(v.id) : selected.add(v.id);
      saveSelection();
    });
    if (v.objectSentences) chip.title += ` · ${v.objectSentences} with objects`;
    if (v.negativeSentences) chip.title += ` · ${v.negativeSentences} negative`;
    box.append(chip);
  }
}

function saveSelection() {
  localStorage.setItem("drill.verbs", JSON.stringify([...selected]));
  loadVerbs();
  if (!$("drill").hidden) next();
  else showStats();
}

// ---------------------------------------------------------------- drilling
async function next() {
  answered = false;
  const verbs = [...selected].join(",");
  const { question } = await api(`/api/next?verbs=${encodeURIComponent(verbs)}&avoid=${encodeURIComponent(lastSentence)}&kind=${kind}&polarity=${polarity}`);
  current = question;
  $("empty").hidden = !!question;
  $("empty-signin").hidden = !!question || signedIn !== false;
  $("empty-objects").hidden = !!question || kind !== "objects" || polarity === "negative";
  $("empty-negative").hidden = !!question || polarity !== "negative";
  $("card").hidden = !question;
  if (!question) return;

  $("verb-lemma").textContent = question.verb.lemma;
  $("verb-gloss").textContent = question.verb.gloss;
  $("tense").textContent = question.tenseLabel;
  $("person").textContent = question.personLabel;
  // With an object, say only that a pronoun is attached. Which one, and the form it goes on, is for the learner
  // to work out from the sentence.
  $("object").hidden = !question.object;
  $("object").textContent = question.object ? "+ object pronoun" : "";
  $("negative").hidden = !question.negative;
  $("practice").hidden = !question.practice;
  $("english").textContent = question.english;
  $("sentence").replaceChildren(question.before, el("span", { class: "blank", id: "blank" }, "\u00a0"), question.after);
  $("feedback").hidden = true;
  $("answer").value = "";
  $("answer").disabled = false;
  $("check").disabled = false;
  $("status").textContent = question.practice
    ? "Nothing is due right now, so this is extra practice on your weakest forms."
    : `${question.dueCount} form${question.dueCount === 1 ? "" : "s"} due.`;
  $("answer").focus();
}

async function check(event) {
  event.preventDefault();
  if (!current || answered) return;
  const answer = $("answer").value.trim();
  if (!answer) return;
  answered = true;
  lastSentence = current.sentenceId;
  const r = await api("/api/answer", { sentenceId: current.sentenceId, answer });

  const blank = $("blank");
  blank.textContent = r.expected;
  blank.className = "blank " + (r.correct ? "good" : "bad");
  $("answer").disabled = true;
  $("check").disabled = true;

  const verdict = $("verdict");
  verdict.replaceChildren();
  if (r.correct) {
    verdict.append(el("span", { class: "good-text" }, "✓ Right: "), el("span", { class: "ar", lang: "ar" }, r.expected));
    if (!/[\u064E-\u0650]/.test(answer))
      verdict.append(el("br"), el("span", { class: "muted" }, "Tip: type the vowels too. They're only checked when you write them."));
  } else {
    verdict.append(
      el("span", { class: "bad-text" }, "✗ You wrote "),
      el("span", { class: "ar", lang: "ar" }, answer),
      el("span", {}, " · it's "),
      el("span", { class: "ar good-text", lang: "ar" }, r.expected),
    );
    if (r.vowelsWrong) verdict.append(el("br"), el("span", { class: "muted" }, "The letters are right, but a vowel you typed isn't."));
  }

  const table = $("table");
  if (r.objectTable) {
    // The same verb form with every object filled in so far, so the pattern of the endings shows.
    const who = r.table.find((row) => row.person === r.person);
    table.replaceChildren(el("caption", { class: "muted" },
      el("span", { lang: "ar", dir: "rtl" }, `${r.base} (${who ? who.label : ""})`),
      el("span", { lang: "en", dir: "ltr" }, ` · ${r.tenseLabel}${r.negative ? " · negative" : ""} · + object`)));
    for (const row of r.objectTable) {
      const tr = el("tr", { class: row.object === r.object ? "asked" + (r.correct ? "" : " missed") : "" },
        el("td", { class: "who", lang: "en", dir: "ltr" }, row.label), el("td", {}, row.forms[0]));
      table.append(tr);
    }
    $("notes").textContent = r.verb.notes || "";
    $("feedback").hidden = false;
    $("next").focus();
    return;
  }
  table.replaceChildren(el("caption", { class: "muted" }, `${r.verb.lemma} · ${r.tenseLabel}${r.negative ? " · negative" : ""}`));
  for (const row of r.table) {
    // Only the main form: variants are accepted as answers but would clutter the table you memorize from.
    const formCell = el("td", {}, row.forms[0] || "–");
    const tr = el("tr", { class: row.person === r.person ? "asked" + (r.correct ? "" : " missed") : "" }, el("td", { class: "who" }, row.label), formCell);
    // Next to a negated form, the form it's made from.
    if (r.negative) tr.append(el("td", { class: "who" }, row.affirmative));
    table.append(tr);
  }
  $("notes").textContent = r.verb.notes || "";
  $("feedback").hidden = false;
  $("next").focus();
}

// ---------------------------------------------------------------- on-screen keyboard
const ROWS = [
  ["ض", "ص", "ث", "ق", "ف", "غ", "ع", "ه", "خ", "ح", "ج", "د"],
  ["ش", "س", "ي", "ب", "ل", "ا", "ت", "ن", "م", "ك", "ط", "ذ"],
  ["ئ", "ء", "ؤ", "ر", "ى", "ة", "و", "ز", "ظ", "أ", "إ", "آ"],
  ["َ", "ِ", "ُ", "ّ", "ْ"],
];
// A key press leaves the focus (and the caret) in the answer box.
const keepFocus = (e) => e.preventDefault();

/**
 * Show or hide the on-screen keyboard. While it's showing, the answer box gets inputmode="none", so focusing it
 * (tapping it, or after each question) doesn't also bring up the phone's own keyboard. The choice is remembered.
 */
function setKeyboard(open) {
  const input = $("answer");
  $("keyboard").hidden = !open;
  $("kbd-toggle").classList.toggle("on", open);
  $("kbd-toggle").setAttribute("aria-pressed", String(open));
  input.inputMode = open ? "none" : "text";
  localStorage.setItem("drill.keyboard", open ? "1" : "0");
  // A phone keyboard that's already up only goes away (or, on closing, comes up) when the box is refocused.
  if (document.activeElement === input) input.blur();
  if (!input.disabled) input.focus();
}

function buildKeyboard() {
  const kb = $("keyboard");
  const type = (text) => {
    const input = $("answer");
    if (input.disabled) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, start) + text + input.value.slice(end);
    input.setSelectionRange(start + text.length, start + text.length);
    input.focus();
  };
  for (const row of ROWS) {
    const r = el("div", { class: "krow" });
    for (const key of row) r.append(el("button", { type: "button", class: "key", onmousedown: keepFocus, onclick: () => type(key) }, key.length === 1 && /[\u064B-\u0652]/.test(key) ? "ـ" + key : key));
    kb.append(r);
  }
  const last = el("div", { class: "krow" });
  last.append(
    el("button", { type: "button", class: "key wide", onmousedown: keepFocus, onclick: () => type(" ") }, "space"),
    el("button", {
      type: "button",
      class: "key wide",
      onmousedown: keepFocus,
      onclick: () => {
        const input = $("answer");
        input.value = input.value.slice(0, -1);
        input.focus();
      },
    }, "⌫ delete"),
  );
  kb.append(last);
}

// ---------------------------------------------------------------- progress grid
/** One table of plain forms: a row per tense, a column per person. */
function plainGrid(cells, persons, tenses) {
  const grid = el("table", { class: "grid", dir: "rtl", lang: "ar" });
  const head = el("tr", {}, el("th", {}, ""));
  for (const p of persons) head.append(el("th", {}, p.label));
  grid.append(head);
  for (const t of tenses) {
    const tr = el("tr", {}, el("th", { lang: "en", dir: "ltr" }, t.label));
    for (const p of persons) tr.append(gridCell(cells.find((x) => x.tense === t.id && x.person === p.id)));
    grid.append(tr);
  }
  return grid;
}

/** Forms with objects: one row per tense × person that has any, one column per object drilled. */
function objectGrid(cells, persons, tenses, objects) {
  const used = objects.filter((o) => cells.some((c) => c.object === o.id));
  const grid = el("table", { class: "grid objects", dir: "rtl", lang: "ar" });
  const head = el("tr", {}, el("th", {}, ""));
  for (const o of used) head.append(el("th", { lang: "en", dir: "ltr" }, o.label));
  grid.append(head);
  for (const t of tenses)
    for (const p of persons) {
      const row = cells.filter((c) => c.tense === t.id && c.person === p.id);
      if (!row.length) continue;
      const tr = el("tr", {}, el("th", {}, `${p.label} · `, el("span", { lang: "en", dir: "ltr" }, t.label)));
      for (const o of used) tr.append(gridCell(row.find((x) => x.object === o.id)));
      grid.append(tr);
    }
  return grid;
}

function gridCell(c) {
  if (!c) return el("td", { class: "nosentence" }, "");
  const td = el("td", { class: `b${c.box}` + (c.sentences ? "" : " nosentence"), title: `${c.sentences} sentence(s)` }, c.form);
  td.append(el("small", {}, c.seen ? `${c.correct}/${c.seen}` : "–"));
  return td;
}

async function showStats() {
  const { verbs, persons, tenses, objects } = await api("/api/stats");
  const view = $("stats");
  view.replaceChildren(el("p", { class: "legend" }, "Darker = remembered longer (Leitner box 0–5). Faded cells have no sentence yet. Numbers are right / seen."));
  const shown = selected.size ? verbs.filter((v) => selected.has(v.id)) : verbs;
  if (!shown.length) view.append(el("p", { class: "muted" }, "No verbs yet."));
  for (const v of shown) {
    view.append(el("h2", { lang: "ar" }, `${v.lemma} `), el("p", { class: "muted" }, v.gloss));
    view.append(plainGrid(v.cells, persons, tenses));
    if (v.objectCells.length) view.append(el("p", { class: "muted" }, "With object pronouns"), objectGrid(v.objectCells, persons, tenses, objects));
    const negated = v.negativeCells.filter((c) => !c.object);
    const negatedObjects = v.negativeCells.filter((c) => c.object);
    if (negated.length) view.append(el("p", { class: "muted" }, "Negative (ما…ش)"), plainGrid(negated, persons, tenses));
    if (negatedObjects.length)
      view.append(el("p", { class: "muted" }, "Negative (ما…ش) with object pronouns"), objectGrid(negatedObjects, persons, tenses, objects));
  }
}

// ---------------------------------------------------------------- plain / objects / both, affirmative / negative / both
function showKinds() {
  for (const c of document.querySelectorAll("#kinds .chip")) c.classList.toggle("on", c.dataset.kind === kind);
  for (const c of document.querySelectorAll("#polarity .chip")) c.classList.toggle("on", c.dataset.polarity === polarity);
}
for (const c of document.querySelectorAll("#polarity .chip")) {
  c.addEventListener("click", () => {
    polarity = c.dataset.polarity;
    localStorage.setItem("drill.polarity", polarity);
    showKinds();
    if (!$("drill").hidden) next().catch(showError);
  });
}
for (const c of document.querySelectorAll("#kinds .chip")) {
  c.addEventListener("click", () => {
    kind = c.dataset.kind;
    localStorage.setItem("drill.kind", kind);
    showKinds();
    if (!$("drill").hidden) next().catch(showError);
  });
}
showKinds();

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
$("answer-form").addEventListener("submit", (e) => check(e).catch(showError));
$("next").addEventListener("click", () => next().catch(showError));
$("kbd-toggle").addEventListener("click", () => setKeyboard($("keyboard").hidden));
document.addEventListener("keydown", (e) => {
  // A focused button already acts on Enter itself (the Next button has focus after checking).
  if (e.key === "Enter" && answered && !$("drill").hidden && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    next().catch(showError);
  }
});
function showError(error) {
  $("status").textContent = "Something went wrong: " + error.message;
}

buildKeyboard();
setKeyboard(localStorage.getItem("drill.keyboard") === "1");
// Show what's cached at once, then whatever the site has (new verbs Claude added since).
loadVerbs().then(next).catch(showError);
loadContent()
  .then((changed) => { if (changed || signedIn === false) return loadVerbs().then(() => (answered || !current || signedIn === false) && next()); })
  .catch(() => { $("status").textContent = "Offline: drilling the verbs saved on this device."; });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !signedIn) return;
  loadContent().then((changed) => { if (changed) loadVerbs().then(() => { if (!current || answered) next(); }); }).catch(() => {});
});
