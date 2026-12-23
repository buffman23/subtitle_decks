// The drill's logic, kept apart from the page so it can be tested: checking a typed pattern, choosing the
// multiple-choice options, and picking the next question from the learner's progress (Leitner boxes 0–5).
// A plain script: in the page it defines window.PatternCore; tests run it in a Node vm context.

(function (root) {
  "use strict";

  /**
   * The comparison key for a typed pattern. Sukun is optional, and so is a short vowel written on a long letter
   * (ـَا ـُو ـِي) or before ة; every other short vowel and shadda must be there. Also: the four alef spellings
   * count as one, and a vowel typed before or after shadda is the same.
   */
  function norm(text) {
    var s = String(text).normalize("NFC");
    s = s.replace(/[\u0640\u0652\s\u2011\-]/g, "").replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627");
    s = s.replace(/([\u064B-\u0650])\u0651/g, "\u0651$1");
    s = s.replace(/[\u064B-\u0650](?=[\u0627\u0629])/g, "").replace(/\u0650(?=\u064A)/g, "").replace(/\u064F(?=\u0648)/g, "");
    return s;
  }

  /** Entries that a typed answer may match for this prompt: the entry, and any of the same kind with the same label. */
  function acceptedEntries(entry, all) {
    return all.filter(function (e) { return e === entry || (e.kind === entry.kind && e.label === entry.label); });
  }

  /** The separate patterns in a typed answer: split on spaces, commas (, ، ; ؛), · and /. */
  function splitAnswer(answer) {
    return String(answer).split(/[\s,\u060C;\u061B\u00B7\/]+/).filter(Boolean);
  }

  /**
   * The forms an answer must list: every pattern except the feminine variants (فاعِلة beside فاعِل) and the
   * Egyptian variants of an MSA form (مِفَعِّل beside مُفَعِّل).
   */
  function requiredForms(entry) {
    var optional = (entry.feminine || []).concat(entry.egyptian || []);
    return entry.patterns.filter(function (p) { return optional.indexOf(p) < 0; });
  }

  /**
   * Check a typed answer against a definition prompt: it must list every required form of the pattern (any
   * order; feminine and Egyptian variants may be added or left out), and nothing else. Another entry of the same kind with the same label counts too, if all its forms are given.
   * Returns which typed forms were right, which forms were missed, and every accepted form.
   */
  function checkTyped(answer, entry, all) {
    var typed = [];
    splitAnswer(answer).forEach(function (t) {
      if (!typed.some(function (x) { return norm(x) === norm(t); })) typed.push(t); // the same form twice counts once
    });
    var entries = acceptedEntries(entry, all);
    // Mark the answer against the entry it matches best (the prompt's own entry on a tie).
    var best = null;
    entries.forEach(function (e) {
      var keys = e.patterns.map(norm);
      var hits = typed.filter(function (t) { return keys.indexOf(norm(t)) >= 0; }).length;
      var score = hits * 2 - (e === entry ? 0 : 1);
      if (!best || score > best.score) best = { entry: e, keys: keys, score: score };
    });
    var marks = typed.map(function (t) { return { text: t, ok: best.keys.indexOf(norm(t)) >= 0 }; });
    var missing = requiredForms(best.entry).filter(function (p) {
      return !typed.some(function (t) { return norm(t) === norm(p); });
    });
    var correct = typed.length > 0 && missing.length === 0 && marks.every(function (m) { return m.ok; });
    var accepted = [];
    entries.forEach(function (e) { e.patterns.forEach(function (p) { if (accepted.indexOf(p) < 0) accepted.push(p); }); });
    return {
      correct: correct,
      accepted: accepted,
      expected: requiredForms(best.entry),
      optional: best.entry.feminine || [],
      egyptian: best.entry.egyptian || [],
      typed: marks,
      missing: missing,
    };
  }

  /**
   * The headline for a checkTyped result. Only required forms count toward the score: an optional feminine or
   * Egyptian form isn't one of them, and when every form is there but the answer is still wrong, it says what was wrong.
   */
  function verdictText(result) {
    var total = result.expected.length;
    if (result.correct) return total === 1 ? "✓ Right." : "✓ All " + total + " right.";
    var found = total - result.missing.length;
    if (found < total) return "✗ " + found + " of " + total + " right.";
    var extra = result.typed.filter(function (m) { return !m.ok; }).length;
    return "✗ " + (total === 1 ? "You got the form" : "You got all " + total + " forms") + ", but also wrote " +
      extra + " that " + (extra === 1 ? "doesn't" : "don't") + " belong.";
  }

  function hasPattern(entry, pattern) {
    var key = norm(pattern);
    return entry.patterns.some(function (p) { return norm(p) === key; });
  }

  function shuffle(items, random) {
    var a = items.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /**
   * Four options for "which definition is this pattern?": the right entry and three others of the same kind that
   * can't also be right (none lists the shown pattern, none shares the right one's label or definition).
   */
  function choices(entry, shownPattern, all, random) {
    random = random || Math.random;
    var wrong = all.filter(function (e) {
      return e !== entry && e.kind === entry.kind && e.label !== entry.label && e.definition !== entry.definition && !hasPattern(e, shownPattern);
    });
    return shuffle([entry].concat(shuffle(wrong, random).slice(0, 3)), random);
  }

  /** Four choices for a grammar term: the term and 3 others, from its own group first (near misses). */
  function termChoices(term, all, random) {
    random = random || Math.random;
    var others = all.filter(function (t) { return t !== term && t.en !== term.en && t.ar !== term.ar; });
    var same = shuffle(others.filter(function (t) { return t.group === term.group; }), random);
    var rest = shuffle(others.filter(function (t) { return t.group !== term.group; }), random);
    return shuffle([term].concat(same.concat(rest).slice(0, 3)), random);
  }

  var MINUTE = 60000, DAY = 24 * 60 * MINUTE;
  var INTERVALS = [0, 10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var RETRY = MINUTE;

  function fresh() { return { box: 0, due: 0, seen: 0, correct: 0 }; }

  /** The progress record for one entry in one drill ("type" or "choose"). */
  function progressOf(progress, mode, id) {
    return (progress[mode] && progress[mode][id]) || fresh();
  }

  /** Record an answer. Changes `progress` and returns the entry's new record. */
  function record(progress, mode, id, correct, now) {
    progress[mode] = progress[mode] || {};
    var p = Object.assign(fresh(), progress[mode][id]);
    p.seen += 1;
    if (correct) {
      p.correct += 1;
      p.box = Math.min(INTERVALS.length - 1, p.box + 1);
      p.due = now + INTERVALS[p.box];
    } else {
      p.box = 0;
      p.due = now + RETRY;
    }
    progress[mode][id] = p;
    return p;
  }

  /**
   * The next entry to ask in a drill: due entries first (lowest box, then random), not the one just asked; with
   * nothing due, the ones answered worst. Returns { entry, practice, due }.
   */
  function pickNext(entries, progress, mode, now, random, avoidId) {
    random = random || Math.random;
    if (!entries.length) return null;
    var pool = entries.length > 1 ? entries.filter(function (e) { return e.id !== avoidId; }) : entries;
    var due = pool.filter(function (e) { return progressOf(progress, mode, e.id).due <= now; });
    var practice = false;
    var candidates;
    if (due.length) {
      var lowest = Math.min.apply(null, due.map(function (e) { return progressOf(progress, mode, e.id).box; }));
      candidates = due.filter(function (e) { return progressOf(progress, mode, e.id).box === lowest; });
    } else {
      practice = true;
      var acc = function (e) { var p = progressOf(progress, mode, e.id); return p.seen ? p.correct / p.seen : 0; };
      var ranked = pool.slice().sort(function (a, b) {
        return acc(a) - acc(b) || progressOf(progress, mode, a.id).box - progressOf(progress, mode, b.id).box;
      });
      candidates = ranked.slice(0, Math.max(3, Math.ceil(ranked.length / 5)));
    }
    var dueCount = entries.filter(function (e) { return progressOf(progress, mode, e.id).due <= now; }).length;
    return { entry: candidates[Math.floor(random() * candidates.length)], practice: practice, due: dueCount };
  }

  // ---------------------------------------------------------------- unlocking: start small, add more when ready

  /** `all` sorted by a learning order (a list of ids); entries the order doesn't name go last, in their own order. */
  function inOrder(all, order) {
    var rank = {};
    (order || []).forEach(function (id, i) { rank[id] = i; });
    return all
      .map(function (e, i) { return { e: e, r: e.id in rank ? rank[e.id] : order.length + i }; })
      .sort(function (a, b) { return a.r - b.r; })
      .map(function (x) { return x.e; });
  }

  /** The unlocked entries of `ordered`, in order. */
  function learning(ordered, unlocked) {
    return ordered.filter(function (e) { return unlocked.indexOf(e.id) >= 0; });
  }

  /** Unlock the next `n` locked entries of `ordered`. Changes `unlocked`; returns the entries added. */
  function unlockNext(ordered, unlocked, n) {
    var added = ordered.filter(function (e) { return unlocked.indexOf(e.id) < 0; }).slice(0, n);
    added.forEach(function (e) { unlocked.push(e.id); });
    return added;
  }

  /** Make sure at least `n` entries of `ordered` are unlocked (the first ones in order). Returns the entries added. */
  function ensureStarted(ordered, unlocked, n) {
    var have = learning(ordered, unlocked).length;
    return have >= n ? [] : unlockNext(ordered, unlocked, n - have);
  }

  /** Ready for more: every entry being learned has been answered in this drill, and its last answer was right. */
  function readyForMore(set, progress, mode) {
    return set.length > 0 && set.every(function (e) {
      var p = progressOf(progress, mode, e.id);
      return p.seen > 0 && p.box >= 1;
    });
  }

  root.PatternCore = {
    splitAnswer: splitAnswer,
    requiredForms: requiredForms,
    termChoices: termChoices,
    inOrder: inOrder,
    learning: learning,
    unlockNext: unlockNext,
    ensureStarted: ensureStarted,
    readyForMore: readyForMore,
    norm: norm,
    checkTyped: checkTyped,
    verdictText: verdictText,
    acceptedEntries: acceptedEntries,
    choices: choices,
    record: record,
    progressOf: progressOf,
    pickNext: pickNext,
    INTERVALS: INTERVALS,
    RETRY: RETRY,
  };
})(typeof window !== "undefined" ? window : globalThis);
