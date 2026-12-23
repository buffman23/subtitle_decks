// Tests for the pattern drill (app/static/drills/patterns): core.js and its data. Run with: node --test tests/drills/

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import vm from "node:vm";

const context = { window: {} };
vm.createContext(context);
for (const file of ["patterns.js", "roots.js", "terms.js", "core.js"].map((f) => "../../app/static/drills/patterns/" + f)) vm.runInContext(readFileSync(new URL(file, import.meta.url), "utf8"), context);
const { PATTERNS, ROOTS, TERMS, PatternCore: C } = context.window;
const byId = (id) => PATTERNS.find((e) => e.id === id);
const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

describe("data", () => {
  test("has all 46 entries: 13 verb forms, 33 noun and adjective patterns", () => {
    assert.equal(PATTERNS.length, 46);
    assert.equal(PATTERNS.filter((e) => e.kind === "verb").length, 13);
    assert.equal(PATTERNS.filter((e) => e.kind === "noun").length, 33);
  });
  test("every entry is complete and ids are unique", () => {
    assert.equal(new Set(PATTERNS.map((e) => e.id)).size, PATTERNS.length);
    for (const e of PATTERNS) {
      assert.ok(e.patterns.length && e.label && e.definition && e.examples, e.id);
    }
  });
});

describe("norm and checking", () => {
  test("sukun is optional", () => {
    assert.equal(C.norm("مَفْعَل"), C.norm("مَفعَل"));
  });
  test("shadda before or after its vowel is the same", () => {
    assert.equal(C.norm("فَعَّل"), C.norm("فَعَّل".replace("\u064E\u0651", "\u0651\u064E")));
  });
  test("alef spellings count as one", () => {
    assert.equal(C.norm("أَفْعَل"), C.norm("اَفْعَل"));
    assert.equal(C.norm("إِفْعال"), C.norm("اِفْعال"));
  });
  test("vowels on long letters and before ة are optional", () => {
    assert.equal(C.norm("فَعِيل"), C.norm("فَعيل"));
    assert.equal(C.norm("مَفْعُول"), C.norm("مَفعول"));
    assert.equal(C.norm("فَعَالة"), C.norm("فَعالة"));
  });
  test("every form must be there, in any order, with spaces or commas between", () => {
    const inst = byId("noun-instrument-noun"); // مِفْعَل · مِفْعال · مِفْعَلة
    assert.equal(C.checkTyped("مِفْعَل، مِفْعال، مِفْعَلة", inst, PATTERNS).correct, true);
    assert.equal(C.checkTyped("مِفْعَلة مِفْعَل مِفْعال", inst, PATTERNS).correct, true);
    assert.equal(C.checkTyped("مِفْعَل,مِفْعال ; مِفْعَلة", inst, PATTERNS).correct, true);
    assert.equal(C.checkTyped("مِفْعَل · مِفْعال / مِفْعَلة", inst, PATTERNS).correct, true);
    assert.equal(C.checkTyped("مِفْعَل مِفْعال مِفْعال مِفْعَلة", inst, PATTERNS).correct, true); // a repeat counts once
  });
  test("a missing form, an extra wrong one, or a missing vowel is wrong, and says which", () => {
    const inst = byId("noun-instrument-noun");
    const missing = C.checkTyped("مِفْعَل، مِفْعال", inst, PATTERNS);
    assert.equal(missing.correct, false);
    assert.deepEqual([...missing.missing], ["مِفْعَلة"]);
    const extra = C.checkTyped("مَفْعَل، مِفْعَل، مِفْعال، مِفْعَلة", inst, PATTERNS); // مَفْعَل is the place noun
    assert.equal(extra.correct, false);
    assert.deepEqual([...extra.typed].map((m) => m.ok), [false, true, true, true]);
    assert.equal(C.checkTyped("مفعل مفعال مفعلة", inst, PATTERNS).correct, false); // vowels still count
    assert.equal(C.checkTyped("", inst, PATTERNS).correct, false);
  });
  test("all of an entry's own forms are a right answer, for every entry", () => {
    for (const e of PATTERNS) assert.ok(C.checkTyped(e.patterns.join("، "), e, PATTERNS).correct, e.id);
    for (const e of PATTERNS) assert.ok(C.checkTyped(C.requiredForms(e).join(" "), e, PATTERNS).correct, `${e.id}: required forms`);
    for (const e of PATTERNS.filter((x) => C.requiredForms(x).length > 1))
      assert.equal(C.checkTyped(e.patterns[0], e, PATTERNS).correct, false, `${e.id}: one form isn't enough`);
  });
  test("feminine variants are optional: فاعِل alone is right, and so is فاعِل فاعِلة", () => {
    const ap = byId("noun-active-participle");
    assert.ok(C.checkTyped("فاعِل", ap, PATTERNS).correct);
    assert.ok(C.checkTyped("فاعِل، فاعِلة", ap, PATTERNS).correct);
    assert.ok(!C.checkTyped("فاعِلة", ap, PATTERNS).correct); // the feminine alone isn't enough
  });
  test("Egyptian variants are optional: the MSA forms alone are right, and so are both together", () => {
    const f2 = byId("noun-form-ii-participle");
    assert.deepEqual([...C.requiredForms(f2)], ["مُفَعِّل", "مُفَعَّل"]);
    assert.ok(C.checkTyped("مُفَعِّل مُفَعَّل", f2, PATTERNS).correct);
    assert.ok(C.checkTyped("مُفَعِّل مُفَعَّل مِفَعِّل مِفَعَّل", f2, PATTERNS).correct);
    assert.ok(C.checkTyped("مُفَعِّل مُفَعَّل مِفَعِّل", f2, PATTERNS).correct); // some of the optional ones is fine too
    assert.ok(!C.checkTyped("مِفَعِّل مِفَعَّل", f2, PATTERNS).correct); // the Egyptian forms alone aren't enough
  });
  test("every Egyptian variant is one of its entry's patterns, beside at least one required form", () => {
    for (const e of PATTERNS) {
      for (const f of e.egyptian || []) assert.ok(e.patterns.includes(f), `${e.id}: ${f}`);
      assert.ok(C.requiredForms(e).length > 0, `${e.id}: nothing left to type`);
    }
    // Patterns that only exist in Egyptian are still asked for.
    assert.equal(C.requiredForms(byId("verb-egyptian-passive-form-i")).length, 1);
    assert.equal(C.requiredForms(byId("noun-egyptian-adjective")).length, 2);
  });
  test("a ـة form that is its own pattern is not optional", () => {
    const place = byId("noun-place-noun"); // مَفْعَلة (مَدْرَسة) is a place pattern, not a feminine
    assert.ok(!C.checkTyped("مَفْعَل مَفْعِل", place, PATTERNS).correct);
    assert.ok(!C.checkTyped("مِفْعَل مِفْعال", byId("noun-instrument-noun"), PATTERNS).correct);
  });
  test("the headline never says every form is right on a wrong answer", () => {
    const say = (answer, id) => C.verdictText(C.checkTyped(answer, byId(id), PATTERNS));
    const f2 = "noun-form-ii-participle"; // مُفَعِّل · مُفَعَّل
    assert.equal(say("مُفَعِّل مُفَعِّلة", f2), "✗ 1 of 2 right."); // the optional feminine isn't counted
    assert.equal(say("مُفَعِّل مِفَعِّل", f2), "✗ 1 of 2 right."); // nor is the optional Egyptian form
    assert.equal(say("مُفَعِّل مُفَعَّل", f2), "✓ All 2 right.");
    assert.equal(say("مُفَعِّل مُفَعَّل مُفَعِّلة مِفَعِّل", f2), "✓ All 2 right.");
    assert.equal(say("مُفَعِّل مُفَعَّل فاعِل", f2), "✗ You got all 2 forms, but also wrote 1 that doesn't belong.");
    assert.equal(say("فَعِيل", "noun-quality-adjective"), "✓ Right.");
    assert.equal(say("فاعِلة", "noun-active-participle"), "✗ 0 of 1 right.");
    assert.equal(say("فاعِل", "noun-active-participle"), "✓ Right.");
  });
  test("every feminine variant is one of its entry's patterns and ends in ة", () => {
    for (const e of PATTERNS)
      for (const f of e.feminine || []) {
        assert.ok(e.patterns.includes(f), `${e.id}: ${f}`);
        assert.ok(f.endsWith("ة"), `${e.id}: ${f}`);
        assert.ok(e.patterns.includes(f.slice(0, -1)), `${e.id}: ${f} has no masculine beside it`);
      }
  });
  test("entries with the same label accept each other's full set", () => {
    const [a, b] = PATTERNS.filter((e) => e.label === "quality noun");
    const r = C.checkTyped(b.patterns.join(" "), a, PATTERNS);
    assert.ok(r.correct);
    assert.deepEqual([...r.expected], [...b.patterns]);
    assert.deepEqual([...C.checkTyped("x", a, PATTERNS).accepted].sort(), [...a.patterns, ...b.patterns].sort());
  });
  test("Form V needs تَفَعَّل; the Egyptian اِتْفَعَّل is optional", () => {
    const v = byId("verb-form-v");
    assert.ok(C.checkTyped("تَفَعَّل", v, PATTERNS).correct);
    assert.ok(C.checkTyped("تَفَعَّل اِتْفَعَّل", v, PATTERNS).correct);
    assert.ok(!C.checkTyped("اِتْفَعَّل", v, PATTERNS).correct);
  });
});

describe("multiple choice", () => {
  test("four options, the right one included, all of the same kind", () => {
    for (const e of PATTERNS) {
      const options = C.choices(e, e.patterns[0], PATTERNS, Math.random);
      assert.equal(options.length, 4, e.id);
      assert.ok(options.includes(e));
      assert.ok(options.every((o) => o.kind === e.kind));
    }
  });
  test("no wrong option repeats the right definition or label, or also lists the shown pattern", () => {
    for (let round = 0; round < 20; round++)
      for (const e of PATTERNS)
        for (const shown of e.patterns) {
          for (const o of C.choices(e, shown, PATTERNS, Math.random)) {
            if (o === e) continue;
            assert.notEqual(o.definition, e.definition);
            assert.notEqual(o.label, e.label);
            assert.ok(!o.patterns.some((p) => C.norm(p) === C.norm(shown)), `${e.id} / ${o.id} both list ${shown}`);
          }
        }
  });
});

describe("scheduling", () => {
  test("right moves up a box, wrong goes back to 0 and is due again soon", () => {
    const progress = {};
    C.record(progress, "type", "verb-form-i", true, 1000);
    assert.equal(C.progressOf(progress, "type", "verb-form-i").box, 1);
    assert.equal(C.progressOf(progress, "type", "verb-form-i").due, 1000 + C.INTERVALS[1]);
    C.record(progress, "type", "verb-form-i", false, 2000);
    const p = C.progressOf(progress, "type", "verb-form-i");
    assert.deepEqual([p.box, p.due, p.seen, p.correct], [0, 2000 + C.RETRY, 2, 1]);
    assert.equal(C.progressOf(progress, "choose", "verb-form-i").seen, 0); // the drills are tracked apart
  });
  test("due entries in the lowest box come first, and the last one isn't repeated", () => {
    const entries = PATTERNS.slice(0, 3);
    const progress = { type: { [entries[0].id]: { box: 2, due: 0, seen: 2, correct: 2 }, [entries[1].id]: { box: 0, due: 0, seen: 1, correct: 0 }, [entries[2].id]: { box: 0, due: 9e15, seen: 1, correct: 0 } } };
    assert.equal(C.pickNext(entries, progress, "type", 1000, Math.random).entry, entries[1]);
    assert.equal(C.pickNext(entries, progress, "type", 1000, Math.random, entries[1].id).entry, entries[0]);
  });
  test("with nothing due it practises the weakest", () => {
    const entries = PATTERNS.slice(0, 3);
    const progress = { choose: Object.fromEntries(entries.map((e, i) => [e.id, { box: 3, due: 9e15, seen: 4, correct: i === 2 ? 1 : 4 }])) };
    const next = C.pickNext(entries, progress, "choose", 1000, seq(0));
    assert.equal(next.practice, true);
    assert.equal(next.entry, entries[2]);
  });
});

describe("root families", () => {
  test("ids are unique and every root has 4 to 6 words", () => {
    assert.equal(new Set(ROOTS.map((r) => r.id)).size, ROOTS.length);
    assert.ok(ROOTS.length >= 20);
    for (const r of ROOTS) assert.ok(r.words.length >= 4 && r.words.length <= 6, r.id);
  });
  test("within a root, no two words or meanings are the same (so every pair has one answer)", () => {
    for (const r of ROOTS) {
      assert.equal(new Set(r.words.map((w) => C.norm(w.ar))).size, r.words.length, r.id);
      assert.equal(new Set(r.words.map((w) => w.en.toLowerCase().trim())).size, r.words.length, r.id);
    }
  });
  test("every word is vowelled and has a pattern", () => {
    for (const r of ROOTS)
      for (const w of r.words) {
        assert.match(w.ar, /[\u064B-\u0652]/, `${r.id}: ${w.ar} has no diacritics`);
        assert.ok(w.en && w.pattern, `${r.id}: ${w.ar}`);
        assert.match(w.pattern, /[\u064B-\u0652]/, `${r.id}: pattern ${w.pattern}`);
      }
  });
  test("the root families are scheduled like the other drills", () => {
    const progress = {};
    C.record(progress, "match", ROOTS[0].id, false, 1000);
    const next = C.pickNext(ROOTS, progress, "match", 1000, Math.random, ROOTS[0].id);
    assert.notEqual(next.entry, ROOTS[0]);
  });
});

describe("unlocking", () => {
  const ids = (a) => Array.from(a, (x) => (typeof x === "string" ? x : x.id)); // plain arrays: the core runs in a vm
  const ORDERED = C.inOrder(PATTERNS, context.window.PATTERN_ORDER);
  test("the learning order names every pattern exactly once and starts with the basics", () => {
    const order = context.window.PATTERN_ORDER;
    assert.equal(new Set(order).size, order.length);
    assert.deepEqual(ids(order).sort(), ids(PATTERNS).sort());
    assert.equal(ORDERED[0].id, "noun-active-participle");
    assert.equal(ORDERED[1].id, "verb-form-i");
  });
  test("a fresh start unlocks only the first few", () => {
    const unlocked = [];
    C.ensureStarted(ORDERED, unlocked, 4);
    assert.deepEqual(ids(unlocked), ids(ORDERED.slice(0, 4)));
    assert.deepEqual(ids(C.ensureStarted(ORDERED, unlocked, 4)), []); // already started: nothing more
  });
  test("more unlock only once every pattern being learned was last answered right", () => {
    const unlocked = [];
    C.ensureStarted(ORDERED, unlocked, 2);
    const set = C.learning(ORDERED, unlocked);
    const progress = {};
    assert.equal(C.readyForMore(set, progress, "type"), false); // nothing answered
    C.record(progress, "type", set[0].id, true, 1);
    assert.equal(C.readyForMore(set, progress, "type"), false); // one still unanswered
    C.record(progress, "type", set[1].id, false, 1);
    assert.equal(C.readyForMore(set, progress, "type"), false); // one wrong
    C.record(progress, "type", set[1].id, true, 2);
    assert.equal(C.readyForMore(set, progress, "type"), true);
    assert.equal(C.readyForMore(set, progress, "choose"), false); // each drill counts on its own
    const added = C.unlockNext(ORDERED, unlocked, 2);
    assert.deepEqual(ids(added), [ORDERED[2].id, ORDERED[3].id]);
  });
  test("unlocking past the end adds nothing", () => {
    const unlocked = ORDERED.map((e) => e.id);
    assert.deepEqual(ids(C.unlockNext(ORDERED, unlocked, 2)), []);
  });
});

describe("grammar terms", () => {
  test("ids, Arabic and meanings are unique, so every question has one right answer", () => {
    assert.ok(TERMS.length >= 40);
    for (const key of ["id", "ar", "en"]) assert.equal(new Set(TERMS.map((t) => t[key])).size, TERMS.length, key);
  });
  test("every term is vowelled and has a name, a meaning, an explanation and a group", () => {
    for (const t of TERMS) {
      assert.match(t.ar, /[\u064B-\u0652]/, `${t.id}: ${t.ar} has no diacritics`);
      assert.ok(t.name && t.en && t.explain && t.group, t.id);
    }
    assert.ok(TERMS.some((t) => t.id === "masdar"));
  });
  test("choices: the term plus 3 others, near misses from its own group first", () => {
    for (const t of TERMS) {
      const opts = C.termChoices(t, TERMS, Math.random);
      assert.equal(opts.length, 4, t.id);
      assert.equal(opts.filter((o) => o === t).length, 1, t.id);
      assert.equal(new Set(opts.map((o) => o.en)).size, 4, t.id);
      const sameGroup = TERMS.filter((o) => o !== t && o.group === t.group).length;
      assert.equal(opts.filter((o) => o !== t && o.group === t.group).length, Math.min(3, sameGroup), t.id);
    }
  });
});
