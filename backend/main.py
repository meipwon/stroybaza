from contextlib import closing
import json
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException, Response, Cookie
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from database import get_connection, init_db
from models import RegisterIn, LoginIn, CartAddIn, CartUpdateIn, OrderCheckoutIn, FeedbackIn
from auth import (hash_password, verify_password, create_session, drop_session,
                  get_current_user, SESSION_COOKIE)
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
def list_products(category: Optional[str] = None, sort: Optional[str] = None):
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
    conn = get_connection()
    rows = conn.execute(sql, params).fetchall()
    conn.close()
    return [row_to_product(r) for r in rows]


@app.get("/api/products/{product_id}")
def get_product(product_id: int):
    conn = get_connection()
    row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return row_to_product(row)


# ---------- Пользователи ----------
@app.post("/api/register", status_code=201)
def register(payload: RegisterIn, response: Response):
    conn = get_connection()
    exists = conn.execute("SELECT id FROM users WHERE email = ?", (payload.email,)).fetchone()
    if exists:
        conn.close()
        raise HTTPException(status_code=409, detail="Пользователь с таким email уже существует")
    cur = conn.execute(
        "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
        (payload.email, payload.name, hash_password(payload.password)),
    )
    conn.commit()
    user_id = cur.lastrowid
    conn.close()
    token = create_session(user_id)
    response.set_cookie(SESSION_COOKIE, token, httponly=True, samesite="lax")
    return {"id": user_id, "email": payload.email, "name": payload.name}


@app.post("/api/login")
def login(payload: LoginIn, response: Response):
    conn = get_connection()
    row = conn.execute(
        "SELECT id, email, name, password_hash FROM users WHERE email = ?",
        (payload.email,),
    ).fetchone()
    conn.close()
    if row is None or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")
    token = create_session(row["id"])
    response.set_cookie(SESSION_COOKIE, token, httponly=True, samesite="lax")
    return {"id": row["id"], "email": row["email"], "name": row["name"]}


@app.post("/api/logout")
def logout(response: Response, session_token: Optional[str] = Cookie(default=None)):
    if session_token:
        drop_session(session_token)
    response.delete_cookie(SESSION_COOKIE)
    return {"ok": True}


@app.get("/api/me")
def me(user=Depends(get_current_user)):
    return user


@app.post("/api/feedback", status_code=201)
def submit_feedback(payload: FeedbackIn):
    with closing(get_connection()) as conn, conn:
        conn.execute(
            "INSERT INTO feedback_messages (name, email, message) VALUES (?, ?, ?)",
            (payload.name, payload.email, payload.message),
        )
    return {"ok": True}


# ---------- Корзина (только для авторизованных) ----------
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


@app.get("/api/cart")
def get_cart(user=Depends(get_current_user)):
    conn = get_connection()
    rows = conn.execute("""
        SELECT c.product_id, c.quantity, p.name, p.price, p.unit, p.image
        FROM cart_items c
        JOIN products p ON p.id = c.product_id
        WHERE c.user_id = ?
        ORDER BY c.id
    """, (user["id"],)).fetchall()
    conn.close()
    items = [dict(r) for r in rows]
    total = sum(i["price"] * i["quantity"] for i in items)
    return {"items": items, "total": total}


@app.post("/api/cart", status_code=201)
def add_to_cart(payload: CartAddIn, user=Depends(get_current_user)):
    conn = get_connection()
    product = conn.execute("SELECT id FROM products WHERE id = ?", (payload.product_id,)).fetchone()
    if product is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Товар не найден")
    result = conn.execute("""
        INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
        ON CONFLICT(user_id, product_id) DO UPDATE
        SET quantity = cart_items.quantity + excluded.quantity
        WHERE cart_items.quantity + excluded.quantity <= 999
    """, (user["id"], payload.product_id, payload.quantity))
    if result.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=409, detail="В корзине может быть не более 999 единиц товара")
    conn.commit()
    conn.close()
    return {"ok": True}


@app.patch("/api/cart/{product_id}")
def update_cart_item(product_id: int, payload: CartUpdateIn, user=Depends(get_current_user)):
    conn = get_connection()
    row = conn.execute(
        "SELECT id FROM cart_items WHERE user_id = ? AND product_id = ?",
        (user["id"], product_id),
    ).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Товар не найден в корзине")
    conn.execute("UPDATE cart_items SET quantity = ? WHERE id = ?", (payload.quantity, row["id"]))
    conn.commit()
    conn.close()
    return {"ok": True}


@app.delete("/api/cart/{product_id}")
def remove_from_cart(product_id: int, user=Depends(get_current_user)):
    conn = get_connection()
    conn.execute("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?",
                 (user["id"], product_id))
    conn.commit()
    conn.close()
    return {"ok": True}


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
def create_order(user=Depends(get_current_user), checkout: OrderCheckoutIn | None = None):
    fulfillment = None
    if checkout:
        fulfillment = CHECKOUT_OPTIONS[checkout.method].copy()
        if checkout.method == "delivery":
            address = checkout.address.strip()
            if len(address) < 10:
                raise HTTPException(status_code=422, detail="Укажите город, улицу и номер дома.")
            fulfillment["address"] = address
    conn = get_connection()
    conn.execute("BEGIN IMMEDIATE")
    items = conn.execute("""
        SELECT c.product_id, c.quantity, p.price
        FROM cart_items c JOIN products p ON p.id = c.product_id
        WHERE c.user_id = ?
    """, (user["id"],)).fetchall()
    if not items:
        conn.close()
        raise HTTPException(status_code=400, detail="Корзина пуста")
    total = sum(i["price"] * i["quantity"] for i in items)
    cur = conn.execute("INSERT INTO orders (user_id, total) VALUES (?, ?)", (user["id"], total))
    order_id = cur.lastrowid
    if fulfillment:
        conn.execute("""
            INSERT INTO order_fulfillment (order_id, method, address, estimate, hours, payment)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (order_id, checkout.method, fulfillment["address"], fulfillment["estimate"],
              fulfillment["hours"], CHECKOUT_PAYMENT))
    conn.executemany(
        "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
        [(order_id, i["product_id"], i["quantity"], i["price"]) for i in items],
    )
    conn.execute("DELETE FROM cart_items WHERE user_id = ?", (user["id"],))
    conn.commit()
    conn.close()
    return {"order_id": order_id, "total": total}


@app.get("/api/orders")
def list_orders(user=Depends(get_current_user)):
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, total, created_at FROM orders WHERE user_id = ? ORDER BY id DESC",
        (user["id"],),
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.get("/api/orders/{order_id}")
def get_order(order_id: int, user=Depends(get_current_user)):
    conn = get_connection()
    order = conn.execute(
        "SELECT id, total, created_at FROM orders WHERE id = ? AND user_id = ?",
        (order_id, user["id"]),
    ).fetchone()
    if order is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Заказ не найден")
    items = conn.execute("""
        SELECT oi.quantity, oi.price, p.name, p.unit
        FROM order_items oi JOIN products p ON p.id = oi.product_id
        WHERE oi.order_id = ?
    """, (order_id,)).fetchall()
    fulfillment = conn.execute(
        "SELECT method, address, estimate, hours, payment FROM order_fulfillment WHERE order_id = ?",
        (order_id,),
    ).fetchone()
    conn.close()
    return {**dict(order), "items": [dict(i) for i in items],
            "fulfillment": dict(fulfillment) if fulfillment else None}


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