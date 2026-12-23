// Root search: the words built on a root (نضر → نَضّارة, كتب → كِتاب، مَكْتَب، كاتِب، مَكْتوب…).
//
// The dictionary doesn't record roots, so a word counts as being on a root when its letters are the root's in
// order, with only the letters Arabic patterns add around and between them: a prefix (م، ت، ا، ي، ن، است، ات، ان،
// مت، مست), a long vowel or Form VIII ت after the first root letter, a long vowel before the last, and an ending
// (ـة، ـي، ـية، ـات، ـين، ـون، ـان…). Shadda isn't written in the comparison, so a doubled root (حبب) shows once.
//
// Weak letters follow the patterns too: a middle و/ي shows as ا، و or ي (قول → قال، مَقال، قَوِّل); a first و/ي can
// turn into the ت of Form VIII (وصل → اِتَّصَل); hamza is any of its seats. After a Form VIII ت a weak middle
// letter is ا or ي (خير → اِخْتار), never و, which would be مَفْعول of another root (مَقْتول).

import type { Dictionary, Word } from './search';
import { normalize } from './lemmatize';

const WEAK = 'اويءئؤ';
const HAMZA = 'اءئؤ';
const PREFIX = '(?:است|مست|ان|ات|مت|م|ت|ا|ي|ن)?';
const BEFORE_LAST = '(?:ا|و|ي)?';
// normalize() writes a final ـوا as ـو.
const SUFFIX = '(?:ه|ي|يه|ان|انه|ات|ين|ون|و|ا|اء|يات|اني|اويه)?';

/** A root as typed (كتب, ك-ت-ب, ك ت ب), as its letters, or null if it isn't 3 or 4 Arabic letters. */
export function rootLetters(text: string): string[] | null {
  const letters = [...normalize(text)];
  return letters.length >= 3 && letters.length <= 4 ? letters : null;
}

/** A pattern matching the words (unvowelled, normalized) built on a root. */
export function rootPattern(root: string[]): RegExp {
  const weak = (c: string): boolean => WEAK.includes(c);
  const letter = (i: number): string => {
    const c = root[i];
    if (i === 0 && (c === 'و' || c === 'ي')) return `(?:${c}|ت)`;
    if (i === 0 && HAMZA.includes(c)) return `[${HAMZA}]`;
    if (weak(c)) return `[${WEAK}]`;
    if (i > 0 && c === root[i - 1]) return `${c}?`;
    return c;
  };
  const second = weak(root[1]) ? `(?:ت[اي]|[اوي]?[${WEAK}])` : `(?:ت|ا|و|ي)?${letter(1)}`;
  const middle =
    root.length === 3
      ? letter(0) + second + BEFORE_LAST + letter(2)
      : letter(0) + second + letter(2) + BEFORE_LAST + letter(3);
  return new RegExp(`^${PREFIX}${middle}${SUFFIX}$`);
}

export interface RootMatch {
  word: Word;
  /** The word itself is on the root, not only one word of a phrase. */
  single: boolean;
}

/** The Arabic words on a root, single words before phrases, Egyptian first, common first. */
export function wordsOnRoot(dict: Dictionary, root: string[]): RootMatch[] {
  const pattern = rootPattern(root);
  const out: RootMatch[] = [];
  for (const word of dict.allWords()) {
    if (word.language === 'EN') continue;
    const texts = [word.text, ...word.forms.map((f) => f.arabic)];
    const single = texts.some((t) => pattern.test(normalize(t)));
    if (single || texts.some((t) => t.split(/[\s()]+/).some((part) => part && pattern.test(normalize(part))))) {
      out.push({ word, single });
    }
  }
  const order = ['EG', 'MS', 'CL'];
  return out.sort(
    (a, b) =>
      Number(b.single) - Number(a.single) ||
      order.indexOf(a.word.language) - order.indexOf(b.word.language) ||
      a.word.rank - b.word.rank,
  );
}
