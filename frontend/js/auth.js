function showAuthStatus(el, text, isError = false) {
    el.textContent = text;
    el.hidden = !text;
    el.classList.toggle('is-error', isError);
}

function showAuthRequestError(status, error, fallback) {
    if (error.status === 422) {
        const message = error.field === 'email'
            ? 'Введите email в формате name@example.ru.'
            : 'Проверьте данные в форме.';
        showAuthStatus(status, message, true);
    } else {
        const message = [401, 409].includes(error.status) ? error.message : fallback;
        showAuthStatus(status, message, true);
    }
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
        if (!form.elements.email.validity.valid) {
            return showAuthStatus(status, 'Введите email в формате name@example.ru.', true);
        }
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
            showAuthRequestError(status, error, 'Не удалось создать аккаунт. Попробуйте ещё раз.');
        }
    });
}

function initLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;
    const status = document.getElementById('login-status');
    const email = form.elements.email;
    const password = form.elements.password;
    clearErrorOnInput(form);

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        status.hidden = true;
        [email, password].forEach(clearFieldError);
        if (!email.value.trim()) {
            showFieldError(email, 'Введите email.');
        } else if (!email.validity.valid) {
            showFieldError(email, 'Введите email в формате name@example.ru.');
        }
        if (!password.value) {
            showFieldError(password, 'Введите пароль.');
        }
        if (form.querySelector('[aria-invalid="true"]')) {
            focusFirstInvalidField(form);
            return;
        }

        try {
            await apiFetch('/api/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: email.value.trim(),
                    password: password.value,
                }),
            });
            const next = new URLSearchParams(location.search).get('next');
            location.href = /^(index|catalog|cart)\.html$|^cart\.html#calculator$|^product\.html\?id=\d+$/.test(next)
                ? next : 'cart.html';
        } catch (error) {
            if (error.status === 422 && error.field === 'email') {
                showFieldError(email, 'Введите email в формате name@example.ru.');
                email.focus();
            } else {
                showAuthRequestError(status, error, 'Не удалось войти. Попробуйте ещё раз.');
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    renderAuthHeader();
    initRegisterForm();
    initLoginForm();
});