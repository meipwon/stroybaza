async function initCatalog() {
    const grid = document.querySelector('.product-grid');
    const filterForm = document.getElementById('filter-form');
    const categorySelect = document.getElementById('category');
    const sortSelect = document.getElementById('sort');
    const resultsCount = document.getElementById('results-count');
    const noResults = document.getElementById('no-results');
    const currencySelect = document.getElementById('currency');
    const ratesStatus = document.getElementById('rates-status');
    const ratesRetry = document.getElementById('rates-retry');

    let products = [];
    let currencyRates = null;

    async function loadProducts() {
        try {
            const params = new URLSearchParams({
                category: categorySelect.value,
                sort: sortSelect.value,
            });
            products = await apiFetch('/api/products?' + params.toString());
            render();
        } catch (error) {
            resultsCount.textContent = 'Не удалось загрузить товары: ' + error.message;
            grid.replaceChildren();
            noResults.hidden = true;
        }
    }

    function render() {
        grid.replaceChildren();
        products.forEach((p) => grid.appendChild(renderProductCard(p)));
        resultsCount.textContent = 'Найдено товаров: ' + products.length;
        noResults.hidden = products.length > 0;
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
            currencySelect.disabled = false;
            ratesStatus.classList.remove('is-loading', 'is-error');
            ratesStatus.textContent = 'Курсы ЦБ РФ на ' +
                currencyRates.date.toLocaleDateString('ru-RU');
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
        loadProducts();
    });
    
    currencySelect.addEventListener('change', renderPrices);
    ratesRetry.addEventListener('click', loadRates);

    bindCardActions(grid);
    loadProducts();
    loadRates();
}

document.addEventListener('DOMContentLoaded', initCatalog);
