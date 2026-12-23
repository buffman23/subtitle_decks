"""The dictionary's API, for whitelisted users only (see services/dictionary_access.py), and the
admin API for the whitelist.

- GET /api/dictionary/data: every row the page needs (gzipped JSON, a few MB; revalidated with an ETag)
- GET /api/dictionary/sound/{id}: a recording, as MP3
- GET/POST/DELETE /api/admin/dictionary-access: the whitelist

Everyone else gets 404, so the dictionary's existence isn't advertised.
"""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db, require_admin
from app.models import DictionaryAccess, User
from app.services import dictionary_data as data_files
from app.services.dictionary_access import can_use_dictionary, normalize_email

router = APIRouter(tags=["dictionary"])

PRIVATE = "private, no-cache"  # never cached by Cloudflare or other shared caches


def require_dictionary_user(request: Request, db: Session = Depends(get_db)) -> User:
    user = get_current_user(request, db)
    if not can_use_dictionary(db, user):
        raise HTTPException(status_code=404)
    return user


@router.get("/api/dictionary/data")
def dictionary_data(request: Request, _: User = Depends(require_dictionary_user)):
    try:
        p = data_files.payload()
    except data_files.DictionaryMissing as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    headers = {"ETag": p.etag, "Cache-Control": PRIVATE, "Vary": "Accept-Encoding, Cookie"}
    if request.headers.get("if-none-match") == p.etag:
        return Response(status_code=304, headers=headers)
    if "gzip" in request.headers.get("accept-encoding", ""):
        return Response(p.gzipped, media_type="application/json", headers={**headers, "Content-Encoding": "gzip"})
    return Response(p.body, media_type="application/json", headers=headers)


@router.get("/api/dictionary/sound/{sound_id}")
def dictionary_sound(sound_id: int, _: User = Depends(require_dictionary_user)):
    try:
        mp3 = data_files.sound(sound_id)
    except data_files.SoundUnavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return Response(mp3, media_type="audio/mpeg", headers={"Cache-Control": "private, max-age=604800"})


# ------------------------------------------------------------------------------------------------ admin
class AccessAdd(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    note: str = Field(default="", max_length=200)


def _row(r: DictionaryAccess, users: dict[str, User]) -> dict:
    u = users.get(r.email)
    return {
        "id": r.id,
        "email": r.email,
        "note": r.note,
        "added_by": r.added_by,
        "added_at": r.added_at.isoformat() + "Z" if r.added_at else None,
        "has_account": u is not None,
    }


@router.get("/api/admin/dictionary-access")
def list_access(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    rows = db.query(DictionaryAccess).order_by(DictionaryAccess.email).all()
    users = {normalize_email(u.email): u for u in db.query(User).filter(User.email.isnot(None)).all()}
    return [_row(r, users) for r in rows]


@router.post("/api/admin/dictionary-access")
def add_access(payload: AccessAdd, db: Session = Depends(get_db), admin: User = Depends(require_admin)):
    email = normalize_email(payload.email)
    if "@" not in email or " " in email:
        raise HTTPException(status_code=422, detail="That doesn't look like an email address.")
    row = DictionaryAccess(email=email, note=payload.note.strip(), added_by=admin.email or "", added_at=datetime.utcnow())
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=f"{email} is already on the list.")
    db.refresh(row)
    users = {normalize_email(u.email): u for u in db.query(User).filter(func.lower(User.email) == email).all()}
    return _row(row, users)


@router.delete("/api/admin/dictionary-access/{access_id}", status_code=204)
def remove_access(access_id: int, db: Session = Depends(get_db), _: User = Depends(require_admin)):
    row = db.get(DictionaryAccess, access_id)
    if row is None:
        raise HTTPException(status_code=404)
    db.delete(row)
    db.commit()
    return Response(status_code=204)
