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

function mergeCarts(server, guest) {
    const merged = {};
    const dropped = new Set();
    for (const source of [server, guest]) {
        for (const [id, quantity] of Object.entries(source)) {
            if (!/^[1-9]\d{0,14}$/.test(id) || !Number.isSafeInteger(quantity) || quantity <= 0) {
                dropped.add(id);
                continue;
            }
            const sum = (merged[id] || 0) + quantity;
            if (sum > 999) dropped.add(id);
            merged[id] = Math.min(sum, 999);
        }
    }
    return { merged, dropped: [...dropped] };
}

const guestCartKey = 'stroybaza-cart';

function readGuestCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(guestCartKey));
        if (saved?.items && typeof saved.items === 'object' && !Array.isArray(saved.items)) {
            return { import_id: saved.import_id, items: mergeCarts({}, saved.items).merged };
        }
    } catch {
        // Блокировка хранилища браузера не должна мешать работе с серверной корзиной.
    }
    return { items: {} };
}

function saveGuestCart(items) {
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
    const result = await apiFetch('/api/cart/merge', { method: 'POST', body: JSON.stringify(cart) });
    if (readGuestCart().import_id === cart.import_id) localStorage.removeItem(guestCartKey);
    return result.dropped;
}

async function addProduct(id, quantity, stock) {
    try {
        await apiFetch('/api/cart', {
            method: 'POST', body: JSON.stringify({ product_id: id, quantity }),
        });
    } catch (error) {
        if (error.status !== 401) throw error;
        const { merged, dropped } = mergeCarts(readGuestCart().items, { [id]: quantity });
        if (dropped.length || merged[id] > stock) throw new Error('Недостаточно товара на складе или превышен лимит 999.');
        saveGuestCart(merged);
    }
}

if (typeof module !== 'undefined') module.exports = { createCartQueue, mergeCarts };
