"""The data behind /dictionary: its rows for the page, and its recordings.

The dictionary is an SQLite file (settings.DICTIONARY_DB) whose text is enciphered. This module reads the rows
the page needs and hands them over as they are; the page deciphers, indexes and searches them
(src/dictionary/). Recordings come from two optional sound packs (settings.DICTIONARY_SOUNDS_AR / _EN), whose
blobs are deciphered here.

The data is licensed for personal use: it's never committed, and only whitelisted users can reach it.
"""
from __future__ import annotations

import gzip
import hashlib
import json
import sqlite3
import threading
from pathlib import Path
from typing import Any

from app.config import settings


class DictionaryMissing(Exception):
    pass


class SoundUnavailable(Exception):
    pass


# The cipher for sound blobs: each byte XORed with two keys, indexed from the blob's length.
_BLOB_KEY_A = (255, 232, 193, 231, 178, 241, 169, 102, 30, 66, 62, 105, 247, 4, 150, 34, 73, 126, 85, 29, 217, 59, 19,
               212, 151, 141, 199, 181, 113, 17, 4, 222)
_BLOB_KEY_B = (67, 61, 225, 136, 28, 126, 41)

LANGUAGE_NAMES = {"ar": "Arabic", "en": "English"}

# Each table as the page reads it: a list of rows, each a list of these columns, in this order.
# "verbs" keeps the mood (perfect, imperfect, bi-…), which the page uses for the conjugation tables.
QUERIES: dict[str, str] = {
    "words": "SELECT id, language, word, element, thesaurus, rank, notes_en FROM word",
    "forms": "SELECT word_id, form, word, sound_id, language FROM form ORDER BY rowid",
    "links": "SELECT id1, id2 FROM link",
    "verbs": "SELECT word_id, mood, i, we, you_m, you_f, you_pl, he, she, they FROM verb ORDER BY rowid",
    "sections": "SELECT sect_id, language, section FROM section",
    "categories": "SELECT cat_id, sect_id, language, category FROM category",
    "examples": "SELECT id, ex_language, example, translation, ex_sound_id, tr_sound_id FROM example",
    "example_words": "SELECT word_id, example_id FROM ex_word",
}


def db_path() -> Path:
    return Path(settings.DICTIONARY_DB)


def sound_path(language: str) -> Path:
    return Path(settings.DICTIONARY_SOUNDS_AR if language == "ar" else settings.DICTIONARY_SOUNDS_EN)


def _connect(path: Path) -> sqlite3.Connection:
    # Read-only, so the file is never changed or locked for writing.
    return sqlite3.connect(f"{path.resolve().as_uri()}?mode=ro", uri=True)


class Payload:
    """The rows as JSON, gzipped once, with an ETag for the browser to revalidate against."""

    def __init__(self, body: bytes):
        self.body = body
        self.gzipped = gzip.compress(body, compresslevel=6)
        self.etag = '"' + hashlib.sha256(body).hexdigest()[:32] + '"'


_lock = threading.Lock()
_cache: tuple[Path, float, Payload] | None = None


def payload() -> Payload:
    """The dictionary's rows, read once per version of the file."""
    global _cache
    path = db_path()
    try:
        mtime = path.stat().st_mtime
    except OSError:
        raise DictionaryMissing("The dictionary isn't installed on this server yet.") from None
    with _lock:
        if _cache is None or _cache[0] != path or _cache[1] != mtime:
            _cache = (path, mtime, Payload(_read(path)))
        return _cache[2]


def _read(path: Path) -> bytes:
    db = _connect(path)
    try:
        version = db.execute("SELECT version, date FROM version").fetchone()
        tables: dict[str, Any] = {name: [list(row) for row in db.execute(sql)] for name, sql in QUERIES.items()}
    finally:
        db.close()
    body = {"version": list(version) if version else None, **tables}
    return json.dumps(body, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def installed() -> dict[str, bool]:
    """Which data files are on the server, for the admin page."""
    return {
        "dictionary": db_path().is_file(),
        "sounds_ar": sound_path("ar").is_file(),
        "sounds_en": sound_path("en").is_file(),
    }


def sound_language(sound_id: int) -> str:
    """Arabic recordings have ids above 1,000,000, English ones below."""
    return "ar" if sound_id > 1_000_000 else "en"


def decrypt_blob(blob: bytes) -> bytes:
    n = len(blob)
    return bytes(b ^ _BLOB_KEY_A[(n + i) % 32] ^ _BLOB_KEY_B[(n + i) % 7] for i, b in enumerate(blob))


def sound(sound_id: int) -> bytes:
    """A recording, as MP3."""
    language = sound_language(sound_id)
    pack = sound_path(language)
    if not pack.is_file():
        raise SoundUnavailable(f"The {LANGUAGE_NAMES[language]} recordings aren't installed on this server.")
    db = _connect(pack)
    try:
        row = db.execute(f"SELECT sound FROM sound_{language} WHERE sound_id = ?", (sound_id,)).fetchone()
    except sqlite3.Error as exc:
        raise SoundUnavailable(f"Couldn't read the {LANGUAGE_NAMES[language]} recordings: {exc}") from exc
    finally:
        db.close()
    if row is None or not isinstance(row[0], bytes) or not row[0]:
        raise SoundUnavailable(f"There's no recording {sound_id}.")
    return decrypt_blob(row[0])
