(() => {
    const byId = id => document.getElementById(id);
    const form = byId('password-form');
    const body = byId('account-body');
    window.addEventListener('pagehide', () => {
        body.hidden = true;
        form.reset();
    });
    window.addEventListener('pageshow', async () => {
        try {
            const user = await apiFetch('/api/me', { cache: 'no-store' });
            byId('profile-name').textContent = user.name;
            byId('profile-email').textContent = user.email;
            byId('joined').textContent = new Date(user.created_at.replace(' ', 'T') + 'Z').toLocaleDateString(siteLocale);
            byId('admin-link').hidden = user.role !== 'admin';
            body.hidden = false;
        } catch (error) {
            if (error.status === 401) location.replace('login.html?next=account.html');
            else byId('account-status').textContent = error.message;
        }
    });
    form.onsubmit = async event => {
        event.preventDefault();
        const errorBox = byId('password-error');
        const password = byId('new-password').value;
        errorBox.textContent = '';
        if (!byId('current').value) errorBox.textContent = 'Введите пароль.';
        else if (Array.from(password).length < 6) errorBox.textContent = 'Пароль короче 6 символов.';
        else if (password !== byId('repeat').value) errorBox.textContent = 'Пароли не совпадают.';
        else if (new TextEncoder().encode(password).length > 72) errorBox.textContent = 'Пароль длиннее 72 байт.';
        if (errorBox.textContent) return;
        const button = form.querySelector('button');
        button.disabled = true;
        try {
            await apiFetch('/api/password', {
                method: 'POST',
                body: JSON.stringify({ current_password: byId('current').value, new_password: password }),
            });
            location.replace('login.html?signedout=1');
        } catch (error) {
            errorBox.textContent = error.field ? 'Проверьте данные в форме.' : error.message;
            button.disabled = false;
        }
    };
    for (const id of ['logout', 'logout-all']) {
        byId(id).onclick = async () => {
            if (id === 'logout-all' && !confirm(translate('Выйти на всех устройствах?'))) return;
            try {
                await apiFetch('/api/' + id, { method: 'POST' });
                location.replace(id === 'logout' ? 'index.html' : 'login.html?signedout=1');
            } catch (error) {
                byId('logout-error').textContent = error.message;
            }
        };
    }
})();
