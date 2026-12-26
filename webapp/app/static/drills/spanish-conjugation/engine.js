// The Spanish conjugation drill's logic, in the browser: answer checking, the Leitner scheduler (which brings in
// new forms a few at a time, in the order of the verb list) and the progress grids.
//
// Data: { verbs, sentences } (built in, data.js, plus any saved on the site) and { progress } (the learner's).
//   verb:     { id, lemma, gloss, notes?, reflexive?, conj: { present: { yo: ["hablo"], tu: [...], ... }, preterite: {...} } }
//   sentence: { id, verbId, tense, person, text: "Yo ___ español.", english }
// Progress is kept per form (verb × tense × person), so every sentence for that form trains the same cell.
(function (root) {
  "use strict";

  var PERSONS = ["yo", "tu", "el", "nosotros", "vosotros", "ellos"];
  var TENSES = ["present", "preterite"];
  var PERSON_LABELS = { yo: "yo", tu: "tú", el: "él / ella / usted", nosotros: "nosotros", vosotros: "vosotros", ellos: "ellos / ellas / ustedes" };
  var PERSON_SHORT = { yo: "yo", tu: "tú", el: "él", nosotros: "nos.", vosotros: "vos.", ellos: "ellos" };
  var TENSE_LABELS = { present: "Present", preterite: "Preterite (past)" };
  // Subject pronouns a learner may type before the verb: "yo tengo" is accepted for "tengo".
  var PRONOUNS = {
    yo: ["yo"], tu: ["tu", "tú"], el: ["el", "él", "ella", "usted", "ud"],
    nosotros: ["nosotros", "nosotras"], vosotros: ["vosotros", "vosotras"], ellos: ["ellos", "ellas", "ustedes", "uds"],
  };
  var BLANK = "___";

  var MINUTE = 60000, DAY = 24 * 60 * MINUTE;
  var INTERVALS = [0, 10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var MAX_BOX = INTERVALS.length - 1;
  var RETRY = MINUTE;
  // Forms in learning (seen, still in box 0 or 1) before a new one is brought in.
  var LEARNING_LIMIT = 6;

  // ------------------------------------------------------------------ answer checking
  function clean(text) {
    return String(text).normalize("NFC").toLowerCase().replace(/[¿?¡!.,;:"«»]/g, " ").replace(/\s+/g, " ").trim();
  }
  /** Without accents or tildes: "habló" → "hablo", "año" → "ano". */
  function bare(text) { return clean(text).normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
  var MARKED = /[áéíóúüñ]/;
  /** The answer without a leading subject pronoun for this person ("yo tengo" → "tengo"). */
  function dropPronoun(answer, person) {
    var words = clean(answer).split(" ");
    if (words.length > 1 && (PRONOUNS[person] || []).indexOf(words[0]) >= 0) words.shift();
    return words.join(" ");
  }
  /**
   * Compare an answer with the accepted forms. Exact (accents and all) is right. Same letters but different
   * accents: with `forgiving` and no accent typed at all, it counts as right with a reminder (phones make accents
   * slow to type); otherwise it's wrong, because the accent can change the word (hablo "I speak", habló "he spoke").
   */
  function check(answer, forms, person, forgiving) {
    var a = dropPronoun(answer, person);
    if (!a) return { correct: false, accentWrong: false, accentMissing: false };
    if (forms.some(function (f) { return clean(f) === a; })) return { correct: true, accentWrong: false, accentMissing: false };
    var sameLetters = forms.some(function (f) { return bare(f) === bare(a); });
    if (!sameLetters) return { correct: false, accentWrong: false, accentMissing: false };
    var noneTyped = !MARKED.test(a);
    if (forgiving && noneTyped) return { correct: true, accentWrong: false, accentMissing: true };
    return { correct: false, accentWrong: !noneTyped, accentMissing: noneTyped };
  }

  // ------------------------------------------------------------------ data helpers
  function cellKey(verbId, tense, person) { return verbId + "|" + tense + "|" + person; }
  function forms(verb, tense, person) { return (verb.conj[tense] && verb.conj[tense][person]) || []; }
  function fresh() { return { box: 0, due: 0, seen: 0, correct: 0 }; }
  function persons(withVosotros) { return withVosotros ? PERSONS : PERSONS.filter(function (p) { return p !== "vosotros"; }); }

  /** Every drillable form for the filters, in teaching order: verb list order, then tense, then person. */
  function cells(data, opts) {
    var verbIds = opts.verbs || [];
    var verbs = verbIds.length ? data.verbs.filter(function (v) { return verbIds.indexOf(v.id) >= 0; }) : data.verbs;
    var tenses = opts.tense && opts.tense !== "all" ? [opts.tense] : TENSES;
    var who = persons(!!opts.vosotros);
    var out = [];
    verbs.forEach(function (verb, order) {
      tenses.forEach(function (tense) {
        who.forEach(function (person) {
          var sentences = data.sentences.filter(function (s) { return s.verbId === verb.id && s.tense === tense && s.person === person; });
          if (!sentences.length || !forms(verb, tense, person).length) return;
          var key = cellKey(verb.id, tense, person);
          out.push({ key: key, verb: verb, tense: tense, person: person, sentences: sentences, progress: data.progress[key] || fresh(), order: order });
        });
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ scheduler
  function accuracy(p) { return p.seen === 0 ? 0 : p.correct / p.seen; }
  function pick(items, random) { return items[Math.floor(random() * items.length)]; }

  /**
   * The next question: a due form you've already seen (lowest box first); or, while few forms are in learning, a
   * new one (the next in teaching order, choosing among the next three so it isn't a fixed sequence); or, when
   * nothing is due and nothing is new, extra practice on the weakest forms.
   */
  function nextQuestion(data, opts, now, random, avoid) {
    var all = cells(data, opts);
    if (!all.length) return null;
    var seen = all.filter(function (c) { return c.progress.seen > 0; });
    var unseen = all.filter(function (c) { return c.progress.seen === 0; });
    var due = seen.filter(function (c) { return c.progress.due <= now; });
    var learning = seen.filter(function (c) { return c.progress.box <= 1; }).length;
    var pool, kind;
    var notAvoided = function (list) {
      if (!avoid || list.length < 2) return list;
      var other = list.filter(function (c) { return !(c.sentences.length === 1 && c.sentences[0].id === avoid); });
      return other.length ? other : list;
    };
    if (due.length && (learning >= LEARNING_LIMIT || !unseen.length || random() < 0.7)) {
      var lowest = Math.min.apply(null, due.map(function (c) { return c.progress.box; }));
      pool = notAvoided(due.filter(function (c) { return c.progress.box === lowest; }));
      kind = "review";
    } else if (unseen.length && learning < LEARNING_LIMIT) {
      pool = unseen.slice(0, 3);
      kind = "new";
    } else if (due.length) {
      pool = notAvoided(due);
      kind = "review";
    } else {
      var ranked = all.slice().sort(function (a, b) {
        return accuracy(a.progress) - accuracy(b.progress) || a.progress.box - b.progress.box || a.progress.due - b.progress.due;
      });
      pool = notAvoided(ranked.slice(0, Math.max(3, Math.ceil(ranked.length / 5))));
      kind = "practice";
    }
    var cell = pick(pool, random);
    var last = cell.progress.lastSentence;
    var options = cell.sentences.length > 1 ? cell.sentences.filter(function (s) { return s.id !== last && s.id !== avoid; }) : cell.sentences;
    return {
      sentence: pick(options.length ? options : cell.sentences, random), verb: cell.verb, kind: kind,
      dueCount: due.length, newCount: unseen.length, total: all.length,
    };
  }

  function recordAnswer(data, sentenceId, answer, now, forgiving) {
    var sentence = data.sentences.find(function (s) { return s.id === sentenceId; });
    if (!sentence) throw new Error("That sentence was removed. Press Next.");
    var verb = data.verbs.find(function (v) { return v.id === sentence.verbId; });
    if (!verb) throw new Error("That verb was removed. Press Next.");
    var accepted = forms(verb, sentence.tense, sentence.person);
    var r = check(answer, accepted, sentence.person, forgiving);
    var key = cellKey(verb.id, sentence.tense, sentence.person);
    var p = Object.assign(fresh(), data.progress[key] || {});
    p.seen += 1;
    p.lastSentence = sentence.id;
    if (r.correct) { p.correct += 1; p.box = Math.min(MAX_BOX, p.box + 1); p.due = now + INTERVALS[p.box]; }
    else { p.box = 0; p.due = now + RETRY; }
    data.progress[key] = p;
    return { correct: r.correct, accentWrong: r.accentWrong, accentMissing: r.accentMissing, expected: accepted[0] || "", accepted: accepted, verb: verb, sentence: sentence, box: p.box };
  }

  function verbStats(data, verb, now, withVosotros) {
    var out = [];
    TENSES.forEach(function (tense) {
      persons(withVosotros).forEach(function (person) {
        var f = forms(verb, tense, person);
        if (!f.length) return;
        var p = data.progress[cellKey(verb.id, tense, person)] || fresh();
        var n = data.sentences.filter(function (s) { return s.verbId === verb.id && s.tense === tense && s.person === person; }).length;
        out.push({ tense: tense, person: person, form: f[0], box: p.box, seen: p.seen, correct: p.correct, sentences: n, due: n > 0 && p.seen > 0 && p.due <= now });
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ the page's API, answered locally
  function labels(withVosotros) {
    return {
      persons: persons(withVosotros).map(function (p) { return { id: p, label: PERSON_LABELS[p], short: PERSON_SHORT[p] }; }),
      tenses: TENSES.map(function (t) { return { id: t, label: TENSE_LABELS[t] }; }),
    };
  }

  /** Answer one of the page's calls ("/api/verbs", "/api/next?...", "/api/answer", "/api/stats") from `data`. */
  function handle(data, path, body, now, random) {
    now = now === undefined ? Date.now() : now;
    random = random || Math.random;
    var url = new URL(path, "http://drill.local/");
    var q = url.searchParams;
    var withVosotros = q.get("vosotros") === "1";
    if (url.pathname === "/api/verbs") {
      return Object.assign(labels(withVosotros), {
        verbs: data.verbs.map(function (v) {
          var tenses = TENSES.filter(function (t) { return data.sentences.some(function (s) { return s.verbId === v.id && s.tense === t; }); });
          return { id: v.id, lemma: v.lemma, gloss: v.gloss, tenses: tenses, sentences: data.sentences.filter(function (s) { return s.verbId === v.id; }).length };
        }),
      });
    }
    if (url.pathname === "/api/next") {
      var opts = { verbs: (q.get("verbs") || "").split(",").filter(Boolean), tense: q.get("tense") || "all", vosotros: withVosotros };
      var n = nextQuestion(data, opts, now, random, q.get("avoid") || undefined);
      if (!n) return { question: null };
      var parts = n.sentence.text.split(BLANK);
      return {
        question: {
          sentenceId: n.sentence.id, before: parts[0], after: parts.slice(1).join(BLANK), english: n.sentence.english,
          tense: n.sentence.tense, tenseLabel: TENSE_LABELS[n.sentence.tense],
          person: n.sentence.person, personLabel: PERSON_LABELS[n.sentence.person],
          verb: { id: n.verb.id, lemma: n.verb.lemma, gloss: n.verb.gloss, reflexive: !!n.verb.reflexive },
          kind: n.kind, dueCount: n.dueCount, newCount: n.newCount, total: n.total,
        },
      };
    }
    if (url.pathname === "/api/answer") {
      if (!body || !body.sentenceId) throw new Error("sentenceId is required");
      var r = recordAnswer(data, String(body.sentenceId), String(body.answer || ""), now, !!body.forgiving);
      return {
        correct: r.correct, accentWrong: r.accentWrong, accentMissing: r.accentMissing, expected: r.expected, accepted: r.accepted, box: r.box,
        tense: r.sentence.tense, tenseLabel: TENSE_LABELS[r.sentence.tense], person: r.sentence.person,
        table: PERSONS.map(function (p) { return { person: p, label: PERSON_LABELS[p], forms: forms(r.verb, r.sentence.tense, p) }; }),
        verb: { lemma: r.verb.lemma, gloss: r.verb.gloss, notes: r.verb.notes || "" },
      };
    }
    if (url.pathname === "/api/stats") {
      return Object.assign(labels(withVosotros), {
        verbs: data.verbs.map(function (v) { return { id: v.id, lemma: v.lemma, gloss: v.gloss, cells: verbStats(data, v, now, withVosotros) }; }),
      });
    }
    throw new Error("unknown API path " + url.pathname);
  }

  /** Built-in content plus content saved on the site: a saved verb or sentence replaces the built-in one with its id. */
  function combine(builtIn, saved) {
    var byId = function (list, extra) {
      var map = new Map();
      list.concat(extra || []).forEach(function (x) { map.set(x.id, x); });
      return Array.from(map.values());
    };
    return { verbs: byId(builtIn.verbs, saved && saved.verbs), sentences: byId(builtIn.sentences, saved && saved.sentences) };
  }

  root.SpanishConjugationEngine = {
    handle: handle, check: check, nextQuestion: nextQuestion, recordAnswer: recordAnswer, combine: combine, cells: cells,
    PERSONS: PERSONS, TENSES: TENSES, INTERVALS: INTERVALS, RETRY: RETRY, LEARNING_LIMIT: LEARNING_LIMIT,
  };
})(typeof window !== "undefined" ? window : globalThis);
