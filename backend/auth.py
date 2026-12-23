import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import Depends, Header, HTTPException
from sqlalchemy.orm import Session

from .database import get_db
from . import models

SESSION_DAYS = 30
_SCRYPT_N = 16384
_SCRYPT_R = 8
_SCRYPT_P = 1


def hash_password(password: str) -> str:
    """Hash password with per-user random salt using stdlib scrypt (zero extra dependencies)."""
    salt = secrets.token_bytes(16)
    dk = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
    )
    return f"{salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Constant-time password verification against salt$hex scrypt hash."""
    try:
        salt_hex, dk_hex = stored_hash.split("$", 1)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(dk_hex)
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=_SCRYPT_N,
            r=_SCRYPT_R,
            p=_SCRYPT_P,
        )
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def create_session(db: Session, student: models.Student) -> str:
    """Create a persistent DB-backed session token and update last_login_at."""
    now = datetime.now(timezone.utc)
    token = secrets.token_urlsafe(32)
    sess = models.AuthSession(
        token=token,
        student_id=student.id,
        created_at=now,
        expires_at=now + timedelta(days=SESSION_DAYS),
    )
    student.last_login_at = now
    db.add(sess)
    db.commit()
    return token


def _extract_bearer_token(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.strip().split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1].strip()
    return None


def get_optional_student(
    authorization: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> Optional[models.Student]:
    token = _extract_bearer_token(authorization)
    if not token:
        return None
    sess = db.query(models.AuthSession).filter(models.AuthSession.token == token).first()
    if not sess:
        return None
    now = datetime.now(timezone.utc)
    expires = sess.expires_at
    if expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires < now:
        db.delete(sess)
        db.commit()
        return None
    return db.query(models.Student).filter(models.Student.id == sess.student_id).first()


def get_current_student(
    student: Optional[models.Student] = Depends(get_optional_student),
) -> models.Student:
    if not student:
        raise HTTPException(status_code=401, detail="Authentication required. Please sign in.")
    return student
