// A lemmatizer for what a learner types or pastes from a subtitle: بنغلط, شفتها, مبيعرفش, وقالتلي, عربيتي.
//
// It needs no language model: the dictionary itself lists every verb's conjugations (past, present, bi-, ha-,
// imperative, participles) and every word's forms (plurals, feminines…). Each of those is indexed back to its word.
// A query is matched against that index as it is and with its clitics taken off, least taken off first:
//   - a conjunction (و، ف) and the article or a preposition with it (ال، بال، لل، كال)
//   - negation (ما…ش، م…ش)
//   - an object or indirect-object ending (ـها، ـهُم، ـني، ـلي، ـلُه، ـلْهُم…)
// Spelling is matched loosely, the way people actually write: vowels and hamza forms are ignored, a final ـوا is
// the same as ـو, and as a last resort a long vowel inside the word is ignored too (the dictionary writes شوفت
// where people write شُفت).

import { foldArabic } from './codec';
import type { Dictionary, Word } from './search';

const CONJUNCTIONS = ['و', 'ف'];
const ARTICLES = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال'];
// Longest first, so ـلْهُم is tried before ـهُم.
const OBJECT_SUFFIXES = ['لهم', 'لكم', 'لكو', 'لها', 'لنا', 'لي', 'له', 'لك', 'هم', 'كم', 'كو', 'ها', 'نا', 'ني', 'ه', 'ك'];
const MIN_STEM = 2;

/** Folded, letters only, with a final ـوا written ـو (بيقولوا = بيقولو). */
export function normalize(text: string): string {
  return foldArabic(text).replace(/[^ء-يڤ]/g, '').replace(/وا$/, 'و');
}

/** The word without the long vowels inside it (شوفت → شفت), for the loosest match. */
function skeleton(key: string): string {
  return key.length <= 3 ? key : key[0] + key.slice(1, -1).replace(/[اوي]/g, '') + key[key.length - 1];
}

interface Candidate { form: string; stripped: string[]; }

/** The ways a typed word might be a form in the dictionary, least taken off first. */
export function candidates(text: string): Candidate[] {
  const start = normalize(text);
  if (!start) return [];
  let list: Candidate[] = [{ form: start, stripped: [] }];
  const step = (fn: (c: Candidate) => Candidate[]): void => {
    list = list.flatMap((c) => [c, ...fn(c).filter((n) => n.form.length >= MIN_STEM)]);
  };
  // و / ف
  step((c) => CONJUNCTIONS.filter((p) => c.form.startsWith(p)).map((p) => ({ form: c.form.slice(p.length), stripped: [...c.stripped, p] })));
  // ما…ش / م…ش, and ـش alone (بيعرفش)
  step((c) => {
    if (!c.form.endsWith('ش') || c.form.length < 4) return [];
    const inner = c.form.slice(0, -1);
    const out: Candidate[] = [{ form: inner, stripped: [...c.stripped, 'ـش'] }];
    for (const neg of ['ما', 'م']) {
      if (inner.startsWith(neg)) out.push({ form: inner.slice(neg.length), stripped: [...c.stripped, `${neg}…ش`] });
    }
    return out;
  });
  // the article, alone or with a preposition
  step((c) => ARTICLES.filter((p) => c.form.startsWith(p)).slice(0, 1).map((p) => ({ form: c.form.slice(p.length), stripped: [...c.stripped, p] })));
  // object endings
  step((c) => OBJECT_SUFFIXES.filter((s) => c.form.endsWith(s)).flatMap((s) => {
    const stem = c.form.slice(0, -s.length);
    const stripped = [...c.stripped, `ـ${s}`];
    const out: Candidate[] = [{ form: stem, stripped }];
    // A final vowel is written long before an ending: إداني → إدّى, نسيهاش → نسي; ة is ت: عربيتي → عربية.
    if (stem.endsWith('ا')) out.push({ form: `${stem.slice(0, -1)}ي`, stripped });
    if (stem.endsWith('ت')) out.push({ form: `${stem.slice(0, -1)}ه`, stripped });
    // شافوه, قالولي: the ـو of "they" stays, and is ـوا in the table, which normalize() already made ـو.
    return out;
  }));
  // ي as "my" on a noun (كتابي) only after the rest, as a last guess.
  step((c) => {
    if (c.stripped.some((s) => s.startsWith('ـ')) || !c.form.endsWith('ي')) return [];
    const stem = c.form.slice(0, -1);
    const stripped = [...c.stripped, 'ـي'];
    return [{ form: stem, stripped }, ...(stem.endsWith('ت') ? [{ form: `${stem.slice(0, -1)}ه`, stripped }] : [])];
  });
  const seen = new Set<string>();
  return list
    .map((c, i) => ({ c, i }))
    .sort((a, b) => a.c.stripped.length - b.c.stripped.length || a.i - b.i)
    .map(({ c }) => c)
    .filter((c) => !seen.has(c.form) && seen.add(c.form));
}

export interface LemmaMatch {
  word: Word;
  /** The form of the word the query was found as (a conjugation, plural…), unvowelled. */
  form: string;
  /** What was taken off the query: و, ما…ش, ـها… */
  stripped: string[];
  /** Matched only once long vowels inside the word were ignored. */
  loose: boolean;
}

export class Lemmatizer {
  private readonly exact = new Map<string, Set<number>>();
  private readonly loose = new Map<string, Set<number>>();

  /**
   * forms: each word's conjugations in Arabic script (from the verb tables), on top of its own forms.
   * pasts: each verb's past-tense forms, for the short spellings of hollow verbs.
   */
  constructor(private readonly dict: Dictionary, forms: Map<number, string[]>, pasts: Map<number, string[]> = new Map()) {
    const add = (map: Map<string, Set<number>>, key: string, id: number): void => {
      if (!key) return;
      let set = map.get(key);
      if (!set) map.set(key, (set = new Set()));
      set.add(id);
    };
    for (const word of dict.allWords()) {
      if (word.language === 'EN') continue;
      const all = [word.text, ...word.forms.map((f) => f.arabic), ...(forms.get(word.id) ?? [])];
      for (const text of all) {
        const key = normalize(text);
        add(this.exact, key, word.id);
        add(this.loose, skeleton(key), word.id);
      }
      // A hollow verb (شاف، قال، نام) shortens its long vowel before a consonant ending, and people write it
      // short: the table's شوفت، قولنا are written شُفْت، قُلْنا.
      if (word.verb && /^[^اوي][اوي][^اوي]$/.test(normalize(word.text))) {
        for (const past of pasts.get(word.id) ?? []) {
          const key = normalize(past);
          if (key.length >= 4 && 'اوي'.includes(key[1])) add(this.exact, key[0] + key.slice(2), word.id);
        }
      }
    }
  }

  /**
   * The words a typed word is a form of, best first: exact spellings before ones that ignored long vowels, then
   * least taken off, then Egyptian, then most common.
   */
  lemmatize(text: string, limit = 12): LemmaMatch[] {
    const best = new Map<number, LemmaMatch>();
    const better = (a: LemmaMatch, b: LemmaMatch): boolean =>
      (!a.loose && b.loose) || (a.loose === b.loose && a.stripped.length < b.stripped.length);
    for (const c of candidates(text)) {
      for (const loose of [false, true]) {
        const ids = (loose ? this.loose.get(skeleton(c.form)) : this.exact.get(c.form)) ?? [];
        for (const id of ids) {
          const word = this.dict.word(id);
          if (!word) continue;
          const match: LemmaMatch = { word, form: c.form, stripped: c.stripped, loose };
          const old = best.get(id);
          if (!old || better(match, old)) best.set(id, match);
        }
      }
    }
    return [...best.values()]
      .sort((a, b) =>
        Number(a.loose) - Number(b.loose) ||
        a.stripped.length - b.stripped.length ||
        DIALECT_ORDER.indexOf(a.word.language) - DIALECT_ORDER.indexOf(b.word.language) ||
        a.word.rank - b.word.rank)
      .slice(0, limit);
  }
}

const DIALECT_ORDER = ['EG', 'MS', 'CL'];
