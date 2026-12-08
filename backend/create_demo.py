"""Создать демонстрационный аккаунт в базе текущего экземпляра приложения."""
import secrets
from contextlib import closing

from auth import hash_password
from database import get_connection, init_db


def main():
    init_db()
    email = "demo@example.org"
    with closing(get_connection()) as conn, conn:
        if conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone():
            print("Учётная запись уже существует. Прежний пароль сохранён.")
            return
        password = secrets.token_urlsafe(16)
        conn.execute(
            "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
            (email, "Демонстрация", hash_password(password)),
        )
    print(f"Логин: {email}\nПароль: {password}")


if __name__ == "__main__":
    main()
