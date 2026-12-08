from datetime import datetime, timedelta
from typing import Optional
import secrets
from fastapi import Depends, HTTPException, status, Cookie
from passlib.context import CryptContext
from database import get_connection

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Простое in-memory хранилище сессий: token -> user_id.
# Для учебного проекта достаточно; после рестарта сервера пользователей
# попросят войти заново — это нормально и описано в README.
_sessions: dict[str, int] = {}
SESSION_COOKIE = "session_token"


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_session(user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    _sessions[token] = user_id
    return token


def drop_session(token: str) -> None:
    _sessions.pop(token, None)


def get_current_user(session_token: Optional[str] = Cookie(default=None)):
    if not session_token or session_token not in _sessions:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Требуется вход")
    user_id = _sessions[session_token]
    conn = get_connection()
    user = conn.execute(
        "SELECT id, email, name FROM users WHERE id = ?", (user_id,)
    ).fetchone()
    conn.close()
    if user is None:
        _sessions.pop(session_token, None)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="Пользователь не найден")
    return dict(user)