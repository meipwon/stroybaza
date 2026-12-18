// Выполняем задачи последовательно. Только ещё не начатые обновления можно заменить.
function createCartQueue(log = console.error) {
    let tail = Promise.resolve();
    let latest = new Map();
    function enqueue(change, productId) {
        const batch = latest;
        const ticket = Symbol();
        if (productId === undefined) latest = new Map(); // Удаление или перезагрузка разделяет серии изменений.
        else latest.set(productId, ticket);
        tail = tail.then(() => {
            if (productId !== undefined) {
                if (batch.get(productId) !== ticket) return;
                batch.delete(productId);
            }
            return change();
        }).catch(error => { log(error); });
        return tail;
    }
    enqueue.idle = () => tail;
    return enqueue;
}

function mergeCarts(server, guest, maxQty = 999) {
    const merged = {};
    const dropped = new Set();
    for (const source of [server, guest]) {
        for (const [id, quantity] of Object.entries(source)) {
            if (!/^[1-9]\d{0,14}$/.test(id) || !Number.isSafeInteger(quantity) || quantity <= 0) {
                dropped.add(id);
                continue;
            }
            const sum = (merged[id] || 0) + quantity;
            if (sum > maxQty) dropped.add(id);
            merged[id] = Math.min(sum, maxQty);
        }
    }
    return { merged, dropped: [...dropped] };
}

function mergeGuestIntoServer(server, guest, maxQty) {
    const { merged, dropped } = mergeCarts(server, guest, maxQty);
    return { cart: merged, dropped: dropped.map(Number).filter(Number.isSafeInteger) };
}

function canAddToCart(inCart, addQty, stock, maxQty) {
    const next = inCart + addQty;
    if (next > stock) return { ok: false, reason: 'stock' };
    if (next > maxQty) return { ok: false, reason: 'limit' };
    return { ok: true, next };
}

const guestCartKey = 'stroybaza-cart';

function readGuestCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(guestCartKey));
        if (saved?.items && typeof saved.items === 'object' && !Array.isArray(saved.items)) {
            return {
                import_id: saved.import_id,
                pending: Boolean(saved.pending),
                items: mergeGuestIntoServer({}, saved.items, 999).cart,
            };
        }
    } catch {
        // Блокировка хранилища браузера не должна мешать работе с серверной корзиной.
    }
    return { items: {} };
}

function saveGuestCart(items) {
    const previous = readGuestCart();
    if (JSON.stringify(previous.items) === JSON.stringify(items)) return;
    if (previous.pending) throw new Error('Войдите, чтобы завершить перенос корзины.');
    try {
        if (!Object.keys(items).length) return localStorage.removeItem(guestCartKey);
        localStorage.setItem(guestCartKey, JSON.stringify({ import_id: crypto.randomUUID(), items }));
    } catch {
        throw new Error('Включите хранение данных сайта или войдите в аккаунт.');
    }
}

async function importGuestCart() {
    const cart = readGuestCart();
    if (!Object.keys(cart.items).length) return [];
    // Повтор после потери ответа отправляет тот же снимок с тем же ключом.
    cart.import_id ??= crypto.randomUUID();
    localStorage.setItem(guestCartKey, JSON.stringify({ ...cart, pending: true }));
    const result = await apiFetch('/api/cart/merge', { method: 'POST', body: JSON.stringify(cart) });
    const current = readGuestCart();
    if (current.import_id === cart.import_id) {
        localStorage.removeItem(guestCartKey);
    } else if (Object.keys(current.items).length) {
        // Другая вкладка успела записать изменения. Оставляем только прирост.
        const remaining = {};
        for (const [id, qty] of Object.entries(current.items)) {
            const delta = qty - (cart.items[id] || 0);
            if (delta > 0) remaining[id] = delta;
        }
        saveGuestCart(remaining);
    }
    return result.dropped;
}

async function addProduct(id, quantity, stock) {
    try {
        await apiFetch('/api/cart', {
            method: 'POST', body: JSON.stringify({ product_id: id, quantity }),
        });
    } catch (error) {
        if (error.status !== 401) throw error;
        const { items } = readGuestCart();
        const result = canAddToCart(items[id] || 0, quantity, stock, 999);
        if (!result.ok) throw new Error(result.reason === 'stock'
            ? 'Недостаточно товара на складе.' : 'Лимит на один товар — 999.');
        saveGuestCart({ ...items, [id]: result.next });
    }
}

if (typeof module !== 'undefined') {
    module.exports = { createCartQueue, mergeCarts, mergeGuestIntoServer, canAddToCart,
        readGuestCart, saveGuestCart, importGuestCart };
}
