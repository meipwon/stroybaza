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
