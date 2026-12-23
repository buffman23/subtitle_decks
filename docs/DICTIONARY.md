# Dictionary

An Egyptian Arabic dictionary at `/dictionary`, for a whitelist of users. It searches English, Arabic script
(vowels optional) and Arabizi. Arabic is lemmatized first, so a word pasted from a subtitle (مبيعرفش، شفتها،
وقالتلي) finds its dictionary form (see *Lemmatizing* below), and shows each word's forms, meanings, conjugation tables, example sentences and
recordings. It works well on a phone.

## Who can use it

- **Admins:** always.
- **Whitelisted users:** add and remove them by email on **Admin → Dictionary** (`/admin/dictionary`). An email can be
  added before its owner first signs in. Matching ignores case.
- **Everyone else:** gets a 404 for the page and the API, and the navbar link isn't shown.

## Data files (never committed)

The dictionary's data is licensed for personal use, so it is **not in this repo** (`*.db` and `webapp/data/`
are git-ignored). The server reads three SQLite files from paths in settings:

| Setting | Default (inside the container) | What |
|---|---|---|
| `DICTIONARY_DB` | `data/dictionary/dictionary.db` | The dictionary (required) |
| `DICTIONARY_SOUNDS_AR` | `data/dictionary/sounds_ar.db` | Arabic recordings (optional) |
| `DICTIONARY_SOUNDS_EN` | `data/dictionary/sounds_en.db` | English recordings (optional) |

`data/` is the `subtitle-decks-data` volume, so the files survive deploys. **Admin → Dictionary** shows which of
them the server has found.

To install or update them on the server, copy your three files there under the names above, then:

```sh
sudo docker run --rm --user root -v subtitle-decks-data:/data -v "$PWD":/src alpine \
  sh -c 'mkdir -p /data/dictionary && cp /src/dictionary.db /src/sounds_ar.db /src/sounds_en.db /data/dictionary/ && chmod 644 /data/dictionary/*.db'
```

No restart is needed: the data is reread whenever `dictionary.db` changes.

## How it works

| Path | What |
|---|---|
| `app/services/dictionary_data.py` | Reads the rows the page needs as gzipped JSON (cached in memory, with an ETag), and deciphers recordings. |
| `app/services/dictionary_access.py` | `can_use_dictionary(db, user)`: admin, or email on the whitelist. |
| `app/routers/api_dictionary.py` | `GET /api/dictionary/data`, `GET /api/dictionary/sound/{id}`, and the admin whitelist API `/api/admin/dictionary-access`. |
| `app/routers/pages.py` (`/dictionary`), `app/templates/dictionary.html` | The page. |
| `app/routers/admin.py` (`/admin/dictionary`), `app/templates/admin/dictionary.html` | The whitelist admin page. |
| `src/dictionaryPage.ts` → `app/static/js/dictionary.js` | The page's script: downloads the data once (a few MB, then revalidated with the ETag), and searches it in the browser. |
| `src/dictionary/codec.ts`, `src/dictionary/search.ts` | Deciphering, the letter code to Arabic script, romanization, indexing and search. |
| `src/dictionary/lemmatize.ts` | The lemmatizer for typed Arabic (below). |
| `src/dictionary/roots.ts` | Root search (below). |
| `models.DictionaryAccess` | The whitelist table `dictionary_access` (created at startup). |

Responses are `Cache-Control: private`, so Cloudflare never caches the data or the recordings.

## Lemmatizing

`src/dictionary/lemmatize.ts` runs in the browser and needs no language model. The dictionary lists every verb's
conjugations (past, present, bi-, ha-, imperative, participles) and every word's forms (plurals, feminines), and
each of those is indexed back to its word. A typed word is matched against that index as it is, and with its clitics
taken off, least taken off first:

- a conjunction (و، ف), and the article alone or with a preposition (ال، بال، لل، كال)
- negation (ما…ش، م…ش، ـش)
- an object or indirect-object ending (ـها، ـهم، ـني، ـلي، ـله…), putting back a final ى (إداني → إدّى) or ة
  (عربيتي → عربية)

Spelling is matched loosely, the way people write: vowels and hamza forms don't matter, and a final ـوا is the
same as ـو. A hollow verb's past is also indexed with its short spelling (the table's شوفت as شفت). As a last resort
a long vowel inside the word is ignored; those matches are marked ≈ and always rank after exact ones.

The search page lists these matches first, under "Dictionary form", each with how the word was read
(ماشفتوش = شفتو + ما…ش), then the ordinary search results.

The "Include MSA and Classical" switch is on by default. In this dictionary "MSA" means "also used in MSA", and
many everyday Egyptian words (عِرِف، غِلِط) carry only that label. Egyptian entries still rank first.

## Root search

Typing a single word of 3 or 4 Arabic letters (نضر, or ن-ض-ر / ن ض ر) also lists every word built on it as a root,
under "From the root": نضر → نَضّارة; كتب → كِتاب، مَكْتَب، مَكْتَبة، كاتِب، مَكْتوب.

The dictionary doesn't record roots, so `src/dictionary/roots.ts` matches each word's unvowelled spelling (and its
forms') against a pattern built from the root: the root letters in order, with only the letters patterns add
around and between them (a prefix such as م، ت، است، ات; a long vowel or Form VIII ت after the first letter; a long
vowel before the last; an ending such as ـة، ـي، ـات، ـين). Weak letters follow the patterns too: a middle و/ي shows
as ا، و or ي (قول → قال، مَقال), a first و/ي can become Form VIII's ت (وصل → اِتَّصَل), and a doubled root (حبب)
is written once. It's a heuristic: a few words of other roots can slip in (قولون "colon" for قول).
