// Decoding the dictionary's data: its text cipher, its letter code to Arabic script, the romanization and
// grammar tags.
//
// Text in the database is enciphered (decrypt). English decrypts to plain text; Arabic decrypts to an internal
// letter code, one character per letter or vowel (char code - 48 indexes the tables below), which arabic() turns
// into Unicode Arabic and pronounced() into the romanization (sakan, maskoon).

const KEY_A = [68, 120, 19, 146, 105, 40, 87];
const KEY_B = [41, 116, 128, 21, 83, 52, 82, 101, 6, 65, 147, 50, 119];

/**
 * A text field from the database, deciphered. key is the row's id: word_id for the word, form and verb tables,
 * id for example, cat_id for category and sect_id for section.
 */
export function decrypt(text: string, key: number): string {
  if (text === "") return "";
  const skip = (key % 5) + 1;
  const tail = (key % 3) + 1;
  let k = key + skip;
  let out = "";
  for (let i = skip; i < text.length - tail; i++, k++) {
    let ch = text.charCodeAt(i);
    // "E" escapes: "EF" stands for a NUL, "E" and any other character for an "E".
    if (ch === 69) {
      i++;
      ch = text.charCodeAt(i) === 70 ? 0 : 69;
    }
    out += String.fromCharCode(ch ^ (KEY_A[k % 7] ?? 0) ^ (KEY_B[k % 13] ?? 0));
  }
  return out;
}

// The letter tables, by letter index (char code - 48).

/** What kind of letter: 1 short vowel, 2 long vowel or alif, 4 consonant, 16 digit, 32 bracket or marker, 64 punctuation or space. */
const CLASS = [
  64, 1, 2, 2, 2, 1, 2, 1, 2, 2, 1, 1, 2, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4,
  4, 4, 4, 4, 4, 2, 4, 2, 2, 4, 2, 1, 1, 64, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 64, 64, 64, 64, 64, 32, 32, 32,
  32, 32, 32, 32, 32, 32, 32, 64, 64, 2, 2, 2, 2, 2, 2, 32, 32,
];

/** Sun letters, which the article's l takes on ("ish-shams"). */
const SUN = new Set([14, 15, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 38, 40]);

/** The pronounced romanization of each letter. 87 and 88 mark the stressed syllable. */
const PRONOUNCED = [
  "", "a", "aa", "ae", "'a", "e", "'e", "i", "i", "'i", "u", "oo", "'u", "b", "t", "th", "g", "h", "j", "ch", "d", "z",
  "r", "z", "s", "sh", "s", "d", "t", "z", "A", "gh", "f", "v", "'", "q", "'", "k", "l", "m", "n", "n", "h", "", "w",
  "w'", "u", "y", "'", "a", "", "", "-", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "?", ",", ";", " ", "",
  "|", "", "(", ")", "[", "]", "<", ">", "{", "}", "\n", "", "a", "ae", "aa", "", "la", "ee", "<u>", "</u>",
];

/** Each letter in Arabic script: the source glyphs, as plain Unicode letters and marks. */
const GLYPH = [
  "", "َ", "ا", "ا", "أ", "", "آ", "ِ", "ا", "إ", "ُ", "ا", "أ",
  "ب", "ت", "ث", "ج", "ح", "ج", "خ", "د", "ذ", "ر", "ز", "س",
  "ش", "ص", "ض", "ط", "ظ", "ع", "غ", "ف", "ڤ", "ق", "ق", "ء",
  "ك", "ل", "م", "ن", "ً", "ه", "ة", "و", "ؤ", "و", "ي", "ئ",
  "ى", "ْ", "ّ", "ـِ", "٠", "١", "٢", "٣", "٤", "٥", "٦",
  "٧", "٨", "٩", "", "", "", "", " ", "", "", "", "", "", "[", "]", "", "", "}", "{", "\n", "", "", "",
  "", "", "لا", "", "", "",
];

/** Where the original display drops punctuation, plain Unicode text keeps it (logical order, so no mirrored braces). */
const CLEAN_GLYPH: Record<number, string> = {
  52: "ِ",
  63: ".",
  64: "؟",
  65: "،",
  66: "؛",
  71: "(",
  72: ")",
  77: "{",
  78: "}",
};

const FATHA = 1;
const KASRA = 7;
const DAMMA = 10;
const SUKUN = 50;
const SHADDA = 51;
const LAM_ALIF = 85;
const SPACE = 67;

const cls = (letter: number): number => CLASS[letter] ?? 0;

/** Whether text is in the internal letter code (English entries are plain text). */
export function isCode(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const letter = text.charCodeAt(i) - 48;
    if (letter < 0 || letter >= CLASS.length) return false;
  }
  return true;
}

function letters(code: string): number[] {
  return Array.from({ length: code.length }, (_, i) => code.charCodeAt(i) - 48);
}

/**
 * The letters to write for code, in the original order: marks follow the letter they're
 * written after. vowels: 0 none, 1 vowels and shadda (what is shown), 2 sukun too.
 */
export function arabicLetters(code: string, vowels = 1, exact = true): number[] {
  const src = letters(code);
  const out: number[] = [];
  for (let i = 0; i < src.length; i++) {
    const c = src[i] ?? 0;
    const next = i + 1 < src.length ? (src[i + 1] ?? 0) : 0;
    if (c === 68 || (exact && (c === 64 || c === 65))) continue; // hyphen; the original also drops ? and ,
    if (c === 2 || c === 3) {
      out.push(c);
      if (vowels > 0) out.push(FATHA);
    } else if (c === 8) {
      out.push(c);
      if (vowels > 0) out.push(KASRA);
    } else if (c === 12) {
      out.push(c);
      if (vowels > 0) out.push(DAMMA);
    } else if (c === 46) {
      out.push(c, 8);
      if (vowels > 0) out.push(DAMMA);
    } else if (c === 38 && (next === 2 || next === 3)) {
      out.push(LAM_ALIF);
      i++;
    } else if (c === next) {
      out.push(c);
      if (vowels > 0) out.push(SHADDA);
      i++;
    } else if (cls(c) === 4 && cls(next) === 4) {
      out.push(c);
      if (vowels === 2) out.push(SUKUN);
    } else if (cls(c) !== 1 || vowels > 0) {
      out.push(c);
    }
  }
  return out;
}

/** code as originally written (marks after their alif, punctuation dropped), as Unicode letters: for checking the port. */
export function appArabic(code: string, vowels = 1): string {
  return arabicLetters(code, vowels, true)
    .map((letter) => GLYPH[letter] ?? "")
    .join("");
}

const isMark = (letter: number): boolean => cls(letter) === 1 || letter === SUKUN || letter === SHADDA;

/**
 * code in Arabic script, as Unicode text in logical order. The original writes the vowel of a long vowel after its
 * alif or waw (سا َكِن); here it goes on the letter before, where Arabic puts it (سَاكِن), except at the start of
 * a word (اِ, أُ).
 */
export function arabic(code: string, vowels = 1): string {
  if (!isCode(code)) return code;
  const seq = arabicLetters(code, vowels, false);
  // Move the mark that follows a mid-word long vowel onto the letter before it.
  for (let i = 0; i < seq.length; i++) {
    const c = seq[i];
    const prev = i > 0 ? (seq[i - 1] ?? SPACE) : SPACE;
    const startOfWord = i === 0 || cls(prev) === 64 || prev === SPACE;
    if (startOfWord || isMark(prev)) continue;
    if ((c === 2 || c === 3) && seq[i + 1] === FATHA) seq.splice(i, 2, FATHA, c);
    else if (c === 46 && seq[i + 1] === 8 && seq[i + 2] === DAMMA) seq.splice(i, 3, DAMMA, 46, 8);
    else continue;
    i++;
  }
  return seq.map((letter) => CLEAN_GLYPH[letter] ?? GLYPH[letter] ?? "").join("").normalize("NFC");
}

/** A cursor over a word's letters: finds a letter, and looks at its neighbours. */
class Cursor {
  readonly s: number[];
  pos = -1;
  private target = -1;

  constructor(code: string) {
    this.s = letters(code);
  }

  find(letter: number): number {
    this.target = letter;
    this.pos = this.s.indexOf(letter);
    return this.pos;
  }

  next(): number {
    this.pos = this.s.indexOf(this.target, this.pos + 1);
    return this.pos;
  }

  /** The index n letters away, not counting brackets and stress marks (past either end counts). */
  step(n: number): number {
    let i = this.pos;
    const d = n > 0 ? 1 : -1;
    while (n !== 0) {
      i += d;
      if (i < 0 || i >= this.s.length || cls(this.s[i] ?? 0) !== 32) n -= d;
    }
    return i;
  }

  /** The letter n away, or a space past either end. */
  at(n: number): number {
    const i = this.step(n);
    return i < 0 || i >= this.s.length ? SPACE : (this.s[i] ?? SPACE);
  }

  /** Whether the letter n away is a consonant or long vowel. */
  isLetter(n: number): boolean {
    return (cls(this.at(n)) & 6) !== 0;
  }

  /** Each of these letters, as found (the callback may change the letters). */
  each(letter: number, fn: (pos: number) => void): void {
    for (let p = this.find(letter); p !== -1; p = this.next()) fn(p);
  }
}

/**
 * The romanization shown for code, with the stressed
 * syllable in <u>…</u>. join runs words together the way they're said (sun letters, helping vowels), as the original
 * does for whole sentences.
 */
export function pronouncedMarked(code: string, join = false): string {
  if (!isCode(code)) return code;
  const c = new Cursor(code);
  const s = c.s;
  // A long a at the end of a word is said short.
  for (const long of [2, 3]) {
    c.each(long, (p) => {
      const after = c.at(1);
      if (after === SPACE || ((after === 36 || after === 41) && c.at(2) === SPACE)) s[p] = FATHA;
    });
  }
  // So is a final y.
  c.each(47, (p) => {
    if (c.at(1) === SPACE) s[p] = KASRA;
  });
  // And a long a before two consonants.
  for (const long of [2, 3]) {
    c.each(long, (p) => {
      if (c.isLetter(1) && c.isLetter(2)) s[p] = FATHA;
    });
  }
  // A hamza on alif after a letter: a, then the glottal stop.
  c.each(4, (p) => {
    if (c.isLetter(-1)) {
      s[p] = FATHA;
      s.splice(c.step(1), 0, 36);
    }
  });
  if (join) {
    c.each(SPACE, (p) => {
      const before2 = cls(c.at(-2));
      const before = cls(c.at(-1));
      const after = c.at(1);
      const after2 = cls(c.at(2));
      if (before === 4 && cls(after) === 4 && (before2 === 4 || after2 === 4)) s[p] = FATHA;
      else if (before === 1 && after === 8) s.splice(c.pos, 1);
    });
    c.each(8, () => {
      const sun = c.at(3);
      if (c.at(1) === 38 && c.at(2) === 68 && SUN.has(sun)) {
        s[c.step(1)] = sun;
        s.splice(c.step(2), 1);
      }
    });
  }
  // y: "ee" between letters (and in "yyn").
  c.each(47, (p) => {
    if (c.at(1) === 47 && c.at(2) === 40) s[c.step(1)] = 86;
    else if (c.isLetter(-1) && c.isLetter(1)) s[p] = 86;
  });
  // w: "oo" between a letter and a consonant.
  c.each(44, (p) => {
    if (c.isLetter(-1) && cls(c.at(1)) === 4) s[p] = 11;
  });
  // Ta marbuta: silent after a, t otherwise.
  c.each(43, (p) => {
    if (c.at(-1) === FATHA) s.splice(c.pos, 1);
    else s[p] = 14;
  });
  // عَلَشان is said "Ashaen".
  c.each(30, () => {
    if (c.at(1) === 1 && c.at(2) === 38 && c.at(3) === 1 && c.at(4) === 25 && c.at(5) === 3 && c.at(6) === 40) {
      s.splice(c.pos + 2, 2);
    }
  });
  // Stress: in each word, the last syllable if it's heavy, the one before otherwise.
  let before = -1;
  let last = -1;
  c.pos = 0;
  let ch = c.at(0);
  let kind = cls(ch);
  let nextKind = cls(c.at(1));
  while (c.pos <= s.length) {
    if (kind === 64 && last !== -1) {
      if (before !== -1 && cls(c.at(-1)) === 4 && c.isLetter(-2)) before = -1;
      if (before === -1) {
        s.splice(c.pos, 0, 88);
        s.splice(last, 0, 87);
      } else {
        s.splice(last, 0, 88);
        s.splice(before, 0, 87);
      }
      c.pos += 2;
      before = -1;
      last = -1;
    } else if ((kind === 4 && (nextKind === 1 || nextKind === 2)) || ch === 4 || ch === 9 || ch === 6) {
      before = last;
      last = c.pos;
    }
    c.pos = c.step(1);
    ch = c.at(0);
    kind = cls(ch);
    nextKind = cls(c.at(1));
  }
  return s.map((letter) => PRONOUNCED[letter] ?? "").join("");
}

/** The pronounced romanization, as the Arabizi on cards: without the stress marks. */
export function pronounced(code: string, join = false): string {
  return pronouncedMarked(code, join).replace(/<\/?u>/g, "");
}

/** Grammar tags of the form table's codes (form - 1), as the site abbreviates them. */
const FORM_TAGS = [
  "m", "f", "s", "pl", "coll", "dual", "p", "imp", "pair", "n", "iptv", "invar", "part", "inf", "pass", "act", "m pl",
  "f pl", "comp", "super", "neg",
];

/** A form's grammar tag ("" for the lemma's own row). */
export function formTag(form: number): string {
  return FORM_TAGS[form - 1] ?? "";
}

/** Word classes of the word table's element codes (element - 1). */
const ELEMENTS = [
  "expression", "particle", "verb", "intransitive verb", "noun", "pronoun", "adjective", "adverb", "preposition",
  "conjunction", "imperative", "comparative", "query", "masdar noun", "modal", "determinant", "reflexive verb",
  "vocative",
];

export function elementName(element: number): string {
  return ELEMENTS[element - 1] ?? "";
}

export const isVerb = (element: number): boolean => element === 3 || element === 4 || element === 17;

/** Arabic letters without vowel marks or tatweel, and with alif and ya forms merged, for matching what's typed. */
export function foldArabic(text: string): string {
  return text
    .replace(/[ً-ْـ]/g, "")
    .replace(/[آأإ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

