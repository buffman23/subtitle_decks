// Tests for the Spanish pronoun drill (app/static/drills/spanish-pronouns): core.js and its data. Run with: node --test tests/drills/

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import vm from "node:vm";

const context = { window: {} };
vm.createContext(context);
for (const file of ["items.js", "core.js"].map((f) => "../../app/static/drills/spanish-pronouns/" + f)) vm.runInContext(readFileSync(new URL(file, import.meta.url), "utf8"), context);
const { CATEGORIES, ITEMS, PronounCore: C } = context.window;
const byId = (id) => ITEMS.find((e) => e.id === id);

describe("data", () => {
  test("ids are unique and every sentence is complete", () => {
    assert.equal(new Set(ITEMS.map((e) => e.id)).size, ITEMS.length);
    const cats = new Set(CATEGORIES.map((c) => c.id));
    for (const it of ITEMS) {
      assert.ok(cats.has(it.cat), it.id + " category");
      assert.equal(it.text.split("___").length, 2, it.id + " has exactly one ___");
      assert.ok(it.hint && it.en && it.answers.length, it.id);
    }
  });
  test("every category has sentences without vosotros, a rule and a table", () => {
    for (const c of CATEGORIES) {
      assert.ok(c.rule && c.table.length, c.id);
      assert.ok(ITEMS.filter((it) => it.cat === c.id && !it.vos).length >= 8, c.id + " has 8+ sentences");
    }
  });
});

describe("checking", () => {
  test("case, spaces and punctuation don't matter", () => {
    assert.ok(C.check("  La ", byId("d1")).correct);
    assert.ok(C.check("se  lo", byId("x2")).correct);
    assert.ok(C.check("¡Yo!", byId("s13")).correct);
  });
  test("accents matter, and an accent-only mistake is flagged", () => {
    const r = C.check("tu", byId("s2"));
    assert.equal(r.correct, false);
    assert.equal(r.accentOnly, true);
    assert.equal(C.check("mi", byId("o1")).accentOnly, true);
    assert.equal(C.check("tú", byId("p3")).accentOnly, true); // tu = your
    assert.equal(C.check("le", byId("d1")).accentOnly, false);
  });
  test("variants are accepted", () => {
    assert.ok(C.check("le", byId("d9")).correct);
    assert.ok(C.check("nosotras", byId("o12")).correct);
    assert.ok(C.check("ése", byId("e5")).correct);
  });
  test("an empty answer is wrong", () => {
    assert.equal(C.check("", byId("d1")).correct, false);
  });
});

describe("pool and scheduling", () => {
  test("vosotros sentences are left out unless asked for", () => {
    const all = CATEGORIES.map((c) => c.id);
    assert.ok(C.pool(ITEMS, all, false).every((it) => !it.vos));
    assert.ok(C.pool(ITEMS, all, true).some((it) => it.vos));
    assert.ok(C.pool(ITEMS, ["direct"], false).every((it) => it.cat === "direct"));
  });
  test("a wrong answer comes back in a minute, a right one later", () => {
    const p = {};
    C.record(p, "d1", false, 0);
    assert.equal(p.d1.due, C.RETRY);
    C.record(p, "d1", true, 0);
    assert.equal(p.d1.box, 1);
    assert.equal(p.d1.due, C.INTERVALS[1]);
  });
  test("pickNext prefers due sentences and avoids the last one", () => {
    const items = [byId("d1"), byId("d2")];
    const p = {};
    C.record(p, "d2", true, 0);
    assert.equal(C.pickNext(items, p, 1, () => 0).item.id, "d1");
    assert.equal(C.pickNext(items, {}, 0, () => 0, "d1").item.id, "d2");
    assert.equal(C.pickNext([], {}, 0), null);
  });
});
