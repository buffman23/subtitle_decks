"""Who may use the dictionary (/dictionary): admins, and the emails on the whitelist."""
from sqlalchemy.orm import Session

from app.models import DictionaryAccess, User


def normalize_email(email: str) -> str:
    return email.strip().lower()


def can_use_dictionary(db: Session, user: User | None) -> bool:
    if user is None:
        return False
    if user.is_admin:
        return True
    email = normalize_email(user.email or "")
    return bool(email) and db.query(DictionaryAccess.id).filter(DictionaryAccess.email == email).first() is not None
