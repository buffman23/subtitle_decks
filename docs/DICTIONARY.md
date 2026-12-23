# Dictionary

An Egyptian Arabic dictionary at `/dictionary`, for a whitelist of users. It searches English, Arabic script
(vowels optional) and Arabizi, and shows each word's forms, meanings, conjugation tables, example sentences and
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
| `models.DictionaryAccess` | The whitelist table `dictionary_access` (created at startup). |

Responses are `Cache-Control: private`, so Cloudflare never caches the data or the recordings.
