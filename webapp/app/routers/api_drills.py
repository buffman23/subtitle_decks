"""The study drills' API: per-user saved state, so a drill's progress follows the user across devices.

The drills themselves are static pages under /drills/ (see main.py). They work offline from localStorage and,
when the user is signed in, sync through here:

- ``GET  /api/drills/me`` — who is signed in (or not).
- ``GET  /api/drills/state/{key}`` — a saved document and its version.
- ``PUT  /api/drills/state/{key}`` — save one. ``mode: "merge"`` (progress) merges it with what's stored,
  item by item (services/drill_sync.py), and returns the result for the device to adopt. ``mode: "replace"``
  (content, or a progress reset) overwrites it; pass the ``version`` you loaded to be refused with 409 if
  someone saved in between.
- ``/api/drills/tokens`` — personal API tokens, for scripts such as the conjugation drill's MCP server.

Requests are authenticated by the site's session cookie or by ``Authorization: Bearer <token>``.
"""
import hashlib
import json
import re
import secrets
from datetime import datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models import ApiToken, DrillState, User
from app.services.drill_sync import merge

router = APIRouter(prefix="/api/drills", tags=["drills"])

KEY_PATTERN = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")
MAX_STATE_BYTES = 2_000_000


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _token_user(request: Request, db: Session) -> User | None:
    header = request.headers.get("authorization", "")
    if not header.lower().startswith("bearer "):
        return None
    row = db.query(ApiToken).filter(ApiToken.token_hash == hash_token(header[7:].strip())).first()
    if row is None:
        raise HTTPException(status_code=401, detail="Unknown API token.")
    row.last_used_at = datetime.utcnow()
    db.commit()
    return db.get(User, row.user_id)


def require_user(request: Request, db: Session) -> User:
    """The signed-in user (session cookie), or the token's user (Authorization: Bearer). 401 otherwise."""
    user = _token_user(request, db) or get_current_user(request, db)
    if user is None:
        raise HTTPException(status_code=401, detail="Sign in to sync drills.")
    return user


def _check_key(key: str) -> str:
    if not KEY_PATTERN.match(key):
        raise HTTPException(status_code=404, detail="Unknown drill key.")
    return key


class StatePut(BaseModel):
    state: dict[str, Any]
    mode: Literal["merge", "replace"] = "merge"
    version: int | None = Field(default=None, description="For replace: the version loaded; 409 if it changed")


class TokenCreate(BaseModel):
    name: str = Field(default="Conjugation drill MCP", max_length=80)


@router.get("/me")
async def me(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    return {"signed_in": user is not None, "email": user.email if user else None}


@router.get("/state/{key}")
async def get_state(key: str, request: Request, db: Session = Depends(get_db)):
    user = require_user(request, db)
    row = db.query(DrillState).filter(DrillState.user_id == user.id, DrillState.key == _check_key(key)).first()
    if row is None:
        return {"state": None, "version": 0, "updated_at": None}
    return {"state": row.state, "version": row.version, "updated_at": row.updated_at.isoformat() + "Z"}


@router.put("/state/{key}")
async def put_state(key: str, payload: StatePut, request: Request, db: Session = Depends(get_db)):
    user = require_user(request, db)
    _check_key(key)
    if len(json.dumps(payload.state, ensure_ascii=False).encode("utf-8")) > MAX_STATE_BYTES:
        raise HTTPException(status_code=413, detail="That drill state is too large.")
    row = db.query(DrillState).filter(DrillState.user_id == user.id, DrillState.key == key).first()
    if row is None:
        row = DrillState(user_id=user.id, key=key, state={}, version=0)
        db.add(row)
    if payload.mode == "replace":
        if payload.version is not None and payload.version != row.version:
            raise HTTPException(status_code=409, detail={"message": "Saved elsewhere in the meantime.", "version": row.version})
        row.state = payload.state
    else:
        row.state = merge(row.state or {}, payload.state)
    row.version = (row.version or 0) + 1
    row.updated_at = datetime.utcnow()
    db.commit()
    return {"state": row.state, "version": row.version}


@router.get("/tokens")
async def list_tokens(request: Request, db: Session = Depends(get_db)):
    user = _session_user(request, db)
    rows = db.query(ApiToken).filter(ApiToken.user_id == user.id).order_by(ApiToken.created_at).all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "created_at": r.created_at.isoformat() + "Z",
            "last_used_at": r.last_used_at.isoformat() + "Z" if r.last_used_at else None,
        }
        for r in rows
    ]


@router.post("/tokens")
async def create_token(payload: TokenCreate, request: Request, db: Session = Depends(get_db)):
    user = _session_user(request, db)
    token = "sd_" + secrets.token_urlsafe(32)
    db.add(ApiToken(user_id=user.id, name=payload.name.strip() or "API token", token_hash=hash_token(token)))
    db.commit()
    return {"token": token}


@router.delete("/tokens/{token_id}")
async def delete_token(token_id: int, request: Request, db: Session = Depends(get_db)):
    user = _session_user(request, db)
    row = db.get(ApiToken, token_id)
    if row is None or row.user_id != user.id:
        raise HTTPException(status_code=404, detail="No such token.")
    db.delete(row)
    db.commit()
    return {"deleted": token_id}


def _session_user(request: Request, db: Session) -> User:
    """Tokens are managed from the browser only: a token can't mint or revoke tokens."""
    user = get_current_user(request, db)
    if user is None:
        raise HTTPException(status_code=401, detail="Sign in to manage API tokens.")
    return user
