# Study drills

Two Arabic drills live on the site under `/drills`. They're plain HTML and JavaScript (no build step), work
offline from `localStorage`, and, when you're signed in, keep your progress on your account, so it follows you
between your phone and your computer.

| URL | What | Files |
|---|---|---|
| `/drills` | List of drills, sync status, API tokens | `app/templates/drills.html`, `app/routers/drills_pages.py` |
| `/drills/patterns/` | فعل pattern drill | `app/static/drills/patterns/` |
| `/drills/conjugation/` | Conjugation drill | `app/static/drills/conjugation/` |

`drills_pages.py` serves each drill's `index.html` and adds an mtime `?v=` to every script and stylesheet it
links, so a deploy is never served stale JavaScript from Cloudflare or a phone's cache. To add a drill, put its
folder under `app/static/drills/` and add it to `DRILLS` in that file.

## Sync

- **Storage:** table `drill_states` (`models.DrillState`): one JSON document per user and key.
  - `patterns`: the pattern drill's whole state.
  - `conjugation-progress`: the conjugation drill's progress.
  - `conjugation-content`: its verbs and sentences, written by the MCP server.
- **API** (`app/routers/api_drills.py`), authenticated by the session cookie or `Authorization: Bearer <token>`:
  - `GET /api/drills/me`
  - `GET /api/drills/state/{key}` returns the state and its version.
  - `PUT /api/drills/state/{key}` with `{state, mode}`:
    - `mode: "merge"`: the default; used for progress.
    - `mode: "replace"`: used for content, and for a deliberate reset. Pass `version` to get a 409 if someone
      saved in between.
- **Merge** (`app/services/drill_sync.py`, mirrored in `app/static/drills/sync.js`):
  - A per-item record (a dict with a numeric `seen`): the copy answered more times wins.
  - Lists, such as unlocked items: united.
  - Other dicts: merged key by key.
  - Anything else: the incoming value.
  - So practising on two devices never loses answers.
- **Client:** `app/static/drills/sync.js` pulls and merges when the page opens and whenever the tab becomes
  visible again, and pushes 1.5 s after each answer. Its badge in the header shows "✓ Synced", "Sign in to
  sync" or "Offline".

## Negation in the conjugation drill

- A verb's `negative.conj[tense][person]` and `negative.objects[tense][person][object]` hold its forms negated with
  ما…ش. Only the cells someone filled in are there.
- A sentence with `negative: true` asks for one of those forms. Its progress key ends in `|not`.
- The page's Affirmative / Negative / Both chips send `polarity` to `engine.js`.

`engine.js` is a port of the MCP project's scheduler: change both together, and deploy the site before adding data
of a new kind, because an older `engine.js` would check negative sentences against the affirmative forms.

## API tokens and the conjugation drill's MCP server

The conjugation drill's verbs and sentences are added by Claude through its MCP server (the separate
`conjugation-drill` project). Create a token on `/drills` (signed in). Only its SHA-256 is stored. Then give the
MCP server the site and the token, either as environment variables or in `~/.conjugation-drill.json`:

```json
{ "url": "https://subtitledecks.com", "token": "sd_..." }
```

With that set, the MCP server reads and writes the drill on the site instead of its local `data/drill.json`.
To copy the existing local drill to the site once, run `npm run upload` in that project. A token can read and
write drill state, but it can't create or delete tokens.

## Tests

```bash
cd webapp
node --test tests/drills/
```

These cover:
- the pattern drill's answer checking and data
- the conjugation engine (a port of the MCP project's TypeScript scheduler)
- the client-side merge
