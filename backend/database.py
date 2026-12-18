import os
import sqlite3
from contextlib import closing
from pathlib import Path

DB_PATH = Path(os.environ.get("DB_PATH", Path(__file__).parent / "stroybaza.db"))


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    with closing(get_connection()) as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS feedback_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL,
            unit TEXT NOT NULL,
            image TEXT NOT NULL,
            description TEXT NOT NULL,
            specs TEXT NOT NULL  -- JSON-строка
        );

        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires_at);

        CREATE TABLE IF NOT EXISTS cart_imports (
            import_id TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            dropped TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS favorites (
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
            PRIMARY KEY (user_id, product_id)
        );

        CREATE TABLE IF NOT EXISTS cart_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL CHECK (quantity > 0),
            UNIQUE(user_id, product_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            total REAL NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS order_fulfillment (
            order_id INTEGER PRIMARY KEY,
            method TEXT NOT NULL CHECK (method IN ('pickup', 'delivery')),
            address TEXT NOT NULL,
            estimate TEXT NOT NULL,
            hours TEXT,
            payment TEXT NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS order_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            price REAL NOT NULL,
            FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(id)
        );
        """)

        # Обновляем также существующие базы. Повторный запуск безопасен.
        with conn:
            conn.execute("BEGIN IMMEDIATE")
            if "role" not in {r["name"] for r in conn.execute("PRAGMA table_info(users)")}:
                conn.execute("""ALTER TABLE users ADD COLUMN role TEXT NOT NULL
                                DEFAULT 'user' CHECK (role IN ('user','admin'))""")
            if "stock" not in {r["name"] for r in conn.execute("PRAGMA table_info(products)")}:
                conn.execute("""ALTER TABLE products ADD COLUMN stock INTEGER NOT NULL
                                DEFAULT 100 CHECK (stock >= 0)""")
            schema = conn.execute(
                "SELECT sql FROM sqlite_master WHERE name='feedback_messages'"
            ).fetchone()[0]
            if "AUTOINCREMENT" not in schema.upper():
                conn.execute("ALTER TABLE feedback_messages RENAME TO old_feedback")
                conn.execute("""CREATE TABLE feedback_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT (datetime('now'))
                )""")
                conn.execute("""INSERT INTO feedback_messages (id,name,email,message,created_at)
                                SELECT id,name,email,message,created_at FROM old_feedback""")
                conn.execute("DROP TABLE old_feedback")

            if "status" not in {r["name"] for r in conn.execute("PRAGMA table_info(orders)")}:
                conn.execute("""ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'placed'
                                CHECK(status IN ('placed','cancelled','completed'))""")
            if "product_name" not in {r["name"] for r in conn.execute("PRAGMA table_info(order_items)")}:
                conn.execute("ALTER TABLE order_items ADD COLUMN product_name TEXT")
                conn.execute("""UPDATE order_items SET product_name =
                                (SELECT name FROM products WHERE products.id=order_items.product_id)""")
