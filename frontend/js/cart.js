// Корзина: состояния загрузки/ошибки/пусто/без-входа, степперы количества,
// удаление с отменой, оформление заказа и история заказов.
(() => {
    'use strict';
    if (window.__stroybaseCart) return;
    window.__stroybaseCart = true;

    const state = { items: [], orders: [], auth: false, error: null, loading: true };
    const queueCartChange = createCartQueue();
    const failedQuantities = new Set();
    let els = {};
    let toastTimer = null;
    let undoAction = null;
    let checkoutBusy = false;
    let checkoutOptions;

    const rub = (n) => formatPrice(n, 'RUB');
    const total = () => state.items.reduce((s, i) => s + i.price * i.quantity, 0);

    function boot() {
        els = {
            status: document.getElementById('cart-status'),
            auth: document.getElementById('cart-auth'),
            error: document.getElementById('cart-error'),
            errorText: document.getElementById('cart-error-text'),
            retry: document.getElementById('cart-retry'),
            empty: document.getElementById('cart-empty'),
            tableWrap: document.getElementById('cart-table-wrap'),
            body: document.getElementById('cart-body'),
            total: document.getElementById('cart-total'),
            checkout: document.getElementById('checkout-btn'),
            success: document.getElementById('order-success'),
            ordersSection: document.getElementById('orders-section'),
            ordersList: document.getElementById('orders-list'),
            ordersEmpty: document.getElementById('orders-empty'),
            toast: document.getElementById('toast'),
            toastText: document.getElementById('toast-text'),
            toastUndo: document.getElementById('toast-undo'),
            dialog: document.getElementById('checkout-dialog'),
            summary: document.getElementById('checkout-summary'),
            dialogTotal: document.getElementById('checkout-total'),
            dialogError: document.getElementById('checkout-error'),
            method: document.getElementById('checkout-method'),
            address: document.getElementById('checkout-address'),
            addressField: document.getElementById('checkout-address-field'),
            addressError: document.getElementById('checkout-address-error'),
            conditions: document.getElementById('checkout-conditions'),
            confirm: document.getElementById('checkout-confirm'),
            cancel: document.getElementById('checkout-cancel'),
        };
        if (!els.body || !els.checkout) return;

        const notice = document.getElementById('cart-import-notice');
        const retryImport = document.getElementById('cart-import');
        const params = new URLSearchParams(location.search);
        if (params.has('limited')) {
            notice.hidden = false;
            notice.textContent = 'Часть товаров недоступна. Проверьте количество в корзине.';
        }
        retryImport.onclick = () => queueCartChange(async () => {
            retryImport.disabled = true;
            notice.hidden = false;
            try {
                const dropped = await importGuestCart();
                notice.textContent = dropped.length ? 'Часть товаров недоступна. Проверьте количество в корзине.' : 'Товары перенесены.';
                await loadCart();
            } catch {
                notice.textContent = 'Не удалось перенести товары. Повторите попытку.';
            } finally {
                retryImport.disabled = false;
            }
        });
        els.retry.addEventListener('click', loadCart);
        document.addEventListener('cartupdated', () => queueCartChange(loadCart));
        els.checkout.addEventListener('click', openCheckout);
        els.cancel.addEventListener('click', () => els.dialog.close());
        els.method.addEventListener('change', renderCheckoutConditions);
        els.address.addEventListener('input', clearCheckoutAddressError);
        els.confirm.addEventListener('click', confirmOrder);
        els.toastUndo.addEventListener('click', async () => {
            const action = undoAction;
            hideToast();
            if (action && !checkoutBusy) await queueCartChange(action);
        });
        els.body.addEventListener('click', onTableClick);
        els.body.addEventListener('change', onTableChange);
        els.ordersList.addEventListener('click', onOrderClick);

        loadCart();
        loadOrders();
    }

    // ---------- Загрузка и рендер ----------
    async function loadCart() {
        failedQuantities.clear();
        state.loading = true; state.error = null; state.auth = false;
        render();
        try {
            try {
                const data = await apiFetch('/api/cart');
                state.items = data.items;
            } catch (error) {
                if (error.status !== 401) throw error;
                state.auth = true;
                const { items } = readGuestCart();
                const products = Object.keys(items).length ? await apiFetch('/api/products') : [];
                state.items = products.filter(p => items[p.id]).map(p => ({
                    ...p, product_id: p.id, quantity: items[p.id],
                }));
            }
            const retry = document.getElementById('cart-import');
            retry.hidden = state.auth || !Object.keys(readGuestCart().items).length;
        } catch (e) {
            state.items = [];
            state.error = e.message;
        } finally {
            state.loading = false;
            render();
        }
    }

    function render() {
        const { loading, auth, error, items } = state;
        const empty = !loading && !error && items.length === 0;
        els.auth.hidden = !auth;
        els.error.hidden = !error;
        if (error) els.errorText.textContent = error;
        els.empty.hidden = !empty;
        els.tableWrap.hidden = !!error || empty;
        els.checkout.disabled = loading || auth || !!error || empty;
        els.status.textContent = loading ? 'Загружаем корзину…' : 'Позиций: ' + items.length;
        if (loading) renderSkeleton(); else renderRows();
        updateTotal();
    }

    function renderSkeleton() {
        const widths = ['60%', '40%', '70%', '45%'];
        els.body.innerHTML = Array.from({ length: 3 }, () =>
            '<tr class="skeleton-row">' + widths.map(w =>
                `<td><span class="skeleton" style="width:${w}"></span></td>`).join('') + '</tr>'
        ).join('');
    }

    function renderRows() {
        els.body.innerHTML = state.items.map(item => `
            <tr data-id="${item.product_id}">
                <td class="cell-name" data-label="Товар">${escapeHtml(item.name)}<br><small>${translate("В наличии")} · ${item.stock}</small></td>
                <td data-label="Цена">${rub(item.price)}</td>
                <td data-label="Количество">
                    <div class="qty-stepper">
                        <button type="button" class="qty-btn" data-action="dec" aria-label="Уменьшить количество: ${escapeHtml(item.name)}">−</button>
                        <input class="cart-qty-input" type="number" min="1" max="${Math.min(item.stock, 999)}" value="${item.quantity}" data-id="${item.product_id}" aria-label="Количество: ${escapeHtml(item.name)}">
                        <button type="button" class="qty-btn" data-action="inc" ${item.quantity >= Math.min(999, item.stock) ? "disabled" : ""} aria-label="Увеличить количество: ${escapeHtml(item.name)}">+</button>
                    </div>
                </td>
                <td data-label="Сумма" class="cell-total">
                    <span class="item-total">${rub(item.price * item.quantity)}</span>
                    <button type="button" class="btn-icon remove-item" data-action="remove" aria-label="Удалить: ${escapeHtml(item.name)}" title="Удалить">✕</button>
                </td>
            </tr>`).join('');
    }

    function updateTotal(bump = false) {
        els.total.textContent = rub(total());
        if (bump) {
            els.total.classList.remove('bump');
            void els.total.offsetWidth;
            els.total.classList.add('bump');
        }
    }

    // ---------- Количество ----------
    function onTableClick(event) {
        if (checkoutBusy) return;
        const btn = event.target.closest('[data-action]');
        if (!btn) return;
        const id = Number(btn.closest('tr').dataset.id);
        const item = state.items.find(i => i.product_id === id);
        if (!item) return;
        if (btn.dataset.action === 'dec') setQty(id, item.quantity - 1);
        else if (btn.dataset.action === 'inc') setQty(id, item.quantity + 1);
        else if (btn.dataset.action === 'remove') queueCartChange(() => removeItem(id));
    }

    function onTableChange(event) {
        if (checkoutBusy || !event.target.matches('.cart-qty-input')) return;
        setQty(Number(event.target.dataset.id), Number(event.target.value) || 1);
    }

    function setQty(id, qty) {
        qty = Math.min(999, Math.max(1, Math.round(qty)));
        const item = state.items.find(i => i.product_id === id);
        if (!item) return;
        if (item.stock && item.quantity > item.stock && qty < item.quantity) qty = Math.min(qty, item.stock);
        if (!item.stock || qty > item.stock) {
            showToast('Недостаточно товара на складе.');
            renderRows();
            return;
        }
        if (item.quantity === qty) { renderRows(); return; }
        item.quantity = qty;
        const row = els.body.querySelector(`tr[data-id="${id}"]`);
        if (row) {
            row.querySelector('[data-action="inc"]').disabled = qty >= Math.min(999, item.stock);
            row.querySelector('.cart-qty-input').value = qty;
            row.querySelector('.item-total').textContent = rub(item.price * qty);
        }
        updateTotal(true);
        queueCartChange(async () => {
            try {
                if (state.auth) saveGuestCart({ ...readGuestCart().items, [id]: qty });
                else await apiFetch('/api/cart/' + id, { method: 'PATCH', body: JSON.stringify({ quantity: qty }) });
                failedQuantities.delete(id);
            } catch (e) {
                failedQuantities.add(id);
                console.error(e);
                showToast('Не удалось изменить количество: ' + e.message);
            }
        }, id);
    }

    // ---------- Удаление с отменой ----------
    async function removeItem(id) {
        const item = state.items.find(i => i.product_id === id);
        if (!item) return;
        state.items = state.items.filter(i => i.product_id !== id);
        render();
        try {
            if (state.auth) {
                const { items } = readGuestCart();
                delete items[id];
                saveGuestCart(items);
            } else await apiFetch('/api/cart/' + id, { method: 'DELETE' });
            failedQuantities.delete(id);
        } catch (e) {
            showToast('Не удалось удалить: ' + e.message);
            await loadCart();
            return;
        }
        showToast(`«${item.name}» — удалено из корзины.`, async () => {
            try {
                await addProduct(id, item.quantity, item.stock);
                await loadCart();
            } catch (e) {
                showToast('Не удалось вернуть товар: ' + e.message);
            }
        });
    }

    // ---------- Toast ----------
    function showToast(text, undo = null) {
        undoAction = undo;
        els.toastText.textContent = text;
        els.toastUndo.hidden = !undo;
        els.toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(hideToast, 6000);
    }
    function hideToast() {
        els.toast.hidden = true;
        undoAction = null;
        clearTimeout(toastTimer);
    }

    // ---------- Оформление заказа ----------
    function clearCheckoutAddressError() {
        els.addressError.hidden = true;
        els.address.removeAttribute('aria-invalid');
    }

    function renderCheckoutConditions() {
        const method = checkoutOptions.methods[els.method.value];
        els.addressField.hidden = els.method.value !== 'delivery';
        const location = method.address ? [method.address, method.hours] : [];
        if (els.method.value === 'delivery') location.push('Доставка бесплатная.');
        els.conditions.textContent = [...location, method.estimate, 'Оплата при получении.'].map(translate).join(' · ');
        clearCheckoutAddressError();
    }

    async function openCheckout() {
        await queueCartChange.idle();
        if (checkoutBusy || els.dialog.open || !state.items.length) return;
        if (failedQuantities.size) {
            await loadCart();
            showToast('Количество обновлено с сервера. Проверьте корзину перед заказом.');
            return;
        }
        try {
            checkoutOptions ??= await apiFetch('/api/checkout-options');
        } catch (e) {
            showToast('Не удалось загрузить условия заказа: ' + e.message);
            return;
        }
        if (els.dialog.open) return;
        els.method.value = 'pickup';
        renderCheckoutConditions();
        els.summary.replaceChildren(...state.items.map(item => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${escapeHtml(item.name)} × ${item.quantity}</span><strong>${rub(item.price * item.quantity)}</strong>`;
            return li;
        }));
        els.dialogTotal.textContent = rub(total());
        els.dialogError.hidden = true;
        els.dialog.showModal();
    }

    async function confirmOrder() {
        if (checkoutBusy) return;
        const method = els.method.value;
        const address = method === 'delivery' ? els.address.value.trim() : '';
        if (method === 'delivery' && address.length < 10) {
            els.addressError.textContent = 'Укажите город, улицу и номер дома.';
            els.addressError.hidden = false;
            els.address.setAttribute('aria-invalid', 'true');
            els.address.focus();
            return;
        }
        checkoutBusy = true;
        els.confirm.disabled = true;
        els.confirm.textContent = 'Оформляем…';
        els.dialogError.hidden = true;
        try {
            await queueCartChange.idle();
            const order = await apiFetch('/api/orders', {
                method: 'POST',
                body: JSON.stringify({ method, address }),
            });
            if (els.dialog.open) els.dialog.close();
            state.items = [];
            els.address.value = '';
            render();
            els.success.textContent = `Заказ №${order.order_id} оформлен на сумму ${rub(order.total)}. Спасибо!`;
            els.success.hidden = false;
            showToast('Заказ №' + order.order_id + ' оформлен.');
            await loadOrders();
            const orderButton = els.ordersList.querySelector('[data-order="' + order.order_id + '"]');
            if (orderButton) {
                const link = document.createElement('a');
                link.href = '#orders-section';
                link.textContent = 'Посмотреть заказ';
                link.addEventListener('click', (event) => {
                    event.preventDefault();
                    if (orderButton.getAttribute('aria-expanded') === 'false') orderButton.click();
                    orderButton.focus();
                    orderButton.scrollIntoView({ block: 'center' });
                });
                els.success.append(' ', link);
            }
        } catch (e) {
            if (e.status === 409) {
                els.dialog.close();
                await loadCart();
                showToast(e.message);
            } else if (els.dialog.open) {
                els.dialogError.textContent = e.message;
                els.dialogError.hidden = false;
            } else {
                showToast(e.message);
                loadCart();
            }
        } finally {
            checkoutBusy = false;
            els.confirm.disabled = false;
            els.confirm.textContent = 'Подтвердить заказ';
        }
    }

    // ---------- История заказов ----------
    async function loadOrders() {
        try {
            state.orders = await apiFetch('/api/orders');
            els.ordersSection.hidden = false;
            renderOrders();
        } catch {
            els.ordersSection.hidden = true;
        }
    }

    function formatDate(sql) {
        const d = new Date(String(sql).replace(' ', 'T') + 'Z');
        return isNaN(d) ? sql : d.toLocaleString(siteLocale, {
            day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        });
    }

    function renderOrders() {
        els.ordersEmpty.hidden = state.orders.length > 0;
        els.ordersList.replaceChildren(...state.orders.map(o => {
            const li = document.createElement('li');
            li.className = 'order-card';
            li.innerHTML = `
                <button type="button" class="order-head" data-order="${o.id}" aria-expanded="false">
                    <span>Заказ №${o.id}</span>
                    <span class="order-state" data-state="${o.status}">${orderStatusText(o.status)}</span>
                    <span class="order-date">${formatDate(o.created_at)}</span>
                    <span>${rub(o.total)}</span>
                </button>
                <ul class="order-items" hidden></ul>`;
            return li;
        }));
    }

    async function onOrderClick(event) {
        const cancel = event.target.closest('[data-cancel-order]');
        if (cancel) {
            if (!confirm(translate('Отменить заказ и вернуть товары на склад?'))) return;
            cancel.disabled = true;
            try {
                await apiFetch('/api/orders/' + cancel.dataset.cancelOrder + '/cancel', { method: 'POST' });
                els.success.hidden = true;
                showToast('Заказ отменён.');
            } catch (error) {
                showToast(translate(error.message));
            } finally {
                await loadOrders();
                cancel.disabled = false;
            }
            return;
        }
        const head = event.target.closest('.order-head');
        if (!head) return;
        const id = Number(head.dataset.order);
        const list = head.nextElementSibling;
        const opening = list.hidden;
        list.hidden = !opening;
        head.setAttribute('aria-expanded', String(opening));
        if (!opening) return;
        let detail;
        try {
            detail = await apiFetch('/api/orders/' + id);
        } catch {
            list.innerHTML = '<li>Не удалось загрузить состав заказа.</li>';
            return;
        }
        list.innerHTML = (detail.items || []).map(i =>
            `<li><span>${escapeHtml(i.name)} × ${i.quantity}</span><span>${rub(i.price * i.quantity)}</span></li>`).join('')
            || '<li>Состав пуст.</li>';
        const info = detail.fulfillment;
        const lines = info ? [
            ['Получение', info.method === 'delivery' ? 'Доставка' : 'Самовывоз'],
            ['Доставка', info.method === 'delivery' ? 'Бесплатно' : null],
            ['Адрес', info.address],
            ['Когда', info.estimate],
            ['Часы работы', info.hours],
            ['Оплата', info.payment],
        ] : [['', 'Способ получения и оплата для этого заказа не указаны.']];
        for (const [label, value] of lines) {
            if (!value) continue;
            const row = document.createElement('li');
            if (label) {
                const title = document.createElement('strong');
                title.textContent = label;
                row.appendChild(title);
            }
            const text = document.createElement('span');
            if (label === 'Адрес' && info?.method === 'delivery') text.dataset.userText = '';
            text.textContent = value;
            row.appendChild(text);
            list.appendChild(row);
        }
        head.querySelector('.order-state').textContent = orderStatusText(detail.status);
        head.querySelector('.order-state').dataset.state = detail.status;
        if (detail.status === 'placed') {
            const row = document.createElement('li');
            const cancel = document.createElement('button');
            cancel.type = 'button';
            cancel.className = 'btn btn-ghost';
            cancel.dataset.cancelOrder = id;
            cancel.textContent = 'Отменить заказ';
            row.append(cancel);
            list.append(row);
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
})();