/* Dictionary page (dictionary.html): the whole dictionary is downloaded once (/api/dictionary/data, cached by
   the browser and revalidated with an ETag), then deciphered, indexed and searched here, so typing is instant
   and works on a slow phone connection after the first load. Recordings come from /api/dictionary/sound/{id}.

   Views are kept in the URL hash (#q=… for a search, #id=… for an entry), so the phone's back button works. */
import { escapeHtml } from './lib/html';
import { arabic, isCode, pronounced } from './dictionary/codec';
import { Dictionary, LANGUAGE_NAMES, type Example, type Language, type RawDictionary, type Word } from './dictionary/search';
import { Lemmatizer, normalize, type LemmaMatch } from './dictionary/lemmatize';
import { rootLetters, wordsOnRoot } from './dictionary/roots';

type VerbRow = [number, number, ...(string | null)[]];
type Payload = Omit<RawDictionary, 'verbs'> & { verbs: VerbRow[] };

interface Conjugation { mood: string; forms: Record<string, string[]>; }

const MOODS = ['Past', 'Present', 'bi- present', 'Future (ha-)', 'Imperative', 'Active participle', 'Passive participle'];
const PERSONS = ['i', 'we', 'you_m', 'you_f', 'you_pl', 'he', 'she', 'they'];
const PERSON_LABELS: Record<string, string> = {
  i: 'أنا', we: 'إحنا', you_m: 'إنتَ', you_f: 'إنتِ', you_pl: 'إنتوا', he: 'هوَّ', she: 'هيَّ', they: 'همَّ',
  m: 'm', f: 'f', pl: 'pl',
};
const PARTICIPLE_PERSONS: Record<string, string> = { you_m: 'm', you_f: 'f', you_pl: 'pl' };
const UNRANKED = 1_000_000;
const MAX_RESULTS = 40;
const MAX_ROOT_RESULTS = 60;
const MAX_EXAMPLES = 30;

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const els = {
  loading: $<HTMLDivElement>('dict-loading'),
  error: $<HTMLDivElement>('dict-error'),
  main: $<HTMLDivElement>('dict-main'),
  input: $<HTMLInputElement>('dict-q'),
  msa: $<HTMLInputElement>('dict-msa'),
  results: $<HTMLDivElement>('dict-results'),
  entry: $<HTMLDivElement>('dict-entry'),
  searchView: $<HTMLDivElement>('dict-search-view'),
};

let dict: Dictionary;
let lemmatizer: Lemmatizer;
const conjugations = new Map<number, Conjugation[]>();

// ------------------------------------------------------------------------------------------------ loading
async function load(): Promise<void> {
  try {
    const res = await fetch('/api/dictionary/data', { credentials: 'same-origin' });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.detail ?? `The dictionary couldn't be loaded (${res.status}).`);
    }
    const raw = (await res.json()) as Payload;
    // A breath for the spinner to paint before the indexing, which takes a moment on a phone.
    await new Promise((r) => setTimeout(r, 0));
    buildConjugations(raw.verbs);
    dict = new Dictionary({ ...raw, verbs: raw.verbs.map(([id, , ...codes]) => [id, ...codes]) });
    const forms = new Map<number, string[]>();
    for (const [id, moods] of conjugations) forms.set(id, moods.flatMap((m) => Object.values(m.forms).map((f) => f[0])));
    const pasts = new Map<number, string[]>();
    for (const [id, moods] of conjugations) pasts.set(id, moods.filter((m) => m.mood === MOODS[0]).flatMap((m) => Object.values(m.forms).map((f) => f[0])));
    lemmatizer = new Lemmatizer(dict, forms, pasts);
  } catch (e) {
    els.loading.classList.add('d-none');
    els.error.textContent = e instanceof Error ? e.message : String(e);
    els.error.classList.remove('d-none');
    return;
  }
  els.loading.classList.add('d-none');
  els.main.classList.remove('d-none');
  // On unless turned off: many everyday Egyptian words (عِرِف، غِلِط) are labelled only MSA, meaning "also used in MSA".
  els.msa.checked = localStorage.getItem('dictionary.msa') !== '0';
  route();
}

function buildConjugations(rows: VerbRow[]): void {
  for (const [wordId, mood, ...codes] of rows) {
    const forms: Record<string, string[]> = {};
    codes.forEach((code, i) => {
      if (typeof code !== 'string' || !isCode(code)) return;
      const person = PERSONS[i];
      const key = mood === 5 || mood === 6 ? (PARTICIPLE_PERSONS[person] ?? person) : person;
      forms[key] = [arabic(code), pronounced(code)];
    });
    if (Object.keys(forms).length === 0) continue;
    const list = conjugations.get(wordId) ?? [];
    list.push({ mood: MOODS[mood] ?? `mood ${mood}`, forms });
    conjugations.set(wordId, list);
  }
}

// ------------------------------------------------------------------------------------------------ routing
function route(): void {
  const params = new URLSearchParams(location.hash.slice(1));
  const id = Number(params.get('id'));
  if (id && dict.word(id)) {
    showEntry(dict.word(id)!);
    return;
  }
  const q = params.get('q') ?? '';
  if (els.input.value !== q) els.input.value = q;
  els.entry.classList.add('d-none');
  els.searchView.classList.remove('d-none');
  renderResults(q);
}

function setHash(hash: string, replace: boolean): void {
  if (location.hash.slice(1) === hash) return;
  if (replace) history.replaceState(null, '', `#${hash}`);
  else history.pushState(null, '', `#${hash}`);
  route();
}

// ------------------------------------------------------------------------------------------------ search
function allowedLanguages(): Set<Language> {
  return new Set<Language>(els.msa.checked ? ['EG', 'MS', 'CL'] : ['EG']);
}

function renderResults(query: string): void {
  const terms = query.split(/[,،]/).map((t) => t.trim()).filter(Boolean);
  if (terms.length === 0) {
    els.results.innerHTML = `<p class="text-muted text-center py-4 mb-0">Type an English word, Arabic (vowels optional) or Arabizi.</p>`;
    return;
  }
  const wanted = allowedLanguages();
  const allowed = (w: Word): boolean => w.language === 'EN' || wanted.has(w.language);
  // Arabic words are lemmatized first (بنغلط → غِلِط): their dictionary forms lead the results.
  const lemmas = terms
    .filter((t) => ARABIC.test(t))
    .flatMap((t) => lemmatizer.lemmatize(t).map((m) => ({ ...m, term: t })))
    .filter((m) => allowed(m.word));
  const lemmaIds = new Set(lemmas.map((m) => m.word.id));
  // A single word of 3 or 4 letters may be a root (نضر, ك-ت-ب): list every word built on it.
  const one = terms.length === 1 ? terms[0].trim() : '';
  const root = ARABIC.test(one) && (!/\s/.test(one) || /^\S(\s+\S){2,3}$/.test(one)) ? rootLetters(one) : null;
  const onRoot = root ? wordsOnRoot(dict, root).filter((m) => allowed(m.word) && !lemmaIds.has(m.word.id)) : [];
  const shownIds = new Set([...lemmaIds, ...onRoot.map((m) => m.word.id)]);
  const { matches, via } = dict.lookupAll(terms, MAX_RESULTS * 5);
  const results = matches
    .filter((m) => allowed(m.word) && !shownIds.has(m.word.id))
    .map((m) => ({ word: m.word, links: m.links.filter(allowed) }))
    .filter((m) => m.word.language !== 'EN' || m.links.length > 0)
    .slice(0, MAX_RESULTS);
  if (results.length === 0 && lemmas.length === 0 && onRoot.length === 0) {
    els.results.innerHTML = `<p class="text-muted text-center py-4 mb-0">Nothing found. Try fewer letters, no vowels, or the English word${els.msa.checked ? '' : ', or tick MSA'}.</p>`;
    return;
  }
  const heading = (text: string, first: boolean): string =>
    `<div class="small text-muted text-uppercase fw-semibold mb-1${first ? '' : ' mt-3'}">${text}</div>`;
  let html = '';
  if (lemmas.length) {
    html += heading('Dictionary form', true) +
      lemmas.slice(0, 8).map((m) => resultHtml(m.word, dict.linked(m.word).filter(allowed), lemmaNote(m))).join('');
  }
  if (root && onRoot.length) {
    html += heading(`From the root <span class="ar fs-6 text-body">${escapeHtml(root.join('-'))}</span> (${onRoot.length})`, !html) +
      onRoot.slice(0, MAX_ROOT_RESULTS).map((m) => resultHtml(m.word, dict.linked(m.word).filter(allowed))).join('') +
      (onRoot.length > MAX_ROOT_RESULTS ? `<p class="small text-muted mt-1">…and ${onRoot.length - MAX_ROOT_RESULTS} more.</p>` : '');
  }
  if (results.length && html) html += heading('Other matches', false);
  const note = via && !html ? `<p class="small text-muted mb-2">Showing results for <span class="ar">${escapeHtml(via)}</span></p>` : '';
  els.results.innerHTML = note + html + results.map(({ word, links }) => resultHtml(word, links)).join('');
}

const ARABIC = /[\u0600-\u06ff]/;

/** How a typed word was read, right to left: ماشفتوش = شفتو + ما…ش, or "a form of it". */
function lemmaNote(m: LemmaMatch & { term: string }): string {
  const loose = m.loose ? ' <span title="Matched ignoring long vowels inside the word">≈</span>' : '';
  if (m.stripped.length) {
    const parts = [m.term, '=', m.form, ...m.stripped.flatMap((x) => ['+', x])];
    return `<span dir="rtl" class="d-inline-block">${parts.map((x) => (x === '=' || x === '+' ? ` ${x} ` : `<bdi>${escapeHtml(x)}</bdi>`)).join('')}</span>${loose}`;
  }
  return m.form === normalizeTerm(m.term) && m.form !== normalizeTerm(m.word.text)
    ? `<bdi>${escapeHtml(m.term)}</bdi> is a form of this word${loose}`
    : loose;
}

const normalizeTerm = (t: string): string => normalize(t);

function resultHtml(word: Word, links: Word[], note = ''): string {
  const english = word.language === 'EN';
  if (english) {
    // An English result lists several Arabic meanings, so each one is its own link (links can't nest,
    // so the row itself isn't one); the English word opens the first.
    const meanings = links.slice(0, 4)
      .map((l) => `<a href="#id=${l.id}" class="ar text-decoration-none">${escapeHtml(l.text)}</a>${langBadge(l)}`)
      .join('<span class="text-muted">، </span>');
    return `<div class="dict-result list-group-item">
      <div class="d-flex align-items-baseline gap-2 flex-wrap">
        <a href="#id=${links[0].id}" class="fw-semibold text-body text-decoration-none">${escapeHtml(word.text)}</a>
        <span class="small text-muted ms-auto">${escapeHtml(word.element)}</span></div>
      <div class="small mt-1">${meanings}</div>
      ${note ? `<div class="small text-muted mt-1">${note}</div>` : ''}
    </div>`;
  }
  // An Arabic result opens itself.
  const target = word;
  const title = `<span class="ar fs-4">${escapeHtml(word.text)}</span>${arabizi(word)}`;
  const meanings = escapeHtml(links.slice(0, 5).map((l) => l.text).join('; '));
  return `<a href="#id=${target.id}" class="dict-result list-group-item list-group-item-action">
      <div class="d-flex align-items-baseline gap-2 flex-wrap">${title}${langBadge(word)}
        <span class="small text-muted ms-auto">${escapeHtml(word.element)}</span></div>
      <div class="small mt-1 text-body-secondary">${meanings}</div>
      ${note ? `<div class="small text-muted mt-1">${note}</div>` : ''}
    </a>`;
}

function arabizi(word: Word): string {
  return word.arabizi ? ` <span class="text-muted small">${escapeHtml(word.arabizi)}</span>` : '';
}

function langBadge(word: Word): string {
  return word.language === 'EG' || word.language === 'EN'
    ? ''
    : ` <span class="badge text-bg-secondary fw-normal">${LANGUAGE_NAMES[word.language]}</span>`;
}

// ------------------------------------------------------------------------------------------------ entry
function showEntry(word: Word): void {
  els.searchView.classList.add('d-none');
  els.entry.classList.remove('d-none');
  const meanings = dict.linked(word);
  const examples = dict.examplesFor(word, ...meanings);
  const main = word.forms.find((f) => f.soundId);
  const parts: string[] = [];

  parts.push(`<button type="button" class="btn btn-link px-0 mb-2" id="dict-back"><i class="bi bi-arrow-left"></i> Back</button>`);
  parts.push(`<div class="d-flex align-items-center gap-3 flex-wrap">
      <h2 class="ar mb-0">${escapeHtml(word.text)}</h2>${main ? playButton(main.soundId, 'btn-outline-primary') : ''}
      <div><div>${escapeHtml(word.arabizi)}${langBadge(word)}</div>
        <div class="small text-muted">${escapeHtml([word.element, word.category].filter(Boolean).join(' · '))}${word.rank < UNRANKED ? ` · #${word.rank}` : ''}</div></div>
    </div>`);
  if (word.notes) parts.push(`<p class="mt-2 mb-0 small">${escapeHtml(word.notes)}</p>`);

  if (meanings.length) {
    parts.push(section('Meanings', `<ul class="list-unstyled mb-0">${meanings
      .map((m) => m.language === 'EN'
        ? `<li>${escapeHtml(m.text)}</li>`
        : `<li><a href="#id=${m.id}" class="ar">${escapeHtml(m.text)}</a>${arabizi(m)}${langBadge(m)}</li>`)
      .join('')}</ul>`));
  }

  if (word.forms.length) {
    parts.push(section('Forms', `<table class="table table-sm align-middle mb-0"><tbody>${word.forms
      .map((f) => `<tr><td class="ar fs-5">${escapeHtml(f.arabic)}</td><td class="text-muted">${escapeHtml(f.arabizi)}</td>
        <td><span class="badge text-bg-light border">${escapeHtml(f.tag)}</span></td>
        <td class="text-end">${f.soundId ? playButton(f.soundId) : ''}</td></tr>`)
      .join('')}</tbody></table>`));
  }

  const conj = word.verb ? conjugations.get(word.id) : undefined;
  if (conj?.length) parts.push(section('Conjugation', conjugationHtml(conj)));

  if (examples.length) {
    parts.push(section(`Examples <span class="text-muted fw-normal">(${examples.length})</span>`,
      examples.slice(0, MAX_EXAMPLES).map(exampleHtml).join('')));
  }

  els.entry.innerHTML = parts.join('');
  $('dict-back').addEventListener('click', () => {
    if (history.length > 1) history.back();
    else setHash('', true);
  });
  window.scrollTo(0, 0);
}

function section(title: string, body: string): string {
  return `<section class="mt-4"><h6 class="text-uppercase text-muted small fw-semibold border-bottom pb-1">${title}</h6>${body}</section>`;
}

function conjugationHtml(moods: Conjugation[]): string {
  const personMoods = moods.filter((m) => !('m' in m.forms || 'f' in m.forms || 'pl' in m.forms));
  const participles = moods.filter((m) => !personMoods.includes(m));
  const cell = (form?: string[]): string =>
    form ? `<span class="ar">${escapeHtml(form[0])}</span><br><span class="small text-muted">${escapeHtml(form[1])}</span>` : '';
  const table = personMoods.length
    ? `<div class="table-responsive"><table class="table table-sm table-bordered dict-conj mb-2">
        <thead><tr><th></th>${personMoods.map((m) => `<th>${escapeHtml(m.mood)}</th>`).join('')}</tr></thead>
        <tbody>${PERSONS.filter((p) => personMoods.some((m) => m.forms[p]))
          .map((p) => `<tr><th class="ar fw-normal">${PERSON_LABELS[p]}</th>${personMoods.map((m) => `<td>${cell(m.forms[p])}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
    : '';
  const parts = participles
    .map((m) => `<div class="small mb-1"><span class="text-muted">${escapeHtml(m.mood)}:</span> ${['m', 'f', 'pl']
      .filter((k) => m.forms[k])
      .map((k) => `<span class="ar">${escapeHtml(m.forms[k][0])}</span> <span class="text-muted">(${escapeHtml(m.forms[k][1])})</span>`)
      .join('، ')}</div>`)
    .join('');
  return table + parts;
}

function exampleHtml(e: Example): string {
  return `<div class="dict-example d-flex gap-2 py-2 border-bottom">
      <div class="flex-grow-1"><div class="ar fs-5">${escapeHtml(e.arabic)}</div><div class="small text-muted">${escapeHtml(e.english)}</div></div>
      ${e.soundId ? `<div>${playButton(e.soundId)}</div>` : ''}
    </div>`;
}

function playButton(soundId: number, style = 'btn-outline-secondary'): string {
  return `<button type="button" class="btn btn-sm ${style} dict-play" data-sound="${soundId}" title="Play" aria-label="Play recording"><i class="bi bi-volume-up"></i></button>`;
}

// ------------------------------------------------------------------------------------------------ audio
let player: HTMLAudioElement | null = null;
document.addEventListener('click', (ev) => {
  const button = (ev.target as HTMLElement).closest<HTMLButtonElement>('.dict-play');
  if (!button) return;
  player?.pause();
  player = new Audio(`/api/dictionary/sound/${button.dataset.sound}`);
  button.disabled = true;
  player.play().catch(() => {
    button.classList.add('btn-outline-danger');
    button.title = "This recording isn't available.";
  }).finally(() => { button.disabled = false; });
});

// ------------------------------------------------------------------------------------------------ wiring
let timer: number | undefined;
els.input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = window.setTimeout(() => {
    const q = els.input.value.trim();
    setHash(q ? `q=${encodeURIComponent(q)}` : '', true);
  }, 120);
});
els.msa.addEventListener('change', () => {
  localStorage.setItem('dictionary.msa', els.msa.checked ? '1' : '0');
  renderResults(els.input.value);
});
window.addEventListener('hashchange', route);
window.addEventListener('popstate', route);

void load();
