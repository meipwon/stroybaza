document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const container = document.querySelector('.product-detail');
    if (!id || !/^[1-9]\d*$/.test(id)) {
        container.querySelector('h1').textContent = 'Товар не указан.';
        return;
    }
    try {
        const p = await apiFetch('/api/products/' + id);
        document.title = p.name + ' | СтройБаза';
        container.querySelector('h1').textContent = p.name;
        const img = container.querySelector('img');
        img.src = p.image;
        img.alt = p.name;
        img.hidden = false;
        container.querySelector('.product-info').hidden = false;
        const price = container.querySelector('.price');
        const updatePrice = format => { price.textContent = format(p.price) + ' / ' + translate(p.unit); };
        updatePrice(amount => formatPrice(amount, 'RUB'));
        displayBrowsePrices(updatePrice);
        container.querySelector('p:not(.price)').textContent = p.description;
        const specs = container.querySelector('.specs');
        specs.replaceChildren();
        p.specs.forEach(([k, v]) => {
            const li = document.createElement('li');
            li.innerHTML = `<strong>${escapeHtml(translate(k))}:</strong> ${escapeHtml(v)}`;
            specs.appendChild(li);
        });
        const addBtn = container.querySelector('.btn');
        addBtn.addEventListener('click', async (event) => {
            event.preventDefault();
            try {
                await apiFetch('/api/cart', {
                    method: 'POST',
                    body: JSON.stringify({ product_id: p.id, quantity: 1 }),
                });
                addBtn.textContent = 'Добавлено ✓';
                setTimeout(() => (addBtn.textContent = 'Добавить в корзину'), 1500);
            } catch (error) {
                if (error.message === 'Требуется вход') {
                    window.location.href = 'login.html?next=product.html?id=' + p.id;
                } else {
                    alert(error.message);
                }
            }
        });
    } catch (error) {
        container.querySelector('h1').textContent = 'Товар не найден: ' + error.message;
    }
});