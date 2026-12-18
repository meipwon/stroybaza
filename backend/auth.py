from contextlib import closing
from hashlib import sha256
import time
import os
from typing import Optional
import secrets
from fastapi import HTTPException, status, Cookie
from passlib.context import CryptContext
from database import get_connection

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SESSION_TTL = 7 * 24 * 3600
SESSION_COOKIE = "session_token"


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def digest(token: str) -> str:
    return sha256(token.encode()).hexdigest()


def start_session(user_id, request, response, expected_hash=None):
    token = secrets.token_urlsafe(32)
    now = int(time.time())
    with closing(get_connection()) as conn, conn:
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
        if expected_hash and not conn.execute(
            "SELECT 1 FROM users WHERE id=? AND password_hash=?", (user_id, expected_hash)
        ).fetchone():
            raise HTTPException(401, "Войдите повторно.")
        conn.execute("INSERT INTO sessions VALUES (?, ?, ?)",
                     (digest(token), user_id, now + SESSION_TTL))
    response.set_cookie(SESSION_COOKIE, token, max_age=SESSION_TTL, **cookie_options(request))


def cookie_options(request):
    secure = request.url.scheme == "https" or bool(os.getenv("RENDER")) or os.getenv("COOKIE_SECURE") == "1"
    return dict(path="/", httponly=True, samesite="lax", secure=secure)


def drop_session(token: str) -> None:
    with closing(get_connection()) as conn, conn:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (digest(token),))


def get_current_user(session_token: Optional[str] = Cookie(default=None)):
    if session_token:
        with closing(get_connection()) as conn:
            user = conn.execute("""
                SELECT u.id, u.email, u.name, u.role, u.created_at FROM users u
                JOIN sessions s ON u.id = s.user_id
                WHERE s.token_hash = ? AND s.expires_at > ?
            """, (digest(session_token), int(time.time()))).fetchone()
            if user:
                return dict(user)
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Требуется вход")
