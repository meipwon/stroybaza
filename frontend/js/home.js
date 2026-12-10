document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.querySelector('.product-grid');
    bindCardActions(grid);
    loadFavorites(grid);
    try {
        const products = await apiFetch('/api/products');
        grid.replaceChildren(...products.slice(0, 5).map(renderProductCard));
        displayBrowsePrices(format => {
            grid.querySelectorAll('.product-card').forEach(card => {
                card.querySelector('.product-card__price').textContent = format(Number(card.dataset.price));
            });
        });
    } catch (error) {
        grid.textContent = 'Не удалось загрузить подборку. ' + error.message;
    }
});
