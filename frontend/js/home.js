document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.querySelector('.product-grid');
    bindCardActions(grid);
    loadFavorites(grid);
    try {
        const products = await apiFetch('/api/products');
        grid.replaceChildren(...products.slice(0, 5).map(renderProductCard));
    } catch (error) {
        grid.textContent = 'Не удалось загрузить подборку. ' + error.message;
    }
});
