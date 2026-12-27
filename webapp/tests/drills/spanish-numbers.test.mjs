// Tests for the Spanish numbers drill (app/static/drills/spanish-numbers): core.js and its data. Run with: node --test tests/drills/

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import vm from "node:vm";

const context = { window: {} };
vm.createContext(context);
for (const file of ["data.js", "core.js"].map((f) => "../../app/static/drills/spanish-numbers/" + f)) vm.runInContext(readFileSync(new URL(file, import.meta.url), "utf8"), context);
const { NUMBER_CONTEXT, NUMBER_REFERENCE, NumbersCore: C } = context.window;
const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

describe("toWords", () => {
  const cases = {
    0: "cero", 1: "uno", 15: "quince", 16: "dieciséis", 21: "veintiuno", 22: "veintidós", 26: "veintiséis", 30: "treinta",
    31: "treinta y uno", 99: "noventa y nueve", 100: "cien", 101: "ciento uno", 200: "doscientos", 500: "quinientos",
    700: "setecientos", 900: "novecientos", 1000: "mil", 1001: "mil uno", 2000: "dos mil", 21000: "veintiún mil",
    31000: "treinta y un mil", 100000: "cien mil", 101000: "ciento un mil", 1000000: "un millón", 2000000: "dos millones",
    1500000: "un millón quinientos mil", 21000000: "veintiún millones", 1998: "mil novecientos noventa y ocho",
    2025: "dos mil veinticinco",
  };
  for (const [n, words] of Object.entries(cases)) test(`${n} = ${words}`, () => assert.equal(C.toWords(+n), words));
  test("big numbers group with a space from five digits up", () => {
    assert.equal(C.formatNumber(1000), "1000");
    assert.equal(C.formatNumber(21000), "21\u202f000");
    assert.equal(C.formatNumber(1000000), "1\u202f000\u202f000");
  });
});

describe("questions", () => {
  test("every numeric level stays in its range", () => {
    const ranges = { n0: [0, 15], n16: [16, 30], n31: [30, 99], n100: [100, 999], n1000: [1000, 999999], n1e6: [1e6, 999999999], years: [1400, 2035] };
    for (const [level, [lo, hi]] of Object.entries(ranges)) {
      for (let i = 0; i < 300; i++) {
        const q = C.makeQuestion(level, "write", Math.random, NUMBER_CONTEXT);
        assert.ok(q.number >= lo && q.number <= hi, `${level}: ${q.number}`);
        assert.equal(q.answers[0], C.toWords(q.number));
      }
    }
  });
  test("read and listen expect digits", () => {
    const q = C.makeQuestion("n16", "read", seq(0.3), NUMBER_CONTEXT);
    assert.equal(q.answers[0], String(q.number));
  });
  test("ordinals: masculine and feminine, and séptimo also as sétimo", () => {
    const q = C.questionFromKey("o7f", "ordinals", "write", NUMBER_CONTEXT);
    assert.deepEqual([...q.answers], ["séptima", "sétima"]);
    assert.equal(C.questionFromKey("o3m", "ordinals", "write", NUMBER_CONTEXT).answers[0], "tercero");
    assert.equal(C.questionFromKey("o3m", "ordinals", "read", NUMBER_CONTEXT).answers[0], "3");
  });
  test("a missed question can be rebuilt from its key", () => {
    for (const level of ["n100", "ordinals", "context"]) {
      const q = C.makeQuestion(level, "write", Math.random, NUMBER_CONTEXT);
      assert.deepEqual(C.questionFromKey(q.key, level, "write", NUMBER_CONTEXT), q);
    }
    assert.equal(C.questionFromKey("c:gone", "context", "write", NUMBER_CONTEXT), null);
  });
});

describe("checking", () => {
  const q = (n, mode) => C.questionFromKey("n" + n, "n1000", mode, NUMBER_CONTEXT);
  test("typed digits ignore spaces, dots and commas", () => {
    assert.ok(C.check("21.000", q(21000, "read"), "read").correct);
    assert.ok(C.check("21 000", q(21000, "listen"), "listen").correct);
    assert.equal(C.check("2100", q(21000, "read"), "read").correct, false);
  });
  test("words ignore case and hyphens; accents count", () => {
    assert.ok(C.check("Veintiún Mil", q(21000, "write"), "write").correct);
    const r = C.check("veintiun mil", q(21000, "write"), "write");
    assert.equal(r.correct, false);
    assert.equal(r.accentOnly, true);
  });
  test("context sentences accept their variants", () => {
    const c2 = C.questionFromKey("c:c2", "context", "write", NUMBER_CONTEXT);
    assert.ok(C.check("veintiún", c2, "write").correct);
    assert.ok(C.check("veintiuna", c2, "write").correct);
  });
});

describe("data", () => {
  test("context sentences are complete, with unique ids and one blank", () => {
    assert.equal(new Set(NUMBER_CONTEXT.map((c) => c.id)).size, NUMBER_CONTEXT.length);
    for (const c of NUMBER_CONTEXT) {
      assert.equal(c.text.split("___").length, 2, c.id);
      assert.ok(c.en && c.answers.length && Number.isInteger(c.n), c.id);
    }
  });
  test("reference rows spell numbers the same way as toWords", () => {
    for (const sec of NUMBER_REFERENCE) {
      if (sec.title === "Ordinals") continue;
      for (const [n, words] of sec.rows) assert.equal(words.split(" / ")[0], C.toWords(n), `${sec.title}: ${n}`);
    }
  });
});

describe("stats and retries", () => {
  test("a miss comes back three questions later and clears when answered", () => {
    const queue = [];
    const q = C.questionFromKey("n42", "n31", "write", NUMBER_CONTEXT);
    C.queueMiss(queue, q, "write", 10);
    assert.equal(C.dueMiss(queue, "write", ["n31"], 12), null);
    assert.equal(C.dueMiss(queue, "write", ["n31"], 13).key, "n42");
    assert.equal(C.dueMiss(queue, "read", ["n31"], 13), null);
    C.clearMiss(queue, "n42", "write");
    assert.equal(queue.length, 0);
  });
  test("record counts per mode and level", () => {
    const stats = {};
    C.record(stats, "write", "n0", true);
    C.record(stats, "write", "n0", false);
    assert.deepEqual({ ...stats.write.n0 }, { seen: 2, correct: 1 });
  });
});
