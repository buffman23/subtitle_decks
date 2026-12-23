// The dictionary in the page: its rows (from /api/dictionary/data), deciphered once and searched here. English
// words link to their Egyptian (and MSA, Classical) meanings; each Arabic word has its forms (perfect, imperfect,
// plural…), each with a recording.

import { arabic, decrypt, elementName, foldArabic, formTag, isCode, isVerb, pronounced } from "./codec";

/** The rows as the server sends them, text still enciphered. */
export interface RawDictionary {
  version: [number, number] | null;
  words: [number, string, string, number, number, number, string][];
  forms: [number, number, string, number, string][];
  links: [number, number][];
  /** A verb's conjugations in one mood: word_id, then the forms for I, we, you (m, f, pl), he, she, they. */
  verbs: [number, ...(string | null)[]][];
  sections: [number, string, string][];
  categories: [number, number, string, string][];
  examples: [number, string, string, string, number, number][];
  example_words: [number, number][];
}

export type Language = "EN" | "EG" | "MS" | "CL";

export interface Form {
  /** Arabic script, vowelled. */
  arabic: string;
  /** The pronounced romanization (Arabizi). */
  arabizi: string;
  /** Grammar tag (p, imp, pl…), "" for the word itself. */
  tag: string;
  /** Recording id, or 0 for none. */
  soundId: number;
}

export interface Word {
  id: number;
  language: Language;
  /** English, or for Arabic words, the lemma in Arabic script. */
  text: string;
  /** For Arabic words, the lemma's romanization. */
  arabizi: string;
  element: string;
  verb: boolean;
  /** Thesaurus section and category, e.g. "food: meat". */
  category: string;
  notes: string;
  /** How common the word is (lower is more common); unranked words are 1,000,000. */
  rank: number;
  forms: Form[];
}

export interface Example {
  id: number;
  english: string;
  arabic: string;
  soundId: number;
}

export interface Match {
  word: Word;
  /** Its words in the other language: Arabic meanings of an English word, or English ones of an Arabic word. */
  links: Word[];
}

const LANGUAGES: Record<string, Language> = { EN: "EN", US: "EN", EG: "EG", MS: "MS", CL: "CL" };

export const LANGUAGE_NAMES: Record<Language, string> = {
  EN: "English",
  EG: "Egyptian",
  MS: "MSA",
  CL: "Classical",
};

const ARABIC_SCRIPT = /[؀-ۿ]/;

interface Indexed {
  word: Word;
  /** Lowercased English, or folded Arabic script and lowercased Arabizi of the lemma and its forms. */
  keys: string[];
}

function score(keys: string[], query: string): number {
  let best = Infinity;
  for (const key of keys) {
    if (key === query) return 0;
    if (key.startsWith(query)) best = Math.min(best, 1);
    else if (key.includes(` ${query}`) || key.includes(`(${query}`)) best = Math.min(best, 2);
    else if (key.includes(query)) best = Math.min(best, 3);
  }
  return best;
}

/** What a lookup found: the matches, and the stripped word they were found for, if it isn't the word as given. */
export interface Lookup {
  matches: Match[];
  via: string | null;
}

// Clitics that attach to words in running text, which lookupCandidates tries taking off (folded, as foldArabic
// leaves them: ة is ه, ى is ي).
/** Conjunctions. */
const CONJUNCTIONS = ["و", "ف"];
/** The article and its prepositions, and Egyptian verb prefixes (bi-, ha-). */
const PREFIXES = ["بال", "كال", "ال", "لل", "بي", "ب", "ح", "ه"];
/** Pronoun endings, and "to me", "to him"… (قالتلي). */
const SUFFIXES = ["لهم", "لكم", "لها", "لنا", "لي", "له", "لك", "هم", "ها", "هو", "كم", "كي", "ني", "نا", "ه", "ك", "ي"];
/** Plural endings. */
const PLURALS = ["ات", "ين"];
/** Negation around a verb: ما…ش. */
const NEGATION = ["ما", "ش"];
/** Never strip a word below this many letters. */
const MIN_STEM = 2;

/**
 * The ways a word from running text (a subtitle) might be in the dictionary: as it is, then with a conjunction,
 * the article or a verb prefix, negation, a pronoun ending or a plural ending taken off, least taken off first.
 * Folded (no vowels, alif and ya forms merged), as the dictionary's keys are.
 */
export function lookupCandidates(word: string): string[] {
  const folded = foldArabic(word).replace(/[^ء-يڤ]/g, "");
  if (!folded) return [];
  const strip = (forms: string[], affixes: string[], front: boolean): string[] =>
    forms.flatMap((f) => [
      f,
      ...affixes
        .filter((a) => (front ? f.startsWith(a) : f.endsWith(a)) && f.length - a.length >= MIN_STEM)
        .map((a) => (front ? f.slice(a.length) : f.slice(0, f.length - a.length))),
    ]);
  let forms = strip([folded], CONJUNCTIONS, true);
  const [neg, negEnd] = NEGATION as [string, string];
  forms = forms.flatMap((f) => (f.startsWith(neg) && f.endsWith(negEnd) && f.length - 3 >= MIN_STEM ? [f, f.slice(2, -1)] : [f]));
  forms = forms.flatMap((f) => (f.endsWith(negEnd) && f.length - 1 >= MIN_STEM + 1 ? [f, f.slice(0, -1)] : [f]));
  forms = strip(forms, PREFIXES, true);
  forms = strip(forms, SUFFIXES, false);
  // Before an ending, ta marbuta is said and written ت (لحمته is لحمة + ه): try the stem with it back, first.
  forms = forms.flatMap((f) => (f.length < folded.length && f.endsWith("ت") ? [`${f.slice(0, -1)}ه`, f] : [f]));
  forms = strip(forms, PLURALS, false);
  const unique = [...new Set(forms)];
  // Least taken off first; among equals, in the order found (prefixes before suffixes).
  return unique.map((f, i) => ({ f, i })).sort((a, b) => b.f.length - a.f.length || a.i - b.i).map(({ f }) => f);
}

export class Dictionary {
  private readonly words = new Map<number, Word>();
  /** Arabic words by their folded lemma and forms, for exact lookups. */
  private readonly exact = new Map<string, Indexed[]>();
  private readonly links = new Map<number, number[]>();
  private readonly index: Indexed[] = [];
  private readonly examples = new Map<number, Example>();
  private readonly examplesOf = new Map<number, number[]>();
  /** The words each example is listed under. */
  private readonly wordsOf = new Map<number, number[]>();

  constructor(raw: RawDictionary) {
    const sections = new Map<string, string>();
    for (const [id, language, text] of raw.sections) {
      if (language === "EN") sections.set(String(id), decrypt(text, id));
    }
    const categories = new Map<number, string>();
    for (const [id, section, language, text] of raw.categories) {
      if (language !== "EN") continue;
      const name = decrypt(text, id);
      const sectionName = sections.get(String(section));
      categories.set(id, sectionName ? `${sectionName}: ${name}` : name);
    }

    const forms = new Map<number, Form[]>();
    for (const [wordId, form, text, soundId, language] of raw.forms) {
      const code = decrypt(text, wordId);
      if (!code) continue;
      const list = forms.get(wordId) ?? [];
      // English forms (house, housed) are plain text; Arabic ones are in the letter code.
      const isArabic = LANGUAGES[language] !== "EN" && isCode(code);
      list.push({ arabic: isArabic ? arabic(code) : "", arabizi: isArabic ? pronounced(code) : code, tag: formTag(form), soundId });
      forms.set(wordId, list);
    }

    for (const [id, lang, text, element, thesaurus, rank, notes] of raw.words) {
      const language = LANGUAGES[lang];
      if (!language) continue;
      const decoded = decrypt(text, id);
      const isArabic = language !== "EN" && isCode(decoded);
      const word: Word = {
        id,
        language,
        text: isArabic ? arabic(decoded) : decoded,
        arabizi: isArabic ? pronounced(decoded) : "",
        element: elementName(element),
        verb: isVerb(element),
        category: categories.get(thesaurus) ?? "",
        notes: decrypt(notes, id),
        rank,
        forms: forms.get(id) ?? [],
      };
      this.words.set(id, word);
      const keys =
        language === "EN"
          ? [word.text.toLowerCase()]
          : [
              foldArabic(word.text),
              word.arabizi.toLowerCase(),
              ...word.forms.flatMap((f) => [foldArabic(f.arabic), f.arabizi.toLowerCase()]),
            ];
      const entry: Indexed = { word, keys: keys.filter(Boolean) };
      this.index.push(entry);
      if (language !== "EN") {
        for (const key of new Set([word.text, ...word.forms.map((f) => f.arabic)].map(foldArabic).filter(Boolean))) {
          this.exact.set(key, [...(this.exact.get(key) ?? []), entry]);
        }
      }
    }

    // A verb's conjugations find it too (عرفت, بنتكلم), though they aren't shown.
    const entries = new Map(this.index.map((e) => [e.word.id, e]));
    for (const [wordId, ...codes] of raw.verbs ?? []) {
      const entry = entries.get(wordId);
      if (!entry || entry.word.language === "EN") continue;
      for (const code of codes) {
        if (!code || !isCode(code)) continue;
        const key = foldArabic(arabic(code));
        const list = this.exact.get(key) ?? [];
        if (!list.includes(entry)) this.exact.set(key, [...list, entry]);
      }
    }

    for (const [a, b] of raw.links) {
      this.links.set(a, [...(this.links.get(a) ?? []), b]);
    }

    for (const [id, exLanguage, example, translation, exSound] of raw.examples) {
      if (exLanguage === "EN") continue;
      const code = decrypt(example, id);
      this.examples.set(id, { id, english: decrypt(translation, id), arabic: arabic(code), soundId: exSound });
    }
    for (const [wordId, exampleId] of raw.example_words) {
      this.examplesOf.set(wordId, [...(this.examplesOf.get(wordId) ?? []), exampleId]);
      this.wordsOf.set(exampleId, [...(this.wordsOf.get(exampleId) ?? []), wordId]);
    }
  }

  get size(): number {
    return this.words.size;
  }

  /** Every word, in the dictionary's order (for other modules' own uses, such as practice drills). */
  allWords(): IterableIterator<Word> {
    return this.words.values();
  }

  word(id: number): Word | undefined {
    return this.words.get(id);
  }

  /** A word's linked words in other languages: Arabic meanings first by dialect (Egyptian, MSA, Classical). */
  linked(word: Word): Word[] {
    const order: Language[] = ["EN", "EG", "MS", "CL"];
    return (this.links.get(word.id) ?? [])
      .map((id) => this.words.get(id))
      .filter((w): w is Word => w !== undefined && (w.language === "EN") !== (word.language === "EN"))
      .sort((a, b) => order.indexOf(a.language) - order.indexOf(b.language) || a.rank - b.rank);
  }

  /** Example sentences using either word. */
  examplesFor(...words: Word[]): Example[] {
    const ids = new Set(words.flatMap((w) => this.examplesOf.get(w.id) ?? []));
    return [...ids].map((id) => this.examples.get(id)).filter((e): e is Example => e !== undefined);
  }

  /** Every Arabic example sentence. */
  allExamples(): IterableIterator<Example> {
    return this.examples.values();
  }

  /** The words an example sentence is listed under. */
  wordsOfExample(exampleId: number): Word[] {
    return (this.wordsOf.get(exampleId) ?? []).map((id) => this.words.get(id)).filter((w): w is Word => w !== undefined);
  }

  /** The Arabic words a word or phrase exactly is, or is once its prefixes and endings come off, best first. */
  private exactHits(text: string): { hits: Indexed[]; via: string | null } {
    const hits: Indexed[] = [];
    let via: string | null = null;
    if (!ARABIC_SCRIPT.test(text)) return { hits, via };
    const phrase = foldArabic(text).replace(/[^ء-يڤ ]/g, "").replace(/\s+/g, " ").trim();
    const candidates = phrase.includes(" ") ? [phrase] : lookupCandidates(phrase);
    // Egyptian first, then MSA and Classical; common words first.
    const order: Language[] = ["EG", "MS", "CL"];
    for (const candidate of candidates) {
      const more = (this.exact.get(candidate) ?? []).filter((e) => !hits.includes(e));
      if (more.length === 0) continue;
      if (hits.length === 0 && candidate !== phrase) via = candidate;
      hits.push(...more.sort((a, b) => order.indexOf(a.word.language) - order.indexOf(b.word.language) || a.word.rank - b.word.rank));
    }
    return { hits, via };
  }

  /**
   * Words for a word or phrase from running text, such as a subtitle: Arabic words it is, or is once its
   * prefixes and endings are taken off (والبيت, بيته → بيت), then whatever search() finds for it.
   */
  lookup(text: string, limit = 40): Lookup {
    return this.lookupAll([text], limit);
  }

  /**
   * Words for several terms at once (a word's likely lemmas, or words typed with commas between them), each word
   * once: every term's exact matches first, in the terms' order, then what search() finds for each. via is set
   * for a single term found only once its prefixes or endings came off.
   */
  lookupAll(terms: string[], limit = 40): Lookup {
    const queries = [...new Set(terms.map((t) => t.trim()).filter(Boolean))];
    const matches: Match[] = [];
    const seen = new Set<Word>();
    const add = (word: Word): void => {
      if (matches.length >= limit || seen.has(word)) return;
      seen.add(word);
      matches.push({ word, links: this.linked(word) });
    };
    let via: string | null = null;
    for (const query of queries) {
      const exact = this.exactHits(query);
      if (queries.length === 1) via = exact.via;
      for (const entry of exact.hits) add(entry.word);
    }
    for (const query of queries) {
      for (const m of this.search(query, limit)) add(m.word);
    }
    return { matches, via };
  }

  /**
   * Words matching what's typed: English, Arabic script (vowels optional) or Arabizi. Exact matches first, then
   * ones starting with it, then words containing it; common words first within each.
   */
  search(query: string, limit = 40): Match[] {
    const q = query.trim();
    if (!q) return [];
    const arabicQuery = ARABIC_SCRIPT.test(q);
    const folded = arabicQuery ? foldArabic(q) : q.toLowerCase();
    const hits: { entry: Indexed; score: number }[] = [];
    for (const entry of this.index) {
      // English matches English; Arabic script and Arabizi match the Arabic words.
      if (arabicQuery && entry.word.language === "EN") continue;
      const s = score(entry.keys, folded);
      if (s < Infinity) hits.push({ entry, score: s });
    }
    hits.sort(
      (a, b) =>
        a.score - b.score ||
        // An English query is most likely English.
        Number(a.entry.word.language !== "EN") - Number(b.entry.word.language !== "EN") ||
        a.entry.word.rank - b.entry.word.rank ||
        a.entry.word.text.length - b.entry.word.text.length,
    );
    return hits.slice(0, limit).map(({ entry }) => ({ word: entry.word, links: this.linked(entry.word) }));
  }
}
