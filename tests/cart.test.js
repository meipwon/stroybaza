const test = require('node:test');
const assert = require('node:assert/strict');
const { createCartQueue, mergeCarts } = require('../frontend/js/cart-core');

test('задачи выполняются строго по очереди', async () => {
    const queue = createCartQueue();
    const events = [];
    queue(async () => {
        events.push(1);
        await new Promise(resolve => setTimeout(resolve, 10));
        events.push(2);
    });
    await queue(() => events.push(3));
    assert.deepEqual(events, [1, 2, 3]);
});

test('ошибка логируется, следующая задача выполняется', async () => {
    const events = [];
    const queue = createCartQueue(error => events.push(error.message));
    queue(async () => { throw new Error('PATCH'); }, 1);
    await queue(() => events.push('DELETE'));
    assert.deepEqual(events, ['PATCH', 'DELETE']);
});

test('остаётся последнее обновление товара, соседние товары не теряются', async () => {
    const queue = createCartQueue();
    const events = [];
    queue(() => events.push('old'), 1);
    queue(() => events.push('other'), 2);
    queue(() => events.push('new'), 1);
    await queue.idle();
    assert.deepEqual(events, ['other', 'new']);
});

test('слияние без мутации, лимит и отбрасывание неверных значений', () => {
    const server = Object.freeze({1: 2, 2: 7, 3: 990});
    const guest = Object.freeze({1: 4, 3: 10, 4: 5, 5: -1, 6: 1.5, bad: 2});
    assert.deepEqual(mergeCarts(server, guest), {
        merged: {1: 6, 2: 7, 3: 999, 4: 5}, dropped: ['3', '5', '6', 'bad'],
    });
    assert.deepEqual(mergeCarts({1: 998}, {1: 1}), {merged: {1: 999}, dropped: []});
    assert.deepEqual(mergeCarts({}, {}), {merged: {}, dropped: []});
});

const { mergeGuestIntoServer, canAddToCart, readGuestCart, saveGuestCart, importGuestCart } =
    require('../frontend/js/cart-core');

test('перенос по заданию 1, числовые идентификаторы и заданный предел', () => {
    const server = Object.freeze({1: 2});
    const guest = Object.freeze({1: 3, 2: 1});
    assert.deepEqual(mergeGuestIntoServer(server, guest, 999), {cart: {1: 5, 2: 1}, dropped: []});
    assert.deepEqual(mergeGuestIntoServer({4: 900}, {4: 200}, 999), {cart: {4: 999}, dropped: [4]});
    assert.deepEqual(mergeGuestIntoServer(server, guest, 4), {cart: {1: 4, 2: 1}, dropped: [1]});
});

test('задание 2, приоритет склада и граница лимита', () => {
    assert.deepEqual(canAddToCart(2, 3, 10, 999), {ok: true, next: 5});
    assert.deepEqual(canAddToCart(4, 2, 5, 999), {ok: false, reason: 'stock'});
    assert.deepEqual(canAddToCart(4, 2, 5, 4), {ok: false, reason: 'stock'});
    assert.deepEqual(canAddToCart(4, 2, 6, 5), {ok: false, reason: 'limit'});
    assert.deepEqual(canAddToCart(4, 2, 6, 6), {ok: true, next: 6});
});

test('повтор после обрыва использует тот же import_id', async () => {
    const storage = new Map();
    global.localStorage = {getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k)};
    saveGuestCart({1: 2});
    const id = readGuestCart().import_id;
    saveGuestCart({1: 2});
    const sent = [];
    global.apiFetch = async (_, options) => {
        sent.push(JSON.parse(options.body).import_id);
        if (sent.length === 1) throw Error('offline');
        return { dropped: [] };
    };
    await assert.rejects(importGuestCart(), /offline/);
    assert.throws(() => saveGuestCart({1: 3}));
    await importGuestCart();
    assert.deepEqual(sent, [id, id]);
    assert.deepEqual(readGuestCart().items, {});
});
