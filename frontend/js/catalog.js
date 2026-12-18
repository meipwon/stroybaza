async function initCatalog() {
    const grid = document.querySelector('.product-grid');
    const filterForm = document.getElementById('filter-form');
    const searchInput = document.getElementById('product-search');
    const favoritesOnly = document.getElementById('favorites-only');
    const categorySelect = document.getElementById('category');
    const sortSelect = document.getElementById('sort');
    const resultsCount = document.getElementById('results-count');
    const noResults = document.getElementById('no-results');
    const currencySelect = document.getElementById('currency');
    const ratesStatus = document.getElementById('rates-status');
    const ratesRetry = document.getElementById('rates-retry');

    favoritesOnly.checked = new URLSearchParams(location.search).get('favorites') === '1';
    let products = null;
    let latestRequest = 0;
    let currencyRates = null;
    let preferredCurrency = siteCurrency;

    async function loadProducts() {
        const request = ++latestRequest;
        try {
            const params = new URLSearchParams({
                category: categorySelect.value,
                sort: sortSelect.value,
                q: searchInput.value.trim(),
            });
            const result = await apiFetch('/api/products?' + params.toString());
            if (request !== latestRequest) return;
            products = result;
            render();
        } catch {
            if (request !== latestRequest) return;
            products = null;
            resultsCount.textContent = 'Не удалось загрузить товары. Проверьте подключение к интернету и попробуйте ещё раз.';
            grid.replaceChildren();
            noResults.hidden = true;
        }
    }

    function render() {
        if (!products) return;
        const query = searchInput.value.trim();
        const matches = products.filter(product =>
            !favoritesOnly.checked || favoriteIds.has(String(product.id))
        );
        grid.replaceChildren(...matches.map(renderProductCard));
        resultsCount.textContent = 'Найдено товаров: ' + matches.length;
        noResults.hidden = matches.length > 0;
        noResults.textContent = favoritesOnly.checked && !query && categorySelect.value === 'all'
            ? 'Отметьте товары значком закладки, чтобы увидеть их здесь.'
            : 'По выбранным условиям ничего не найдено.';
        renderPrices();
    }

    function renderPrices() {
        const currency = currencySelect.value;
        grid.querySelectorAll('.product-card').forEach((card) => {
            const priceRub = Number(card.dataset.price);
            const amount = currencyRates
                ? convertFromRubles(priceRub, currency, currencyRates.rates)
                : priceRub;
            card.querySelector('.product-card__price').textContent =
                formatPrice(amount, currencyRates ? currency : 'RUB');
        });
    }

    async function loadRates() {
        ratesRetry.hidden = true;
        ratesStatus.textContent = 'Загружаем курсы валют ЦБ РФ…';
        ratesStatus.classList.add('is-loading');
        currencySelect.disabled = true;
        try {
            currencyRates = await fetchCurrencyRates();
            for (const option of currencySelect.options) {
                option.disabled = !currencyRates.rates[option.value];
            }
            if (!currencyRates.rates[preferredCurrency]) {
                currencySelect.value = 'RUB';
                currencySelect.disabled = false;
                ratesStatus.classList.remove('is-loading');
                ratesStatus.classList.add('is-error');
                ratesStatus.textContent = 'Не удалось загрузить курсы. Цены в рублях.';
                ratesRetry.hidden = false;
                renderPrices();
                return;
            }
            currencySelect.value = preferredCurrency;
            currencySelect.disabled = false;
            renderPrices();
            ratesStatus.classList.remove('is-loading', 'is-error');
            ratesStatus.textContent = 'Курсы ЦБ РФ на ' +
                currencyRates.date.toLocaleDateString(siteLocale);
        } catch {
            currencyRates = null;
            currencySelect.value = 'RUB';
            currencySelect.disabled = true;
            renderPrices();
            ratesStatus.classList.remove('is-loading');
            ratesStatus.classList.add('is-error');
            ratesStatus.textContent = 'Не удалось загрузить курсы. Цены в рублях.';
            ratesRetry.hidden = false;
        }
    }

    filterForm.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(searchTimer);
        loadProducts();
    });
    
    let searchTimer;
    searchInput.addEventListener('input', () => {
        latestRequest++;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(loadProducts, 200);
    });
    favoritesOnly.addEventListener('change', render);
    grid.addEventListener('favoriteschange', () => {
        if (!favoritesOnly.checked) return;
        render();
        (grid.querySelector('[data-favorite]') || favoritesOnly).focus();
    });

    currencySelect.addEventListener('change', () => {
        preferredCurrency = currencySelect.value;
        renderPrices();
    });
    ratesRetry.addEventListener('click', loadRates);

    bindCardActions(grid);
    loadFavorites(grid);
    loadProducts();
    loadRates();
}

document.addEventListener('DOMContentLoaded', initCatalog);
