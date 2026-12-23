from datetime import datetime
from sqlalchemy import Integer, String, DateTime, ForeignKey, UniqueConstraint, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.types import JSON

from app.database import Base


class LanguageRow(Base):
    __tablename__ = "languages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String, unique=True)
    name: Mapped[str] = mapped_column(String)


class AppSetting(Base):
    """Key/value store for general, admin-configurable application settings.

    Values are stored as strings; typed accessors live in
    app.services.app_settings.
    """
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String, primary_key=True)
    value: Mapped[str] = mapped_column(String, nullable=False)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String, unique=True, index=True)
    picture: Mapped[str | None] = mapped_column(String, nullable=True)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, server_default="0")
    # Per-user upload size cap in bytes; NULL means "use the global default".
    max_upload_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime | None] = mapped_column(DateTime, default=datetime.utcnow, nullable=True)

    ignore_list_entries: Mapped[list["IgnoreListEntry"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    sessions: Mapped[list["AnalysisSession"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    # Shares this user has *received* (sessions shared with them by others).
    received_shares: Mapped[list["SessionShare"]] = relationship(
        foreign_keys="SessionShare.shared_with_user_id",
        back_populates="shared_with_user",
        cascade="all, delete-orphan",
    )
    card_drafts: Mapped[list["CardDraft"]] = relationship(cascade="all, delete-orphan")
    drill_states: Mapped[list["DrillState"]] = relationship(cascade="all, delete-orphan")
    api_tokens: Mapped[list["ApiToken"]] = relationship(cascade="all, delete-orphan")


class IgnoreListEntry(Base):
    __tablename__ = "ignore_list_entries"
    __table_args__ = (UniqueConstraint("user_id", "word", "language_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))
    word: Mapped[str] = mapped_column(String)
    language_id: Mapped[int] = mapped_column(Integer, ForeignKey("languages.id"))

    user: Mapped["User"] = relationship(back_populates="ignore_list_entries")
    language_row: Mapped["LanguageRow"] = relationship()

    @property
    def language(self) -> str:
        return self.language_row.code


class AnalysisSession(Base):
    __tablename__ = "analysis_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))
    name: Mapped[str] = mapped_column(String)
    language_id: Mapped[int] = mapped_column(Integer, ForeignKey("languages.id"))
    srt_filename: Mapped[str] = mapped_column(String)
    subtitles: Mapped[list | None] = mapped_column(JSON, nullable=True)
    native_subtitles: Mapped[list | None] = mapped_column(JSON, nullable=True)
    results: Mapped[list] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    # When True, the session is featured on the public /demo page (admin-managed).
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, server_default="0")

    user: Mapped["User"] = relationship(back_populates="sessions")
    language_row: Mapped["LanguageRow"] = relationship()
    # Recipients this session has been shared with. Deleting the session (by its
    # owner) cascades these away so no orphaned share rows remain.
    shares: Mapped[list["SessionShare"]] = relationship(
        back_populates="session", cascade="all, delete-orphan"
    )
    card_drafts: Mapped[list["CardDraft"]] = relationship(cascade="all, delete-orphan")

    @property
    def language(self) -> str:
        return self.language_row.code


class DefinitionCache(Base):
    """Cached Wiktionary definitions for one lemma (see services/dictionary.py).

    `entries` is [{pos, definitions: [str]}]; an empty list caches "no entry".
    `lemma` is the normalized lookup key (e.g. Arabic with diacritics stripped).
    """
    __tablename__ = "definition_cache"
    __table_args__ = (UniqueConstraint("language_code", "lemma"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    language_code: Mapped[str] = mapped_column(String)
    lemma: Mapped[str] = mapped_column(String)
    entries: Mapped[list] = mapped_column(JSON)
    fetched_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class SessionShare(Base):
    """Grants a user read access to an AnalysisSession owned by someone else.

    A pure join row — the owner is known via AnalysisSession.user_id, so this
    only records who the session is shared *with*. No session data is duplicated.
    """
    __tablename__ = "session_shares"
    __table_args__ = (UniqueConstraint("session_id", "shared_with_user_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("analysis_sessions.id"))
    shared_with_user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    session: Mapped["AnalysisSession"] = relationship(back_populates="shares")
    shared_with_user: Mapped["User"] = relationship(
        foreign_keys=[shared_with_user_id], back_populates="received_shares"
    )


class CardDraft(Base):
    """In-progress card creation for one (analysis session, user).

    `selected_lemmas` is the word selection from the results table, in table
    order. `cards` maps lemma -> {word, native, definition, example_foreign,
    example_native, example_sub_index, native_sub_index, image, audio}, where
    image/audio are {id, name, mime} references to files uploaded under
    CARD_MEDIA_DIR/<draft id>/ (see routers/api_anki.py). `current_step` is
    0 for the deck-name step, then 1..N for each selected lemma.
    """
    __tablename__ = "card_drafts"
    __table_args__ = (UniqueConstraint("session_id", "user_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[int] = mapped_column(Integer, ForeignKey("analysis_sessions.id"))
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"))
    selected_lemmas: Mapped[list] = mapped_column(JSON, default=list)
    deck_name: Mapped[str | None] = mapped_column(String, nullable=True)
    current_step: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    cards: Mapped[dict] = mapped_column(JSON, default=dict)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class DrillState(Base):
    """One saved JSON document per user and drill key, e.g. "patterns" (the pattern drill's progress),
    "conjugation-content" (verbs + sentences) or "conjugation-progress". Progress documents are merged on
    save so several devices can practise without overwriting each other; content documents are replaced,
    guarded by ``version`` (see routers/api_drills.py)."""
    __tablename__ = "drill_states"
    __table_args__ = (UniqueConstraint("user_id", "key"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), index=True)
    key: Mapped[str] = mapped_column(String)
    state: Mapped[dict] = mapped_column(JSON)
    version: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ApiToken(Base):
    """A personal token for scripts (the conjugation drill's MCP server) to use the drills API as this user.
    Only the SHA-256 of the token is stored; the token itself is shown once, when created."""
    __tablename__ = "api_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), index=True)
    name: Mapped[str] = mapped_column(String)
    token_hash: Mapped[str] = mapped_column(String, unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class DictionaryAccess(Base):
    """The dictionary whitelist: who may use /dictionary (admins always may). Kept by email, so someone can be
    added before they first sign in. Managed on /admin/dictionary."""
    __tablename__ = "dictionary_access"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String, unique=True, index=True)
    note: Mapped[str] = mapped_column(String, default="", nullable=False)
    added_by: Mapped[str] = mapped_column(String, default="", nullable=False)
    added_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
