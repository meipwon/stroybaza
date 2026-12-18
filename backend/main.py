from contextlib import closing
from decimal import ROUND_CEILING
from models import Calculation, OrderStatus, PasswordChange
from search import matches_product
import json
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException, Response, Cookie, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from database import get_connection, init_db
from models import RegisterIn, LoginIn, CartAddIn, CartUpdateIn, OrderCheckoutIn, FeedbackIn, CartImportIn
from auth import (hash_password, verify_password, start_session, drop_session,
                  get_current_user, SESSION_COOKIE, cookie_options)
from seed import seed_products

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR.parent / "frontend"

app = FastAPI(title="СтройБаза API")


@app.on_event("startup")
def startup():
    init_db()
    seed_products()


# ---------- Товары (публичные) ----------
def row_to_product(row) -> dict:
    d = dict(row)
    d["specs"] = json.loads(d["specs"])
    return d


@app.get("/api/products")
def list_products(category: Optional[str] = None, sort: Optional[str] = None, q: str = ""):
    sql = "SELECT * FROM products"
    params: list = []
    if category and category != "all":
        sql += " WHERE category = ?"
        params.append(category)
    if sort == "price_asc":
        sql += " ORDER BY price ASC"
    elif sort == "price_desc":
        sql += " ORDER BY price DESC"
    else:
        sql += " ORDER BY id ASC"
    with closing(get_connection()) as conn, conn:
        rows = conn.execute(sql, params).fetchall()
    return [row_to_product(r) for r in rows if matches_product(r["name"], q)]


@app.get("/api/products/{product_id}")
def get_product(product_id: int):
    with closing(get_connection()) as conn, conn:
        row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return row_to_product(row)


# ---------- Пользователи ----------
@app.post("/api/register", status_code=201)
def register(payload: RegisterIn, request: Request, response: Response):
    if len(payload.password.encode()) > 72:
        raise HTTPException(422, "Пароль длиннее 72 байт.")
    password_hash = hash_password(payload.password)
    with closing(get_connection()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        exists = conn.execute("SELECT id FROM users WHERE email = ?", (payload.email,)).fetchone()
        if exists:
            raise HTTPException(status_code=409, detail="Пользователь с таким email уже существует")
        cur = conn.execute(
            "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
            (payload.email, payload.name, password_hash),
        )
        user_id = cur.lastrowid
    start_session(user_id, request, response)
    return {"id": user_id, "email": payload.email, "name": payload.name}


@app.post("/api/login")
def login(payload: LoginIn, request: Request, response: Response):
    with closing(get_connection()) as conn, conn:
        row = conn.execute(
            "SELECT id, email, name, password_hash FROM users WHERE email = ?",
            (payload.email,),
        ).fetchone()
    if row is None or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")
    start_session(row["id"], request, response, row["password_hash"])
    return {"id": row["id"], "email": row["email"], "name": row["name"]}


@app.post("/api/logout")
def logout(request: Request, response: Response, session_token: Optional[str] = Cookie(default=None)):
    if session_token:
        drop_session(session_token)
    response.delete_cookie(SESSION_COOKIE, **cookie_options(request))
    return {"ok": True}


@app.post("/api/logout-all")
def logout_all(request: Request, response: Response, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        conn.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
    response.delete_cookie(SESSION_COOKIE, **cookie_options(request))
    return {"ok": True}


@app.post("/api/password")
def change_password(payload: PasswordChange, request: Request, response: Response,
                    user=Depends(get_current_user)):
    if len(payload.new_password.encode()) > 72:
        raise HTTPException(422, "Пароль длиннее 72 байт.")
    with closing(get_connection()) as conn, conn:
        old = conn.execute("SELECT password_hash FROM users WHERE id=?", (user["id"],)).fetchone()
        if not old or not verify_password(payload.current_password, old[0]):
            raise HTTPException(403, "Текущий пароль неверен.")
        if verify_password(payload.new_password, old[0]):
            raise HTTPException(422, "Выберите другой пароль.")
        updated = conn.execute("UPDATE users SET password_hash=? WHERE id=? AND password_hash=?",
                               (hash_password(payload.new_password), user["id"], old[0]))
        if not updated.rowcount:
            raise HTTPException(409, "Войдите повторно.")
        conn.execute("DELETE FROM sessions WHERE user_id=?", (user["id"],))
    response.delete_cookie(SESSION_COOKIE, **cookie_options(request))
    return {"ok": True}


@app.get("/api/me")
def me(user=Depends(get_current_user)):
    return user


@app.post("/api/feedback", status_code=201)
def submit_feedback(payload: FeedbackIn):
    if payload.website:
        return {"ok": True}
    with closing(get_connection()) as conn, conn:
        conn.execute(
            "INSERT INTO feedback_messages (name, email, message) VALUES (?, ?, ?)",
            (payload.name, payload.email, payload.message),
        )
    return {"ok": True}


def require_admin(user=Depends(get_current_user)):
    if user["role"] != "admin":
        raise HTTPException(403, "Доступ только для администратора")
    return user


@app.get("/api/admin/{section}", dependencies=[Depends(require_admin)])
def admin_list(section: str, response: Response, before: int | None = None):
    response.headers["Cache-Control"] = "no-store"
    if section == "orders":
        sql = """
            SELECT o.id, o.status, o.created_at, u.email, o.total, f.method, f.address,
                (SELECT group_concat(i.product_name || ' × ' || i.quantity, ', ')
                 FROM order_items i
                 WHERE i.order_id=o.id) AS items
            FROM orders o JOIN users u ON u.id=o.user_id
            LEFT JOIN order_fulfillment f ON f.order_id=o.id
            WHERE (? IS NULL OR o.id < ?) ORDER BY o.id DESC LIMIT 50
        """
    elif section == "messages":
        sql = """SELECT id, created_at, name, email, message FROM feedback_messages
                 WHERE (? IS NULL OR id < ?) ORDER BY id DESC LIMIT 50"""
    else:
        raise HTTPException(404, "Раздел не найден")
    with closing(get_connection()) as conn:
        return [dict(row) for row in conn.execute(sql, (before, before))]


# ---------- Избранное ----------
@app.get("/api/favorites")
def list_favorites(user=Depends(get_current_user)):
    with closing(get_connection()) as conn:
        return [row["product_id"] for row in conn.execute(
            "SELECT product_id FROM favorites WHERE user_id = ?", (user["id"],)
        )]


@app.put("/api/favorites/{product_id}", status_code=204)
def add_favorite(product_id: int, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        if not conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone():
            raise HTTPException(status_code=404, detail="Товар не найден")
        conn.execute("""
            INSERT INTO favorites (user_id, product_id) VALUES (?, ?)
            ON CONFLICT(user_id, product_id) DO NOTHING
        """, (user["id"], product_id))


@app.delete("/api/favorites/{product_id}", status_code=204)
def remove_favorite(product_id: int, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        conn.execute("DELETE FROM favorites WHERE user_id = ? AND product_id = ?",
                     (user["id"], product_id))


# ---------- Корзина ----------
def check_stock(quantity, stock):
    if quantity > stock:
        raise HTTPException(409, "Недостаточно товара на складе.")


@app.post("/api/cart/merge")
def merge_cart(payload: CartImportIn, user=Depends(get_current_user)):
    key = str(payload.import_id)
    uid = user["id"]
    with closing(get_connection()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        previous = conn.execute("SELECT * FROM cart_imports WHERE import_id=?", (key,)).fetchone()
        if previous:
            if previous["user_id"] != uid:
                raise HTTPException(409, "Эта корзина уже перенесена в другой аккаунт.")
            return {"dropped": json.loads(previous["dropped"])}
        dropped = []
        for pid, qty in payload.items.items():
            row = conn.execute("""
                SELECT p.stock, COALESCE(c.quantity, 0) AS quantity FROM products p
                LEFT JOIN cart_items c ON c.product_id=p.id AND c.user_id=?
                WHERE p.id=?
            """, (uid, int(pid))).fetchone()
            available = max(0, min(999, row["stock"]) - row["quantity"]) if row else 0
            if qty > available:
                dropped.append(pid)
            if available:
                conn.execute("""
                    INSERT INTO cart_items(user_id, product_id, quantity) VALUES (?, ?, ?)
                    ON CONFLICT(user_id, product_id) DO UPDATE
                    SET quantity=cart_items.quantity+excluded.quantity
                """, (uid, int(pid), min(qty, available)))
        conn.execute("INSERT INTO cart_imports VALUES (?, ?, ?)", (key, uid, json.dumps(dropped)))
    return {"dropped": dropped}


@app.get("/api/cart")
def get_cart(user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        rows = conn.execute("""
            SELECT c.product_id, c.quantity, p.name, p.price, p.unit, p.image, p.stock
            FROM cart_items c
            JOIN products p ON p.id = c.product_id
            WHERE c.user_id = ?
            ORDER BY c.id
        """, (user["id"],)).fetchall()
    items = [dict(r) for r in rows]
    total = sum(i["price"] * i["quantity"] for i in items)
    return {"items": items, "total": total}


@app.post("/api/cart", status_code=201)
def add_to_cart(payload: CartAddIn, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        product = conn.execute("""
            SELECT p.stock, COALESCE(c.quantity, 0) AS in_cart
            FROM products p LEFT JOIN cart_items c ON c.product_id=p.id AND c.user_id=?
            WHERE p.id=?
        """, (user["id"], payload.product_id)).fetchone()
        if product is None:
            raise HTTPException(status_code=404, detail="Товар не найден")
        next_qty = product["in_cart"] + payload.quantity
        check_stock(next_qty, product["stock"])
        if next_qty > 999:
            raise HTTPException(409, "Лимит на один товар — 999.")
        conn.execute("""
            INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
            ON CONFLICT(user_id, product_id) DO UPDATE
            SET quantity = cart_items.quantity + excluded.quantity
        """, (user["id"], payload.product_id, payload.quantity))
    return {"ok": True}


@app.patch("/api/cart/{product_id}")
def update_cart_item(product_id: int, payload: CartUpdateIn, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            """SELECT c.id, p.stock FROM cart_items c JOIN products p ON p.id=c.product_id
               WHERE c.user_id = ? AND c.product_id = ?""",
            (user["id"], product_id),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Товар не найден в корзине")
        check_stock(payload.quantity, row["stock"])
        conn.execute("UPDATE cart_items SET quantity = ? WHERE id = ?", (payload.quantity, row["id"]))
    return {"ok": True}


@app.delete("/api/cart/{product_id}")
def remove_from_cart(product_id: int, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        conn.execute("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?",
                     (user["id"], product_id))
    return {"ok": True}


@app.post("/api/calculator")
def calculate_plaster(payload: Calculation):
    with closing(get_connection()) as conn:
        product = conn.execute("""
            SELECT id, price, stock, specs FROM products WHERE name=? AND unit=?
        """, ("Штукатурка гипсовая", "мешок")).fetchone()
    if not product or dict(json.loads(product["specs"])).get("Вес") != f"{payload.bag_kg} кг":
        raise HTTPException(409, "Фасовка недоступна.")
    kg = payload.area * payload.thickness * 10
    bags = int((kg / payload.bag_kg).to_integral_value(rounding=ROUND_CEILING))
    return {"productId": product["id"], "areaM2": float(payload.area),
            "thicknessCm": float(payload.thickness), "totalKg": float(kg),
            "bags": bags, "bagKg": payload.bag_kg, "price": product["price"],
            "costRub": bags * product["price"], "stock": product["stock"],
            "available": bags <= min(product["stock"], 999)}


# ---------- Заказы ----------
CHECKOUT_OPTIONS = {
    "pickup": {
        "address": "г. Москва, ул. Строителей, д. 15, офис 204",
        "estimate": "Ориентировочно со следующего рабочего дня",
        "hours": "Пн–Пт 9:00–20:00, Сб–Вс 10:00–18:00",
    },
    "delivery": {
        "address": "",
        "estimate": "Ориентировочно через 1–3 рабочих дня",
        "hours": None,
    },
}
CHECKOUT_PAYMENT = "При получении"


@app.get("/api/checkout-options")
def checkout_options():
    return {"methods": CHECKOUT_OPTIONS, "payment": CHECKOUT_PAYMENT}



@app.post("/api/orders", status_code=201)
def create_order(checkout: OrderCheckoutIn, user=Depends(get_current_user)):
    fulfillment = CHECKOUT_OPTIONS[checkout.method].copy()
    if checkout.method == "delivery":
        address = checkout.address.strip()
        if len(address) < 10:
            raise HTTPException(status_code=422, detail="Укажите город, улицу и номер дома.")
        fulfillment["address"] = address
    with closing(get_connection()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        items = conn.execute("""
            SELECT c.product_id, c.quantity, p.price, p.name
            FROM cart_items c JOIN products p ON p.id = c.product_id
            WHERE c.user_id = ?
        """, (user["id"],)).fetchall()
        if not items:
            raise HTTPException(status_code=400, detail="Корзина пуста")
        for item in items:
            changed = conn.execute("""UPDATE products SET stock=stock-?
                                      WHERE id=? AND stock>=?""",
                                   (item["quantity"], item["product_id"], item["quantity"]))
            if not changed.rowcount:
                raise HTTPException(409, "Недостаточно товара на складе. Проверьте количество в корзине.")
        total = sum(i["price"] * i["quantity"] for i in items)
        cur = conn.execute("INSERT INTO orders (user_id, total) VALUES (?, ?)", (user["id"], total))
        order_id = cur.lastrowid
        conn.execute("""
            INSERT INTO order_fulfillment (order_id, method, address, estimate, hours, payment)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (order_id, checkout.method, fulfillment["address"], fulfillment["estimate"],
              fulfillment["hours"], CHECKOUT_PAYMENT))
        conn.executemany(
            "INSERT INTO order_items (order_id, product_id, quantity, price, product_name) VALUES (?, ?, ?, ?, ?)",
            [(order_id, i["product_id"], i["quantity"], i["price"], i["name"]) for i in items],
        )
        conn.execute("DELETE FROM cart_items WHERE user_id = ?", (user["id"],))
    return {"order_id": order_id, "total": total}


@app.get("/api/orders")
def list_orders(user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        rows = conn.execute(
            "SELECT id, total, created_at, status FROM orders WHERE user_id = ? ORDER BY id DESC",
            (user["id"],),
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/api/orders/{order_id}")
def get_order(order_id: int, user=Depends(get_current_user)):
    with closing(get_connection()) as conn, conn:
        order = conn.execute(
            "SELECT id, total, created_at, status FROM orders WHERE id = ? AND user_id = ?",
            (order_id, user["id"]),
        ).fetchone()
        if order is None:
            raise HTTPException(status_code=404, detail="Заказ не найден")
        items = conn.execute("""
            SELECT oi.quantity, oi.price, oi.product_name AS name, p.unit
            FROM order_items oi JOIN products p ON p.id = oi.product_id
            WHERE oi.order_id = ?
        """, (order_id,)).fetchall()
        fulfillment = conn.execute(
            "SELECT method, address, estimate, hours, payment FROM order_fulfillment WHERE order_id = ?",
            (order_id,),
        ).fetchone()
    return {**dict(order), "items": [dict(i) for i in items],
            "fulfillment": dict(fulfillment) if fulfillment else None}


def finish_order(order_id: int, status: str, owner: int | None):
    with closing(get_connection()) as conn, conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT user_id, status FROM orders WHERE id=?", (order_id,)).fetchone()
        if not row or (owner is not None and row["user_id"] != owner):
            raise HTTPException(404, "Заказ не найден")
        if row["status"] != "placed":
            raise HTTPException(409, "Статус заказа уже изменился.")
        conn.execute("UPDATE orders SET status=? WHERE id=?", (status, order_id))
        if status == "cancelled":
            items = conn.execute("SELECT quantity, product_id FROM order_items WHERE order_id=?",
                                 (order_id,)).fetchall()
            conn.executemany("UPDATE products SET stock=stock+? WHERE id=?", items)
    return {"status": status}


@app.post("/api/orders/{order_id}/cancel")
def cancel_order(order_id: int, user=Depends(get_current_user)):
    return finish_order(order_id, "cancelled", user["id"])


@app.patch("/api/admin/orders/{order_id}", dependencies=[Depends(require_admin)])
def update_order(order_id: int, payload: OrderStatus):
    return finish_order(order_id, payload.status, None)


# ---------- Раздача фронтенда ----------
app.mount("/images", StaticFiles(directory=FRONTEND_DIR / "images"), name="images")


@app.get("/")
def serve_index():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/{filename}.html")
def serve_page(filename: str):
    path = FRONTEND_DIR / f"{filename}.html"
    if not path.exists():
        raise HTTPException(status_code=404, detail="Страница не найдена")
    return FileResponse(path)


app.mount("/js", StaticFiles(directory=FRONTEND_DIR / "js"), name="js")


@app.get("/style.css")
def serve_css():
    return FileResponse(FRONTEND_DIR / "style.css")


@app.get("/logo.svg")
def serve_logo():
    return FileResponse(FRONTEND_DIR / "logo.svg")