// The Spanish numbers drill's logic, kept apart from the page so it can be tested: spelling numbers out, making
// questions for each level, checking answers, and the stats. A plain script: in the page it defines
// window.NumbersCore; tests run it in a Node vm context.

(function (root) {
  "use strict";

  var UNITS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
    "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve",
    "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete",
    "veintiocho", "veintinueve"];
  var TENS = { 3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa" };
  var HUNDREDS = { 1: "ciento", 2: "doscientos", 3: "trescientos", 4: "cuatrocientos", 5: "quinientos",
    6: "seiscientos", 7: "setecientos", 8: "ochocientos", 9: "novecientos" };
  var ORDINALS = ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo"];

  function below100(n) {
    if (n < 30) return UNITS[n];
    var t = Math.floor(n / 10), u = n % 10;
    return TENS[t] + (u ? " y " + UNITS[u] : "");
  }
  function below1000(n) {
    if (n === 100) return "cien";
    var h = Math.floor(n / 100), r = n % 100;
    if (!h) return below100(r);
    return HUNDREDS[h] + (r ? " " + below100(r) : "");
  }
  /** Before mil and millones, a final uno becomes un (veintiún mil, ciento un millones). */
  function apocope(words) {
    return words.replace(/veintiuno$/, "veintiún").replace(/(^|\s)uno$/, "$1un");
  }

  /** A whole number 0 – 999 999 999 in words, as said when counting (masculine): 21 000 = veintiún mil. */
  function toWords(n) {
    if (n === 0) return "cero";
    var millions = Math.floor(n / 1e6), thousands = Math.floor(n / 1000) % 1000, rest = n % 1000, parts = [];
    if (millions) parts.push(millions === 1 ? "un millón" : apocope(below1000(millions)) + " millones");
    if (thousands) parts.push(thousands === 1 ? "mil" : apocope(below1000(thousands)) + " mil");
    if (rest) parts.push(below1000(rest));
    return parts.join(" ");
  }

  /** Digits grouped the Spanish way: a space every three digits from five digits up (1000, 21 000). */
  function formatNumber(n) {
    var s = String(n);
    return s.length <= 4 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
  }

  // ---------------------------------------------------------------- questions
  function randInt(random, lo, hi) { return lo + Math.floor(random() * (hi - lo + 1)); }
  function pickOne(random, list) { return list[Math.floor(random() * list.length)]; }

  /** Numbers for each numeric level. Bigger levels lean towards the round and tricky ones learners meet. */
  var GENERATORS = {
    n0: function (r) { return randInt(r, 0, 15); },
    n16: function (r) { return randInt(r, 16, 30); },
    n31: function (r) { return r() < 0.25 ? randInt(r, 3, 9) * 10 : randInt(r, 31, 99); },
    n100: function (r) {
      var x = r();
      if (x < 0.2) return randInt(r, 1, 9) * 100;
      if (x < 0.35) return randInt(r, 101, 199);
      return randInt(r, 100, 999);
    },
    n1000: function (r) {
      var x = r();
      if (x < 0.15) return randInt(r, 1, 9) * 1000;
      if (x < 0.3) return pickOne(r, [21, 31, 41, 51, 61, 71, 81, 91, 101, 201, 501]) * 1000;
      if (x < 0.45) return randInt(r, 1000, 1999);
      if (x < 0.6) return randInt(r, 10, 999) * 1000;
      if (x < 0.75) return randInt(r, 1, 99) * 1000 + randInt(r, 1, 999);
      return randInt(r, 1000, 999999);
    },
    n1e6: function (r) {
      var x = r();
      if (x < 0.25) return randInt(r, 1, 20) * 1e6;
      if (x < 0.45) return pickOne(r, [1, 21, 31, 101]) * 1e6 + randInt(r, 0, 9) * 100000;
      if (x < 0.75) return randInt(r, 1, 999) * 1e6 + randInt(r, 0, 999) * 1000;
      return randInt(r, 1e6, 999999999);
    },
    years: function (r) {
      var x = r();
      if (x < 0.15) return pickOne(r, [1492, 1500, 1605, 1776, 1810, 1898, 1936, 1969, 1989, 1999]);
      if (x < 0.5) return randInt(r, 2000, 2035);
      return randInt(r, 1900, 1999);
    },
  };

  var LEVELS = [
    { id: "n0", name: "0–15", numeric: true },
    { id: "n16", name: "16–30", numeric: true },
    { id: "n31", name: "31–99", numeric: true },
    { id: "n100", name: "100–999", numeric: true },
    { id: "n1000", name: "Thousands", numeric: true },
    { id: "n1e6", name: "Millions", numeric: true },
    { id: "years", name: "Years", numeric: true },
    { id: "ordinals", name: "Ordinals (1st–10th)" },
    { id: "context", name: "In a sentence", writeOnly: true },
  ];

  function numberQuestion(level, num, mode) {
    var w = toWords(num);
    return { level: level, key: "n" + num, number: num, words: w, prompt: formatNumber(num),
      answers: mode === "write" ? [w] : [String(num)] };
  }
  function ordinalQuestion(n, fem, mode) {
    var word = fem ? ORDINALS[n].replace(/o$/, "a") : ORDINALS[n];
    var answers = [word];
    if (n === 7) answers.push(fem ? "sétima" : "sétimo");
    return { level: "ordinals", key: "o" + n + (fem ? "f" : "m"), number: n, words: word,
      prompt: n + (fem ? ".ª" : ".º"), hint: fem ? "feminine (la …)" : "masculine (el …)",
      answers: mode === "write" ? answers : [String(n)] };
  }
  function contextQuestion(item) {
    return { level: "context", key: "c:" + item.id, number: item.n, words: item.answers[0], prompt: formatNumber(item.n),
      sentence: item.text, en: item.en, note: item.note, answers: item.answers };
  }

  /**
   * A question for a level and mode ("write": number → words, "read": words → number, "listen": hear → number).
   * Returns { level, key, prompt, answers, number, words, hint?, sentence?, en?, note? }: `answers` are the
   * accepted typed answers, `words` what is read aloud or shown.
   */
  function makeQuestion(level, mode, random, context) {
    random = random || Math.random;
    if (level === "ordinals") return ordinalQuestion(randInt(random, 1, 10), random() < 0.35, mode);
    if (level === "context") return contextQuestion(pickOne(random, context));
    return numberQuestion(level, GENERATORS[level](random), mode);
  }

  /** Rebuild a missed question from its key, so it can be asked again. Null if the key is no longer valid. */
  function questionFromKey(key, level, mode, context) {
    if (level === "context") {
      var item = context.filter(function (c) { return "c:" + c.id === key; })[0];
      return item ? contextQuestion(item) : null;
    }
    if (level === "ordinals") {
      var m = /^o(\d+)([mf])$/.exec(key);
      return m ? ordinalQuestion(+m[1], m[2] === "f", mode) : null;
    }
    return /^n\d+$/.test(key) ? numberQuestion(level, +key.slice(1), mode) : null;
  }

  // ---------------------------------------------------------------- checking
  function norm(text) {
    return String(text).normalize("NFC").toLowerCase().replace(/[¿?¡!.,;:"()]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
  }
  function bare(text) { return norm(text).normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  function digitsOnly(text) { return String(text).replace(/[^\d]/g, ""); }

  /**
   * Check an answer. Typed numbers ignore spaces, dots and commas (21.000 = 21 000 = 21000). Typed words ignore
   * case and punctuation, but accents count; an accent-only mistake is flagged as accentOnly.
   */
  function check(answer, q, mode) {
    if (mode !== "write") {
      var d = digitsOnly(answer);
      return { correct: d.length > 0 && d === q.answers[0], accentOnly: false, expected: q.answers[0] };
    }
    var a = norm(answer);
    var correct = a.length > 0 && q.answers.some(function (x) { return norm(x) === a; });
    var accentOnly = !correct && a.length > 0 && q.answers.some(function (x) { return bare(x) === bare(a); });
    return { correct: correct, accentOnly: accentOnly, expected: q.answers[0] };
  }

  // ---------------------------------------------------------------- stats and retries
  /** Record an answer in stats[mode][level] = { seen, correct }. Changes `stats`. */
  function record(stats, mode, level, correct) {
    stats[mode] = stats[mode] || {};
    var s = stats[mode][level] || { seen: 0, correct: 0 };
    stats[mode][level] = { seen: s.seen + 1, correct: s.correct + (correct ? 1 : 0) };
    return stats[mode][level];
  }

  /**
   * Missed questions come back: a miss is queued to be asked again 3 questions later, and once more after that
   * when answered right the first time back. `queue` is a list of { key, level, mode, after }.
   */
  function queueMiss(queue, q, mode, count) {
    var existing = queue.filter(function (m) { return m.key === q.key && m.mode === mode; })[0];
    if (existing) existing.after = count + 3;
    else queue.push({ key: q.key, level: q.level, mode: mode, after: count + 3 });
  }
  function dueMiss(queue, mode, levels, count) {
    return queue.filter(function (m) { return m.mode === mode && m.after <= count && levels.indexOf(m.level) >= 0; })[0] || null;
  }
  function clearMiss(queue, key, mode) {
    for (var i = queue.length - 1; i >= 0; i--) if (queue[i].key === key && queue[i].mode === mode) queue.splice(i, 1);
  }

  root.NumbersCore = {
    toWords: toWords, formatNumber: formatNumber, LEVELS: LEVELS, ORDINALS: ORDINALS, GENERATORS: GENERATORS,
    makeQuestion: makeQuestion, questionFromKey: questionFromKey, norm: norm, check: check,
    record: record, queueMiss: queueMiss, dueMiss: dueMiss, clearMiss: clearMiss,
  };
})(typeof window !== "undefined" ? window : globalThis);
