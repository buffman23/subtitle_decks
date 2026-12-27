"""The study drills' pages: /drills (the list, sync status and API tokens) and each drill under /drills/<name>/.

A drill is a folder of static files in app/static/drills/<name>/. Its index.html is served from here rather
than as a static file so that every script and stylesheet it links gets an mtime cache-buster (?v=...): after a
deploy, phones and Cloudflare fetch the new code instead of running stale JavaScript against a new page.
"""
import os
import re

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.templating import asset_url, templates

router = APIRouter(tags=["drills"])

DRILLS_DIR = os.path.join("app", "static", "drills")
DRILLS = {
    "patterns": {
        "language": "Arabic",
        "title": "فعل pattern drill",
        "text": "Learn the فعل patterns (awzan) of verbs and nouns: type a pattern from its meaning, pick the "
        "meaning of a pattern, match words from one root, and learn the grammar terms.",
    },
    "conjugation": {
        "language": "Arabic",
        "title": "Conjugation drill",
        "text": "Fill in Egyptian Arabic verbs in sentences: past, present and bi-present, for every person, "
        "with object and indirect-object suffixes.",
    },
    "spanish-conjugation": {
        "language": "Spanish",
        "title": "Spanish conjugation drill",
        "text": "Fill in Spanish verbs in everyday sentences, starting from zero: the 24 most-used verbs in the "
        "present tense, then the preterite. New forms come in a few at a time.",
    },
    "spanish-pronouns": {
        "language": "Spanish",
        "title": "Spanish pronoun drill",
        "text": "Fill in the right pronoun in everyday sentences: subject, direct and indirect object, se lo, "
        "reflexive, possessive, after a preposition, attached (dámelo) and demonstratives.",
    },
    "spanish-numbers": {
        "language": "Spanish",
        "title": "Spanish numbers drill",
        "text": "Write numbers in Spanish words, read them back, and type the numbers you hear: 0 to millions, "
        "years, ordinals, and forms like veintiún años and doscientas personas.",
    },
}
_LINK = re.compile(r'(?P<attr>src|href)="(?P<path>[^":?#]+\.(?:js|css|webmanifest|png|svg))"')


@router.get("/drills", response_class=HTMLResponse)
async def drills_index(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    return templates.TemplateResponse(request, "drills.html", {"user": user, "drills": DRILLS})


@router.get("/drills/{name}", include_in_schema=False)
async def drill_redirect(name: str):
    if name not in DRILLS:
        raise HTTPException(status_code=404)
    return RedirectResponse(f"/drills/{name}/", status_code=308)


@router.get("/drills/{name}/", response_class=HTMLResponse)
async def drill_page(name: str):
    if name not in DRILLS:
        raise HTTPException(status_code=404)
    with open(os.path.join(DRILLS_DIR, name, "index.html"), encoding="utf-8") as f:
        html = f.read()

    def versioned(m: re.Match) -> str:
        rel = os.path.normpath(os.path.join("drills", name, m.group("path"))).replace(os.sep, "/")
        return f'{m.group("attr")}="{asset_url(rel)}"'

    return HTMLResponse(_LINK.sub(versioned, html), headers={"Cache-Control": "no-cache"})
