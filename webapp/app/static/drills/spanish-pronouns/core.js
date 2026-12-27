// The drill's logic, kept apart from the page so it can be tested: checking a typed answer and picking the next
// sentence from the learner's progress (Leitner boxes 0–5). A plain script: in the page it defines
// window.PronounCore; tests run it in a Node vm context.

(function (root) {
  "use strict";

  /** Comparison key: lower case, no surrounding punctuation, single spaces. Accents are kept. */
  function norm(text) {
    return String(text).normalize("NFC").toLowerCase()
      .replace(/[¿?¡!.,;:"“”«»()]/g, " ")
      .replace(/\s+/g, " ").trim();
  }

  /** The same key with accents (and ü, ñ) stripped: used only to spot an accent-only mistake. */
  function bare(text) {
    return norm(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /**
   * Check an answer against a sentence. Returns { correct, accentOnly, expected }: accentOnly is true when the
   * answer is wrong only in its accents (tu for tú, mi for mí), which matters in Spanish, so it counts as wrong.
   */
  function check(answer, item) {
    var a = norm(answer);
    var correct = a.length > 0 && item.answers.some(function (x) { return norm(x) === a; });
    var accentOnly = !correct && a.length > 0 && item.answers.some(function (x) { return bare(x) === bare(a); });
    return { correct: correct, accentOnly: accentOnly, expected: item.answers[0] };
  }

  /** The sentence with the answer in place of ___. */
  function filled(item, answer) {
    return item.text.replace("___", answer == null ? item.answers[0] : answer);
  }

  /** The sentences to drill: in the chosen categories, without vosotros ones unless `vos` is on. */
  function pool(items, cats, vos) {
    return items.filter(function (it) { return cats.indexOf(it.cat) >= 0 && (vos || !it.vos); });
  }

  var MINUTE = 60000, DAY = 24 * 60 * MINUTE;
  var INTERVALS = [0, 10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var RETRY = MINUTE;

  function fresh() { return { box: 0, due: 0, seen: 0, correct: 0 }; }
  function progressOf(progress, id) { return progress[id] || fresh(); }

  /** Record an answer. Changes `progress` and returns the sentence's new record. */
  function record(progress, id, correct, now) {
    var p = Object.assign(fresh(), progress[id]);
    p.seen += 1;
    if (correct) {
      p.correct += 1;
      p.box = Math.min(INTERVALS.length - 1, p.box + 1);
      p.due = now + INTERVALS[p.box];
    } else {
      p.box = 0;
      p.due = now + RETRY;
    }
    progress[id] = p;
    return p;
  }

  /**
   * The next sentence: due ones first (lowest box, then random), not the one just asked; with nothing due, the
   * ones answered worst. Returns { item, practice, due } or null for an empty pool.
   */
  function pickNext(items, progress, now, random, avoidId) {
    random = random || Math.random;
    if (!items.length) return null;
    var p = items.length > 1 ? items.filter(function (e) { return e.id !== avoidId; }) : items;
    var due = p.filter(function (e) { return progressOf(progress, e.id).due <= now; });
    var practice = false, candidates;
    if (due.length) {
      var lowest = Math.min.apply(null, due.map(function (e) { return progressOf(progress, e.id).box; }));
      candidates = due.filter(function (e) { return progressOf(progress, e.id).box === lowest; });
    } else {
      practice = true;
      var acc = function (e) { var r = progressOf(progress, e.id); return r.seen ? r.correct / r.seen : 0; };
      var ranked = p.slice().sort(function (a, b) {
        return acc(a) - acc(b) || progressOf(progress, a.id).box - progressOf(progress, b.id).box;
      });
      candidates = ranked.slice(0, Math.max(3, Math.ceil(ranked.length / 5)));
    }
    var dueCount = items.filter(function (e) { return progressOf(progress, e.id).due <= now; }).length;
    return { item: candidates[Math.floor(random() * candidates.length)], practice: practice, due: dueCount };
  }

  /** Per-category totals: { cat: { items, seen, correct, avgBox } } over the given items. */
  function summary(items, progress) {
    var out = {};
    items.forEach(function (it) {
      var s = out[it.cat] || (out[it.cat] = { items: 0, seen: 0, correct: 0, boxSum: 0 });
      var r = progressOf(progress, it.id);
      s.items += 1; s.seen += r.seen; s.correct += r.correct; s.boxSum += r.box;
    });
    Object.keys(out).forEach(function (k) { out[k].avgBox = out[k].boxSum / out[k].items; delete out[k].boxSum; });
    return out;
  }

  root.PronounCore = {
    norm: norm, bare: bare, check: check, filled: filled, pool: pool,
    record: record, progressOf: progressOf, pickNext: pickNext, summary: summary,
    INTERVALS: INTERVALS, RETRY: RETRY,
  };
})(typeof window !== "undefined" ? window : globalThis);
