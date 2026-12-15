import sys
import tempfile
import unittest
import uuid
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import database
from main import app, startup


class ShopTest(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.enterContext(patch.object(database, "DB_PATH", Path(directory.name) / "shop.db"))
        self.client = self.enterContext(TestClient(app, base_url="https://testserver"))
        self.signup = self.client.post("/api/register", json={
            "name": "Test", "email": "shop@example.org", "password": "only-for-tests", "role": "admin"
        })
        self.assertEqual(self.signup.status_code, 201)
        self.db = self.enterContext(closing(database.get_connection()))

    def test_session(self):
        cookie = self.signup.headers["set-cookie"].lower()
        for part in ("secure", "max-age=604800", "httponly", "samesite=lax"):
            self.assertIn(part, cookie)
        token = self.client.cookies["session_token"]
        self.assertNotEqual(token, self.db.execute("SELECT token_hash FROM sessions").fetchone()[0])
        startup()
        self.assertEqual(self.client.get("/api/me").status_code, 200)
        self.client.post("/api/logout")
        self.assertEqual(self.db.execute("SELECT count(*) FROM sessions").fetchone()[0], 0)
        self.client.post("/api/login", json={"email": "shop@example.org", "password": "only-for-tests"})
        with self.db:
            self.db.execute("UPDATE sessions SET expires_at=0")
        self.assertEqual(self.client.get("/api/me").status_code, 401)

    def test_admin_feedback(self):
        payload = {"name": "Test", "email": "test@example.org", "message": "Test message"}
        for website in ("spam", ""):
            self.assertEqual(self.client.post("/api/feedback", json=dict(payload, website=website)).status_code, 201)
        for section in ("messages", "orders"):
            self.assertEqual(self.client.get("/api/admin/" + section).status_code, 403)
        with self.db:
            self.db.execute("UPDATE users SET role='admin'")
        self.assertEqual(len(self.client.get("/api/admin/messages").json()), 1)
        self.assertEqual(self.client.get("/api/admin/orders").json(), [])
        self.client.post("/api/logout")
        self.assertEqual(self.client.get("/api/admin/orders").status_code, 401)

    def test_import(self):
        self.client.post("/api/cart", json={"product_id": 1, "quantity": 3})
        body = {"import_id": str(uuid.uuid4()), "items": {"1": 4, "2": 106, "900": 1}}
        for _ in range(2):
            self.assertEqual(self.client.post("/api/cart/merge", json=body).json()["dropped"], ["2", "900"])
        items = self.client.get("/api/cart").json()["items"]
        self.assertEqual([i["quantity"] for i in items], [7, 100])

    def test_stock(self):
        for pid in (1, 2):
            body = {"product_id": pid, "quantity": 55}
            self.assertEqual(self.client.post("/api/cart", json=body).status_code, 201)
            self.assertEqual(self.client.post("/api/cart", json=body).status_code, 409)
        self.assertEqual(self.client.patch("/api/cart/1", json={"quantity": 101}).status_code, 409)
        with self.db:
            self.db.execute("UPDATE products SET stock=1 WHERE id=2")
        self.assertEqual(self.client.post("/api/orders").status_code, 409)
        self.assertEqual(self.client.get("/api/products/1").json()["stock"], 100)
        self.assertEqual(len(self.client.get("/api/cart").json()["items"]), 2)
        self.client.patch("/api/cart/2", json={"quantity": 1})
        self.assertEqual(self.client.post("/api/orders", json={"method": "pickup"}).status_code, 201)
        self.assertEqual(self.client.get("/api/products/2").json()["stock"], 0)
        self.assertEqual(self.client.get("/api/cart").json()["items"], [])

    def test_migration(self):
        with self.db:
            self.db.executescript("""
                DROP TABLE feedback_messages;
                CREATE TABLE feedback_messages(id INTEGER PRIMARY KEY, name TEXT, email TEXT,
                                               message TEXT, created_at TEXT);
                INSERT INTO feedback_messages VALUES(7,'Test','abc@example.org','Hello','2025-01-01');
                ALTER TABLE users DROP COLUMN role;
                ALTER TABLE products DROP COLUMN stock;
            """)
        startup()
        startup()
        self.assertEqual(self.db.execute("SELECT id FROM feedback_messages").fetchone()[0], 7)
        self.assertEqual(self.client.get("/api/me").json()["role"], "user")
        self.assertEqual(self.client.get("/api/products/1").json()["stock"], 100)
