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
        self.assertEqual(self.client.post("/api/orders", json={"method": "pickup"}).status_code, 409)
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

    def order(self):
        self.client.post("/api/cart", json={"product_id": 1, "quantity": 3})
        return self.client.post("/api/orders", json={"method": "pickup"}).json()["order_id"]

    def test_require_method(self):
        self.client.post("/api/cart", json={"product_id": 1, "quantity": 2})
        for payload in (None, {}, {"method": "delivery"}, {"method": "other"}):
            self.assertEqual(self.client.post("/api/orders", json=payload).status_code, 422)
        self.assertEqual(self.client.get("/api/cart").json()["items"][0]["quantity"], 2)
        self.assertFalse(self.client.get("/api/orders").json())

    def test_cancel_once_and_snapshot(self):
        number = self.order()
        url = f"/api/orders/{number}"
        with self.db:
            self.db.execute("UPDATE products SET name='Updated' WHERE id=1")
        self.assertEqual(self.client.get(url).json()["items"][0]["name"], "Цемент М500")
        self.assertEqual(self.client.post(url + "/cancel").status_code, 200)
        self.assertEqual(self.client.post(url + "/cancel").status_code, 409)
        self.assertEqual(self.client.get("/api/products/1").json()["stock"], 100)
        self.assertEqual(self.client.get(url).json()["status"], "cancelled")

    def test_ownership_and_completion(self):
        number = self.order()
        url = f"/api/admin/orders/{number}"
        payload = {"status": "completed"}
        self.assertEqual(self.client.patch(url, json=payload).status_code, 403)
        self.client.post("/api/register", json={"name":"Other", "email":"second@example.org", "password":"test-other"})
        self.assertEqual(self.client.post(f"/api/orders/{number}/cancel").status_code, 404)
        with self.db:
            self.db.execute("UPDATE users SET role='admin' WHERE id=2")
        self.assertEqual(self.client.patch(url, json=payload).status_code, 200)
        self.assertEqual(self.client.patch(url, json={"status":"cancelled"}).status_code, 409)
        self.assertEqual(self.client.get("/api/products/1").json()["stock"], 97)

    def test_change_password(self):
        login = {"email": "shop@example.org", "password": "only-for-tests"}
        second = self.enterContext(TestClient(app, base_url="https://testserver"))
        self.assertEqual(second.post("/api/login", json=login).status_code, 200)
        change = {"current_password":"wrong", "new_password":"new-test-password"}
        self.assertEqual(self.client.post("/api/password", json=change).status_code, 403)
        change["current_password"] = login["password"]
        self.assertEqual(self.client.post("/api/password", json=change).status_code, 200)
        self.assertEqual(second.get("/api/me").status_code, 401)
        self.assertEqual(self.client.post("/api/login", json=login).status_code, 401)
        login["password"] = change["new_password"]
        self.assertEqual(self.client.post("/api/login", json=login).status_code, 200)
        second.post("/api/login", json=login)
        self.client.post("/api/logout-all")
        self.assertEqual(second.get("/api/me").status_code, 401)

    def test_logout_flags(self):
        header = self.client.post("/api/logout").headers["set-cookie"].lower()
        for flag in ("secure", "httponly", "samesite=lax", "max-age=0", "path=/"):
            self.assertIn(flag, header)

    def test_calculator(self):
        body = {"area": 24, "thickness": 1, "bag_kg": 30}
        result = self.client.post("/api/calculator", json=body).json()
        self.assertEqual((result["bags"], result["totalKg"], result["costRub"]), (8, 240, 3200))
        for key, value in (("area", 0), ("thickness", 6), ("bag_kg", 40)):
            self.assertEqual(self.client.post("/api/calculator", json={**body, key:value}).status_code, 422)
        self.assertFalse(self.client.post("/api/calculator", json=dict(body, area=500)).json()["available"])
        self.assertEqual(self.client.post("/api/calculator", json=dict(body, area=10)).json()["bags"], 4)

    def test_search(self):
        for q in ["ЦЕМЕНТ", "cement", "水泥", "セメント", "цементі"]:
            result = self.client.get("/api/products", params={"q":q, "category":"dry", "sort":"price_desc"}).json()
            self.assertEqual(len(result), 2)
            self.assertGreaterEqual(result[0]["price"], result[1]["price"])
        self.assertEqual(self.client.get("/api/products?q=missing-item").json(), [])
