// Tests for the conjugation drill's in-browser engine (app/static/drills/conjugation/engine.js) and the progress
// merge in app/static/drills/sync.js. Run with: node --test tests/drills/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import vm from "node:vm";

const ctx = { URL, window: {} };
vm.createContext(ctx);
const dir = "../../app/static/drills/";
for (const f of ["conjugation/engine.js", "sync.js"]) vm.runInContext(readFileSync(new URL(dir + f, import.meta.url), "utf8"), ctx);
const E = ctx.window.ConjugationEngine;
const { merge } = ctx.window.DrillSync;
const plain = (x) => JSON.parse(JSON.stringify(x));

const table = (f) => Object.fromEntries(["ana", "ehna", "enta", "enti", "entu", "howa", "heya", "homma"].map((p) => [p, [f + "-" + p]]));
const data = () => ({
  verbs: [{
    id: "v1", lemma: "حَبّ", gloss: "to love", notes: "",
    conj: { past: { ...table("x"), howa: ["حَبّ"], ana: ["حَبّيت"] }, present: table("y"), bi: table("z") },
    objects: { past: { howa: { her: ["حَبَّها"], to_me: ["حَبِّلي"] } } },
  }],
  sentences: [
    { id: "s1", verbId: "v1", tense: "past", person: "howa", text: "هُوَّ ___ البِنْت.", english: "He loved the girl." },
    { id: "s2", verbId: "v1", tense: "past", person: "ana", text: "أنا ___ مَصْر.", english: "I loved Egypt." },
    { id: "s3", verbId: "v1", tense: "past", person: "howa", object: "her", text: "هُوَّ ___.", english: "He loved her." },
  ],
  progress: {},
});

describe("answer checking", () => {
  test("diacritics are optional, but a typed vowel must be right", () => {
    assert.deepEqual(plain(E.check("حبها", ["حَبَّها"])), { correct: true, vowelsWrong: false });
    assert.deepEqual(plain(E.check("حَبَّها", ["حَبَّها"])), { correct: true, vowelsWrong: false });
    assert.deepEqual(plain(E.check("حِبَّها", ["حَبَّها"])), { correct: false, vowelsWrong: true });
    assert.equal(E.check("حبيت", ["حَبّ"]).correct, false);
    assert.equal(E.check("", ["حَبّ"]).correct, false);
    assert.equal(E.check("إدّى", ["ادّي"]).correct, true); // alef and final ya spellings
  });
});

describe("the page's API, answered locally", () => {
  test("verbs, next question and answering", () => {
    const d = data();
    const verbs = E.handle(d, "/api/verbs");
    assert.equal(verbs.verbs[0].sentences, 2);
    assert.equal(verbs.verbs[0].objectSentences, 1);
    const { question } = E.handle(d, "/api/next?kind=objects", null, 0, () => 0);
    assert.equal(question.sentenceId, "s3");
    assert.equal(question.base, "حَبّ");
    assert.equal(question.objectLabel, "her / it ـها");
    const r = E.handle(d, "/api/answer", { sentenceId: "s3", answer: "حبها" }, 1000);
    assert.equal(r.correct, true);
    assert.equal(r.objectTable.length, 2);
    assert.deepEqual(plain(d.progress["v1|past|howa|her"]), { box: 1, due: 1000 + E.INTERVALS[1], seen: 1, correct: 1, lastSentence: "s3" });
    const w = E.handle(d, "/api/answer", { sentenceId: "s1", answer: "حبيت" }, 1000);
    assert.equal(w.correct, false);
    assert.equal(d.progress["v1|past|howa"].due, 1000 + E.RETRY);
  });
  test("plain only skips object sentences; nothing to ask gives null", () => {
    const d = data();
    for (let i = 0; i < 20; i++) assert.notEqual(E.handle(d, "/api/next?kind=plain", null, 0, Math.random).question.sentenceId, "s3");
    assert.equal(E.handle({ verbs: [], sentences: [], progress: {} }, "/api/next").question, null);
  });
  test("stats show every cell and the drilled object forms", () => {
    const s = E.handle(data(), "/api/stats");
    assert.equal(s.verbs[0].cells.length, 24);
    assert.equal(s.verbs[0].objectCells.length, 1);
  });
});

describe("negation", () => {
  const withNegatives = () => {
    const d = data();
    d.verbs[0].negative = { conj: { past: { howa: ["ماحَبِّش"] } }, objects: { past: { howa: { her: ["ماحَبَّهاش"] } } } };
    d.sentences.push(
      { id: "n1", verbId: "v1", tense: "past", person: "howa", negative: true, text: "هُوَّ ___ الفيلْم.", english: "He didn't like the film." },
      { id: "n2", verbId: "v1", tense: "past", person: "howa", object: "her", negative: true, text: "هُوَّ ___.", english: "He didn't love her." },
    );
    return d;
  };
  test("polarity picks affirmative, negative or both, and combines with kind", () => {
    const asked = (query) => {
      const ids = new Set();
      for (let i = 0; i < 80; i++) ids.add(E.handle(withNegatives(), "/api/next?" + query, null, 0, Math.random).question.sentenceId);
      return [...ids].sort();
    };
    assert.deepEqual(asked("polarity=negative"), ["n1", "n2"]);
    assert.deepEqual(asked("polarity=negative&kind=objects"), ["n2"]);
    assert.deepEqual(asked("polarity=affirmative"), ["s1", "s2", "s3"]);
    assert.equal(asked("").length, 5);
  });
  test("a negated form is checked and recorded on its own; ما may be written with a space", () => {
    const d = withNegatives();
    const r = E.handle(d, "/api/answer", { sentenceId: "n1", answer: "ما حبش" }, 1000);
    assert.equal(r.correct, true);
    assert.equal(r.negative, true);
    const row = r.table.find((x) => x.person === "howa");
    assert.deepEqual(plain(row.forms), ["ماحَبِّش"]);
    assert.equal(row.affirmative, "حَبّ");
    assert.equal(d.progress["v1|past|howa|not"].box, 1);
    assert.equal(d.progress["v1|past|howa"], undefined);
    assert.equal(E.handle(d, "/api/answer", { sentenceId: "n1", answer: "حب" }, 1000).correct, false);
    const o = E.handle(d, "/api/answer", { sentenceId: "n2", answer: "ماحبهاش" }, 1000);
    assert.equal(o.correct, true);
    assert.deepEqual(plain(o.objectTable.map((x) => x.forms[0])), ["ماحَبَّهاش"]);
    assert.equal(d.progress["v1|past|howa|her|not"].box, 1);
  });
  test("negatives are counted and listed apart from the affirmative forms", () => {
    const d = withNegatives();
    const v = E.handle(d, "/api/verbs").verbs[0];
    assert.deepEqual([v.sentences, v.objectSentences, v.negativeSentences, v.missing], [2, 1, 2, 22]);
    const s = E.handle(d, "/api/stats").verbs[0];
    assert.equal(s.objectCells.length, 1);
    assert.deepEqual(plain(s.negativeCells.map((c) => [c.form, c.sentences])), [["ماحَبِّش", 1], ["ماحَبَّهاش", 1]]);
  });
});

describe("merging progress from two devices", () => {
  test("the record answered more often wins; new items are kept from both", () => {
    const phone = { progress: { a: { box: 3, due: 5, seen: 6, correct: 5 }, b: { box: 1, due: 1, seen: 1, correct: 1 } } };
    const pc = { progress: { a: { box: 0, due: 9, seen: 4, correct: 2 }, c: { box: 2, due: 2, seen: 2, correct: 2 } } };
    const m = plain(merge(phone, pc));
    assert.equal(m.progress.a.seen, 6);
    assert.deepEqual(Object.keys(m.progress).sort(), ["a", "b", "c"]);
  });
  test("unlocked lists are united; settings take the incoming value", () => {
    const m = plain(merge({ view: "type", unlocked: { patterns: ["x", "y"] } }, { view: "terms", unlocked: { patterns: ["y", "z"] } }));
    assert.deepEqual(m, { view: "terms", unlocked: { patterns: ["x", "y", "z"] } });
  });
});
