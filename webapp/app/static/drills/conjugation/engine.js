// The conjugation drill's logic, in the browser: answer checking, the Leitner scheduler and the progress grids.
// A port of the MCP server's src/arabic.ts, src/scheduler.ts and the JSON API in src/web.ts (conjugation-drill
// project), so the page needs no server of its own. Keep the two in step: tests/drills/conjugation.test.mjs
// compares this file with the TypeScript build.
//
// Data: { verbs, sentences } (written by the MCP server through /api/drills) and { progress } (the learner's).
(function (root) {
  "use strict";

  var PERSONS = ["ana", "ehna", "enta", "enti", "entu", "howa", "heya", "homma"];
  var TENSES = ["past", "present", "bi"];
  var PERSON_LABELS = { ana: "أنا", ehna: "إحنا", enta: "إنتَ", enti: "إنتِ", entu: "إنتوا", howa: "هو", heya: "هي", homma: "همّ" };
  var TENSE_LABELS = { past: "Past", present: "Present (plain)", bi: "Present (بـ)" };
  var OBJECTS = [
    "me", "us", "you_m", "you_f", "you_pl", "him", "her", "them",
    "to_me", "to_us", "to_you_m", "to_you_f", "to_you_pl", "to_him", "to_her", "to_them",
  ];
  var OBJECT_LABELS = {
    me: "me ـني", us: "us ـنا", you_m: "you (m) ـك", you_f: "you (f) ـك", you_pl: "you (pl) ـكو",
    him: "him / it ـه", her: "her / it ـها", them: "them ـهم",
    to_me: "to/for me ـلي", to_us: "to/for us ـلنا", to_you_m: "to/for you (m) ـلَك", to_you_f: "to/for you (f) ـلِك",
    to_you_pl: "to/for you (pl) ـلكو", to_him: "to/for him ـلُه", to_her: "to/for her ـلها", to_them: "to/for them ـلهم",
  };
  var BLANK = "___";

  var MINUTE = 60000, DAY = 24 * 60 * MINUTE;
  var INTERVALS = [0, 10 * MINUTE, DAY, 3 * DAY, 7 * DAY, 21 * DAY];
  var MAX_BOX = INTERVALS.length - 1;
  var RETRY = MINUTE;

  // ------------------------------------------------------------------ answer checking (src/arabic.ts)
  var HARAKAT = /[\u064B-\u0652\u0670\u0640]/g;
  var ALEFS = /[\u0622\u0623\u0625\u0671]/g;
  function normalize(text) {
    return String(text).normalize("NFC").replace(HARAKAT, "").replace(ALEFS, "\u0627").replace(/\u0649/g, "\u064A").replace(/\s+/g, " ").trim();
  }
  var SHORT_VOWELS = { "\u064E": 1, "\u064F": 1, "\u0650": 1 };
  function vowelsOf(text) {
    var out = [];
    for (var ch of String(text).normalize("NFC")) {
      if (SHORT_VOWELS[ch]) { if (out.length) out[out.length - 1] = ch; }
      else if (!/[\u064B-\u0652\u0670\u0640\s]/.test(ch)) out.push("");
    }
    return out;
  }
  function vowelClash(answer, form) {
    var a = vowelsOf(answer), f = vowelsOf(form);
    return a.some(function (v, i) { var fv = f[i] === undefined ? "" : f[i]; return v !== "" && fv !== "" && fv !== v; });
  }
  // ما joined to its verb: ما خدتش and ماخدتش are the same answer.
  function answerKey(text) { return normalize(text).replace(/^ما /, "ما"); }
  function check(answer, forms) {
    var key = answerKey(answer);
    var same = key === "" ? [] : forms.filter(function (f) { return answerKey(f) === key; });
    var correct = same.some(function (f) { return !vowelClash(answer, f); });
    return { correct: correct, vowelsWrong: same.length > 0 && !correct };
  }

  // ------------------------------------------------------------------ data helpers (src/store.ts)
  function cellKey(verbId, tense, person) { return verbId + "|" + tense + "|" + person; }
  function objectKey(verbId, tense, person, object) { return cellKey(verbId, tense, person) + "|" + object; }
  function objectForms(verb, tense, person, object, negative) {
    var all = negative ? verb.negative && verb.negative.objects : verb.objects;
    var f = all && all[tense] && all[tense][person] && all[tense][person][object];
    return f && f.length ? f : undefined;
  }
  /** The forms with no object. A negated (ما…ش) cell that isn't filled in gives []. */
  function plainForms(verb, tense, person, negative) {
    if (!negative) return verb.conj[tense][person];
    var c = verb.negative && verb.negative.conj;
    return (c && c[tense] && c[tense][person]) || [];
  }
  function sentenceAnswer(verb, s) { return s.object ? objectForms(verb, s.tense, s.person, s.object, s.negative) || [] : plainForms(verb, s.tense, s.person, s.negative); }
  function sentenceKey(s) { return (s.object ? objectKey(s.verbId, s.tense, s.person, s.object) : cellKey(s.verbId, s.tense, s.person)) + (s.negative ? "|not" : ""); }
  function fresh() { return { box: 0, due: 0, seen: 0, correct: 0 }; }
  function missingCells(data, verb) {
    var have = {};
    data.sentences.forEach(function (s) { if (s.verbId === verb.id && !s.object && !s.negative) have[s.tense + "|" + s.person] = 1; });
    var n = 0;
    TENSES.forEach(function (t) { PERSONS.forEach(function (p) { if (!have[t + "|" + p]) n++; }); });
    return n;
  }

  // ------------------------------------------------------------------ scheduler (src/scheduler.ts)
  function cells(data, verbIds, kind, polarity) {
    var verbs = verbIds && verbIds.length ? data.verbs.filter(function (v) { return verbIds.indexOf(v.id) >= 0; }) : data.verbs;
    var byKey = new Map();
    verbs.forEach(function (verb) {
      data.sentences.forEach(function (s) {
        if (s.verbId !== verb.id) return;
        if ((kind === "plain" && s.object) || (kind === "objects" && !s.object)) return;
        if ((polarity === "affirmative" && s.negative) || (polarity === "negative" && !s.negative)) return;
        if (sentenceAnswer(verb, s).length === 0) return;
        var key = sentenceKey(s);
        var cell = byKey.get(key) || { verb: verb, sentences: [], progress: data.progress[key] || fresh() };
        cell.sentences.push(s);
        byKey.set(key, cell);
      });
    });
    return Array.from(byKey.values());
  }
  function accuracy(p) { return p.seen === 0 ? 0 : p.correct / p.seen; }
  function pick(items, random) { return items[Math.floor(random() * items.length)]; }

  function nextQuestion(data, verbIds, now, random, avoid, kind, polarity) {
    var all = cells(data, verbIds, kind || "all", polarity || "all");
    if (!all.length) return null;
    var due = all.filter(function (c) { return c.progress.due <= now; });
    var pool, practice = false;
    if (due.length) {
      var lowest = Math.min.apply(null, due.map(function (c) { return c.progress.box; }));
      pool = due.filter(function (c) { return c.progress.box === lowest; });
    } else {
      practice = true;
      var ranked = all.slice().sort(function (a, b) {
        return accuracy(a.progress) - accuracy(b.progress) || a.progress.box - b.progress.box || a.progress.seen - b.progress.seen;
      });
      pool = ranked.slice(0, Math.max(3, Math.ceil(ranked.length / 5)));
    }
    if (avoid && pool.length > 1) {
      var other = pool.filter(function (c) { return !(c.sentences.length === 1 && c.sentences[0].id === avoid); });
      if (other.length) pool = other;
    }
    var cell = pick(pool, random);
    var last = cell.progress.lastSentence;
    var options = cell.sentences.length > 1 ? cell.sentences.filter(function (s) { return s.id !== last && s.id !== avoid; }) : cell.sentences;
    return { sentence: pick(options.length ? options : cell.sentences, random), verb: cell.verb, practice: practice, dueCount: due.length };
  }

  function recordAnswer(data, sentenceId, answer, now) {
    var sentence = data.sentences.find(function (s) { return s.id === sentenceId; });
    if (!sentence) throw new Error("That sentence was removed. Press Next.");
    var verb = data.verbs.find(function (v) { return v.id === sentence.verbId; });
    if (!verb) throw new Error("That verb was removed. Press Next.");
    var negative = !!sentence.negative;
    var table = {};
    PERSONS.forEach(function (p) { table[p] = plainForms(verb, sentence.tense, p, negative); });
    var accepted = sentenceAnswer(verb, sentence);
    var r = check(answer, accepted);
    var key = sentenceKey(sentence);
    var p = data.progress[key] || fresh();
    p.seen += 1;
    p.lastSentence = sentence.id;
    if (r.correct) { p.correct += 1; p.box = Math.min(MAX_BOX, p.box + 1); p.due = now + INTERVALS[p.box]; }
    else { p.box = 0; p.due = now + RETRY; }
    data.progress[key] = p;
    var result = { correct: r.correct, vowelsWrong: r.vowelsWrong, expected: accepted[0] || "", accepted: accepted, verb: verb, tense: sentence.tense, person: sentence.person, table: table, negative: negative, box: p.box };
    if (sentence.object) {
      result.object = sentence.object;
      result.objectTable = [];
      OBJECTS.forEach(function (o) { var f = objectForms(verb, sentence.tense, sentence.person, o, negative); if (f) result.objectTable.push({ object: o, forms: f }); });
    }
    return result;
  }

  function verbStats(data, verb, now) {
    var out = [];
    TENSES.forEach(function (tense) {
      PERSONS.forEach(function (person) {
        var p = data.progress[cellKey(verb.id, tense, person)] || fresh();
        var n = data.sentences.filter(function (s) { return s.verbId === verb.id && !s.object && !s.negative && s.tense === tense && s.person === person; }).length;
        out.push({ tense: tense, person: person, form: verb.conj[tense][person][0] || "", box: p.box, seen: p.seen, correct: p.correct, sentences: n, due: n > 0 && p.due <= now });
      });
    });
    return out;
  }
  function objectStats(data, verb) {
    var out = [];
    TENSES.forEach(function (tense) {
      PERSONS.forEach(function (person) {
        OBJECTS.forEach(function (object) {
          var forms = objectForms(verb, tense, person, object);
          if (!forms) return;
          var n = data.sentences.filter(function (s) { return s.verbId === verb.id && s.tense === tense && s.person === person && s.object === object && !s.negative; }).length;
          if (!n) return;
          var p = data.progress[objectKey(verb.id, tense, person, object)] || fresh();
          out.push({ tense: tense, person: person, object: object, form: forms[0] || "", box: p.box, seen: p.seen, correct: p.correct, sentences: n });
        });
      });
    });
    return out;
  }

  /** Every negated form of a verb with its progress; `object` is set on those with an object pronoun. */
  function negativeStats(data, verb) {
    var out = [];
    [[undefined], OBJECTS].forEach(function (objects) {
      TENSES.forEach(function (tense) {
        PERSONS.forEach(function (person) {
          objects.forEach(function (object) {
            var forms = object ? objectForms(verb, tense, person, object, true) || [] : plainForms(verb, tense, person, true);
            if (!forms[0]) return;
            var key = sentenceKey({ verbId: verb.id, tense: tense, person: person, object: object, negative: true });
            var p = data.progress[key] || fresh();
            var n = data.sentences.filter(function (s) { return s.negative && sentenceKey(s) === key; }).length;
            var cell = { tense: tense, person: person, form: forms[0], box: p.box, seen: p.seen, correct: p.correct, sentences: n };
            if (object) cell.object = object;
            out.push(cell);
          });
        });
      });
    });
    return out;
  }

  // ------------------------------------------------------------------ the page's API (src/web.ts), answered locally
  var labels = {
    persons: PERSONS.map(function (p) { return { id: p, label: PERSON_LABELS[p] }; }),
    tenses: TENSES.map(function (t) { return { id: t, label: TENSE_LABELS[t] }; }),
    objects: OBJECTS.map(function (o) { return { id: o, label: OBJECT_LABELS[o] }; }),
  };
  function withLabels(o) { return Object.assign({}, labels, o); }

  /** Answer one of the page's API calls ("/api/verbs", "/api/next?...", "/api/answer", "/api/stats") from `data`. */
  function handle(data, path, body, now, random) {
    now = now === undefined ? Date.now() : now;
    random = random || Math.random;
    var url = new URL(path, "http://drill.local/");
    if (url.pathname === "/api/verbs") {
      return withLabels({
        verbs: data.verbs.map(function (v) {
          return {
            id: v.id, lemma: v.lemma, gloss: v.gloss,
            sentences: data.sentences.filter(function (s) { return s.verbId === v.id && !s.object && !s.negative; }).length,
            objectSentences: data.sentences.filter(function (s) { return s.verbId === v.id && s.object && !s.negative; }).length,
            negativeSentences: data.sentences.filter(function (s) { return s.verbId === v.id && s.negative; }).length,
            missing: missingCells(data, v),
          };
        }),
      });
    }
    if (url.pathname === "/api/next") {
      var verbIds = (url.searchParams.get("verbs") || "").split(",").filter(Boolean);
      var k = url.searchParams.get("kind");
      var pol = url.searchParams.get("polarity");
      var q = nextQuestion(data, verbIds, now, random, url.searchParams.get("avoid") || undefined, k === "plain" || k === "objects" ? k : "all",
        pol === "affirmative" || pol === "negative" ? pol : "all");
      if (!q) return { question: null };
      var parts = q.sentence.text.split(BLANK);
      var obj = q.sentence.object;
      return {
        question: {
          sentenceId: q.sentence.id, before: parts[0], after: parts[1], english: q.sentence.english,
          tense: q.sentence.tense, tenseLabel: TENSE_LABELS[q.sentence.tense],
          person: q.sentence.person, personLabel: PERSON_LABELS[q.sentence.person],
          verb: { id: q.verb.id, lemma: q.verb.lemma, gloss: q.verb.gloss },
          object: obj || null, objectLabel: obj ? OBJECT_LABELS[obj] : null,
          base: obj ? q.verb.conj[q.sentence.tense][q.sentence.person][0] || "" : null,
          negative: !!q.sentence.negative,
          practice: q.practice, dueCount: q.dueCount,
        },
      };
    }
    if (url.pathname === "/api/answer") {
      if (!body || !body.sentenceId) throw new Error("sentenceId is required");
      var r = recordAnswer(data, String(body.sentenceId), String(body.answer || ""), now);
      return {
        correct: r.correct, vowelsWrong: r.vowelsWrong, expected: r.expected, accepted: r.accepted, box: r.box,
        tense: r.tense, tenseLabel: TENSE_LABELS[r.tense], person: r.person,
        table: PERSONS.map(function (p) { return { person: p, label: PERSON_LABELS[p], forms: r.table[p], affirmative: r.negative ? r.verb.conj[r.tense][p][0] || "" : null }; }),
        negative: r.negative,
        verb: { lemma: r.verb.lemma, gloss: r.verb.gloss, notes: r.verb.notes },
        object: r.object || null,
        base: r.table[r.person][0] || "",
        objectTable: r.objectTable ? r.objectTable.map(function (x) { return { object: x.object, label: OBJECT_LABELS[x.object], forms: x.forms }; }) : null,
      };
    }
    if (url.pathname === "/api/stats") {
      return withLabels({
        verbs: data.verbs.map(function (v) { return { id: v.id, lemma: v.lemma, gloss: v.gloss, cells: verbStats(data, v, now), objectCells: objectStats(data, v), negativeCells: negativeStats(data, v) }; }),
      });
    }
    throw new Error("unknown API path " + url.pathname);
  }

  root.ConjugationEngine = {
    handle: handle, check: check, normalize: normalize, nextQuestion: nextQuestion, recordAnswer: recordAnswer,
    INTERVALS: INTERVALS, RETRY: RETRY,
  };
})(typeof window !== "undefined" ? window : globalThis);
