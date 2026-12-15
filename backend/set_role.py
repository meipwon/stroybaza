"""Выполняется владельцем базы, без публичного API для повышения прав."""
import argparse
from contextlib import closing
from database import get_connection, init_db


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("email")
    parser.add_argument("role", choices=["user", "admin"])
    args = parser.parse_args()
    init_db()
    with closing(get_connection()) as conn, conn:
        if not conn.execute("UPDATE users SET role=? WHERE email=?", (args.role, args.email)).rowcount:
            raise SystemExit("Аккаунт не найден. Проверьте адрес и DB_PATH.")
    print("Роль обновлена.")


if __name__ == "__main__":
    main()
