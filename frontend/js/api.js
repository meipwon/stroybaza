// Общие помощники для работы с API. Все запросы идут на тот же origin,
// поэтому cookies сессии отправляются автоматически.
async function apiFetch(path, options = {}) {
    let response;
    try {
        response = await fetch(path, {
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
            ...options,
        });
    } catch {
        throw new Error('Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте ещё раз.');
    }
    if (response.status === 204) return null;
    const text = await response.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* не JSON */ }
    if (!response.ok) {
        let message = 'Ошибка запроса (' + response.status + ')';
        if (data && data.detail) {
            message = typeof data.detail === 'string'
                ? data.detail
                : (Array.isArray(data.detail) && data.detail[0] && data.detail[0].msg)
                    ? data.detail[0].msg
                    : message;
        } else if (response.status === 404) {
            message = 'API не найден. Откройте сайт через http://127.0.0.1:8000, а не через Live Server.';
        }
        const error = new Error(message);
        error.status = response.status;
        error.field = Array.isArray(data?.detail) ? data.detail[0]?.loc?.at(-1) : undefined;
        throw error;
    }
    return data;
}

async function getCurrentUser() {
    try { return await apiFetch('/api/me'); } catch { return null; }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
function orderStatusText(status) {
    return translate({ placed: 'Оформлен', completed: 'Выполнен', cancelled: 'Отменён' }[status]);
}
