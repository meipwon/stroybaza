function saleUnit(product) {
    if (product.unit === 'мешок') {
        const weight = product.specs?.find(([key]) => key === 'Вес')?.[1];
        return weight ? 'за мешок ' + weight : 'за мешок';
    }
    const units = { 'шт.': 'штуку', 'уп.': 'упаковку', 'м²': 'м²', 'лист': 'лист', 'рулон': 'рулон' };
    return 'за ' + (units[product.unit] || product.unit);
}

const favoritesKey = 'stroybaza-favorites';
let favoriteIds = new Set();

try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey));
    if (Array.isArray(saved)) favoriteIds = new Set(saved);
} catch {
    // Кнопка работает в пределах открытой страницы, если хранилище недоступно.
}

function showFavorite(button) {
    const active = favoriteIds.has(button.dataset.favorite);
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    button.querySelector('path').setAttribute('fill', active ? 'var(--ink)' : 'none');
}

function renderProductCard(p) {
    const article = document.createElement('article');
    article.className = 'product-card';
    article.dataset.category = p.category;
    article.dataset.price = String(p.price);
    article.dataset.id = String(p.id);

    article.innerHTML = `
        <a class="product-card__media" href="product.html?id=${p.id}" tabindex="-1">
            <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" width="300" height="200" loading="lazy">
        </a>
        <div class="product-card__body">
            <h3 class="product-card__title">
                <a href="product.html?id=${p.id}">${escapeHtml(p.name)}</a>
            </h3>
            <p class="product-card__price-row">
                <span class="product-card__price">${formatPrice(p.price, 'RUB')}</span>
                <span class="product-card__unit">${escapeHtml(saleUnit(p))}</span>
            </p>
        </div>
                <div class="product-card__actions">
            <button type="button" class="btn" data-add-to-cart="${p.id}">В корзину</button>
            <button type="button" class="btn-icon" data-favorite="${p.id}" aria-label="В избранное: ${escapeHtml(p.name)}">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
                    <path d="M6 3h12v18l-6-4.5L6 21z"/>
                </svg>
            </button>
        </div>`;
    showFavorite(article.querySelector('[data-favorite]'));
    return article;
}

function bindCardActions(grid) {
    grid.addEventListener('click', async (event) => {
        // 1. Обработка кнопки "В корзину"
        const addToCartBtn = event.target.closest('[data-add-to-cart]');
        if (addToCartBtn) {
            const productId = Number(addToCartBtn.dataset.addToCart);
            try {
                await apiFetch('/api/cart', {
                    method: 'POST',
                    body: JSON.stringify({ product_id: productId, quantity: 1 }),
                });
                addToCartBtn.textContent = 'Добавлено ✓';
                addToCartBtn.style.background = 'var(--ok)'; // Визуальный отклик
                addToCartBtn.style.color = '#fff';
                setTimeout(() => {
                    addToCartBtn.textContent = 'В корзину';
                    addToCartBtn.style.background = '';
                    addToCartBtn.style.color = '';
                }, 1500);
            } catch (error) {
                if (error.message === 'Требуется вход') {
                    window.location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() || 'index.html');
                } else {
                    alert(error.message);
                }
            }
            return;
        }

        const favBtn = event.target.closest('[data-favorite]');
        if (!favBtn) return;
        const id = favBtn.dataset.favorite;
        if (favoriteIds.has(id)) favoriteIds.delete(id);
        else favoriteIds.add(id);

        showFavorite(favBtn);
        grid.dispatchEvent(new Event('favoriteschange'));
        try {
            localStorage.setItem(favoritesKey, JSON.stringify([...favoriteIds]));
        } catch {
            // Отметка уже обновлена на странице.
        }
    });
}
