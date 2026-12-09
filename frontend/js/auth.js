function showAuthStatus(el, text, isError = false) {
    el.textContent = text;
    el.hidden = !text;
    el.classList.toggle('is-error', isError);
}

async function renderAuthHeader() {
    const holder = document.getElementById('auth-slot');
    if (!holder) return;
    const user = await getCurrentUser();

    if (!user) return;

    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';

    logoutBtn.textContent = 'Выйти';
    logoutBtn.addEventListener('click', async () => {
        await apiFetch('/api/logout', { method: 'POST' });
        location.href = 'index.html';
    });
    holder.replaceChildren(logoutBtn);
}

function initRegisterForm() {
    const form = document.getElementById('register-form');
    if (!form) return;
    const status = document.getElementById('register-status');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        status.hidden = true;

        const name = form.elements.name.value.trim();
        const email = form.elements.email.value.trim();
        const password = form.elements.password.value;
        const confirm = form.elements.confirm.value;

        if (name.length < 2) return showAuthStatus(status, 'Имя слишком короткое.', true);
        if (!email.includes('@')) return showAuthStatus(status, 'Введите корректный email.', true);
        if (password.length < 6) return showAuthStatus(status, 'Пароль короче 6 символов.', true);
        if (password !== confirm) return showAuthStatus(status, 'Пароли не совпадают.', true);

        try {
            await apiFetch('/api/register', {
                method: 'POST',
                body: JSON.stringify({ name, email, password }),
            });
            const next = new URLSearchParams(location.search).get('next');
            location.href = /^(index|catalog|cart)\.html$|^cart\.html#calculator$|^product\.html\?id=\d+$/.test(next)
                ? next : 'cart.html';
        } catch (error) {
            showAuthStatus(status, error.message, true);
        }
    });
}

function initLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;
    const status = document.getElementById('login-status');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        status.hidden = true;
        try {
            await apiFetch('/api/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: form.elements.email.value.trim(),
                    password: form.elements.password.value,
                }),
            });
            const next = new URLSearchParams(location.search).get('next');
            location.href = /^(index|catalog|cart)\.html$|^cart\.html#calculator$|^product\.html\?id=\d+$/.test(next)
                ? next : 'cart.html';
        } catch (error) {
            showAuthStatus(status, error.message, true);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    renderAuthHeader();
    initRegisterForm();
    initLoginForm();
});