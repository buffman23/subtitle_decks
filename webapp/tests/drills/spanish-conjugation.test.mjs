// Tests for the Spanish conjugation drill (app/static/drills/spanish-conjugation): its data and its engine.
// Run with: node --test tests/drills/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import vm from "node:vm";

const ctx = { URL, window: {} };
vm.createContext(ctx);
for (const f of ["data.js", "engine.js"]) vm.runInContext(readFileSync(new URL("../../app/static/drills/spanish-conjugation/" + f, import.meta.url), "utf8"), ctx);
const E = ctx.window.SpanishConjugationEngine;
const DATA = ctx.window.SPANISH_CONJUGATION;
const plain = (x) => JSON.parse(JSON.stringify(x));
const copy = () => ({ ...plain(DATA), progress: {} });
const verb = (id) => DATA.verbs.find((v) => v.id === id);

describe("data", () => {
  test("every verb has all six persons in each tense it has, and a sentence for each", () => {
    for (const v of DATA.verbs) {
      assert.ok(v.conj.present, v.id + " has a present tense");
      for (const [tense, table] of Object.entries(v.conj)) {
        assert.deepEqual(Object.keys(table), plain(E.PERSONS), `${v.id} ${tense}`);
        for (const p of E.PERSONS) {
          assert.equal(table[p].length, 1);
          assert.ok(table[p][0].trim(), `${v.id} ${tense} ${p}`);
          assert.ok(DATA.sentences.some((s) => s.verbId === v.id && s.tense === tense && s.person === p), `sentence for ${v.id} ${tense} ${p}`);
        }
      }
    }
  });
  test("every sentence has exactly one blank, an English line and a unique id", () => {
    const ids = new Set();
    for (const s of DATA.sentences) {
      assert.equal(s.text.split("___").length, 2, s.id);
      assert.ok(s.english, s.id);
      assert.ok(!ids.has(s.id), s.id);
      ids.add(s.id);
    }
    assert.equal(DATA.verbs.length, 24);
    assert.equal(DATA.sentences.length, 24 * 6 + 13 * 6);
  });
  test("regular verbs are generated correctly", () => {
    assert.deepEqual(Object.values(plain(verb("hablar").conj.present)).flat(), ["hablo", "hablas", "habla", "hablamos", "habláis", "hablan"]);
    assert.deepEqual(Object.values(plain(verb("hablar").conj.preterite)).flat(), ["hablé", "hablaste", "habló", "hablamos", "hablasteis", "hablaron"]);
    assert.deepEqual(Object.values(plain(verb("vivir").conj.present)).flat(), ["vivo", "vives", "vive", "vivimos", "vivís", "viven"]);
    assert.deepEqual(Object.values(plain(verb("comer").conj.preterite)).flat(), ["comí", "comiste", "comió", "comimos", "comisteis", "comieron"]);
  });
});

describe("check", () => {
  test("exact answers, any case, with or without a subject pronoun", () => {
    assert.equal(E.check("tengo", ["tengo"], "yo").correct, true);
    assert.equal(E.check("Tengo", ["tengo"], "yo").correct, true);
    assert.equal(E.check("yo tengo", ["tengo"], "yo").correct, true);
    assert.equal(E.check("ella tiene", ["tiene"], "el").correct, true);
    assert.equal(E.check("tu tiene", ["tiene"], "el").correct, false);
    assert.equal(E.check("me llamo", ["me llamo"], "yo").correct, true);
    assert.equal(E.check("llamo", ["me llamo"], "yo").correct, false);
  });
  test("a missing accent is wrong, unless forgiving", () => {
    const strict = E.check("hablo", ["habló"], "el");
    assert.equal(strict.correct, false);
    assert.equal(strict.accentMissing, true);
    const kind = E.check("hablo", ["habló"], "el", true);
    assert.equal(kind.correct, true);
    assert.equal(kind.accentMissing, true);
    assert.equal(E.check("esta", ["está"], "el", true).correct, true);
  });
  test("a misplaced accent is wrong even when forgiving", () => {
    const r = E.check("hábló", ["habló"], "el", true);
    assert.equal(r.correct, false);
    assert.equal(r.accentWrong, true);
    assert.equal(E.check("se", ["sé"], "yo").correct, false);
  });
});

describe("scheduler", () => {
  const opts = { tense: "present", verbs: [], vosotros: false };
  test("starts with new forms of the first verbs, and skips vosotros by default", () => {
    const q = E.nextQuestion(copy(), opts, 0, () => 0);
    assert.equal(q.kind, "new");
    assert.equal(q.verb.id, "ser");
    assert.equal(q.total, 24 * 5);
    assert.ok(!E.cells(copy(), opts).some((c) => c.person === "vosotros"));
    assert.ok(E.cells(copy(), { ...opts, vosotros: true }).some((c) => c.person === "vosotros"));
  });
  test("stops bringing in new forms while too many are in learning", () => {
    const d = copy();
    let now = 0;
    for (let i = 0; i < E.LEARNING_LIMIT; i++) {
      const q = E.nextQuestion(d, opts, now, () => 0.99);
      assert.equal(q.kind, "new");
      E.recordAnswer(d, q.sentence.id, "wrong", now); // box 0, due in a minute
    }
    now += E.RETRY;
    const q = E.nextQuestion(d, opts, now, () => 0.99);
    assert.equal(q.kind, "review");
  });
  test("a right answer moves a form up a box; a wrong one sends it back", () => {
    const d = copy();
    const r = E.recordAnswer(d, "tener-present-yo", "tengo", 0);
    assert.equal(r.correct, true);
    assert.equal(r.box, 1);
    assert.equal(d.progress["tener|present|yo"].due, E.INTERVALS[1]);
    const w = E.recordAnswer(d, "tener-present-yo", "teno", 1);
    assert.equal(w.box, 0);
    assert.equal(w.expected, "tengo");
  });
  test("filters by verb and tense", () => {
    const q = E.nextQuestion(copy(), { tense: "preterite", verbs: ["hacer"], vosotros: false }, 0, Math.random);
    assert.equal(q.verb.id, "hacer");
    assert.equal(q.sentence.tense, "preterite");
    assert.equal(E.nextQuestion(copy(), { tense: "preterite", verbs: ["salir"] }, 0, Math.random), null);
  });
  test("practice when everything is learned and nothing is due", () => {
    const d = copy();
    for (const c of E.cells(d, { tense: "present", verbs: ["ser"] })) d.progress[c.key] = { box: 3, due: 1e12, seen: 2, correct: 2 };
    assert.equal(E.nextQuestion(d, { tense: "present", verbs: ["ser"] }, 0, Math.random).kind, "practice");
  });
});

describe("handle", () => {
  test("/api/next and /api/answer round trip", () => {
    const d = copy();
    const { question } = E.handle(d, "/api/next?tense=present&verbs=ir", null, 0, () => 0);
    assert.equal(question.verb.lemma, "ir");
    assert.ok(question.before !== undefined && question.after !== undefined);
    const form = verb("ir").conj.present[question.person][0];
    const r = E.handle(d, "/api/answer", { sentenceId: question.sentenceId, answer: form }, 0);
    assert.equal(r.correct, true);
    assert.equal(r.table.length, 6);
  });
  test("saved content adds verbs and replaces built-in ones with the same id", () => {
    const combined = E.combine(plain(DATA), {
      verbs: [{ id: "ser", lemma: "ser", gloss: "changed", conj: plain(verb("ser").conj) }, { id: "nuevo", lemma: "nuevo", gloss: "", conj: {} }],
    });
    assert.equal(combined.verbs.length, 25);
    assert.equal(combined.verbs.find((v) => v.id === "ser").gloss, "changed");
    assert.equal(combined.sentences.length, DATA.sentences.length);
  });
});
