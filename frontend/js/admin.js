(() => {
    const table = document.querySelector('.admin-page table');
    const status = document.getElementById('admin-status');
    const more = document.getElementById('more');
    const buttons = document.querySelectorAll('[data-section]');
    let current;
    let before;
    async function load(section, append = false) {
        current = section;
        buttons.forEach(button => {
            button.disabled = true;
            button.setAttribute('aria-pressed', button.dataset.section === section);
        });
        more.hidden = true;
        status.textContent = 'Загрузка…';
        const orders = section === 'orders';
        if (!append) {
            table.hidden = true;
            table.caption.textContent = orders ? 'Заказы' : 'Сообщения';
            table.tBodies[0].replaceChildren();
            table.tHead.replaceChildren();
            const header = table.tHead.insertRow();
            const columns = orders ? ['Товары', 'Получение', 'Сумма'] : ['Имя', 'Сообщение'];
            for (const label of ['№', 'Дата', 'Электронная почта', ...columns]) {
                const th = document.createElement('th');
                th.scope = 'col';
                th.textContent = label;
                header.append(th);
            }
        }
        try {
            const rows = await apiFetch('/api/admin/' + section + (append ? '?before=' + before : ''));
            for (const row of rows) {
                const tr = table.tBodies[0].insertRow();
                const date = new Date(row.created_at.replace(' ', 'T') + 'Z').toLocaleString(siteLocale);
                const method = row.method === 'delivery' ? 'Доставка' : 'Самовывоз';
                const details = orders
                    ? [row.items, row.method ? translate(method) + ' · ' + row.address : '—', row.total + ' ₽']
                    : [row.name, row.message];
                for (const value of [row.id, date, row.email, ...details]) tr.insertCell().textContent = value;
                before = row.id;
            }
            table.hidden = !table.tBodies[0].rows.length;
            status.textContent = table.hidden ? 'Записей пока нет.' : '';
            more.hidden = rows.length < 50;
        } catch (error) {
            table.hidden = true;
            table.tBodies[0].replaceChildren();
            status.textContent = error.message;
        } finally {
            buttons.forEach(button => { button.disabled = false; });
        }
    }
    buttons.forEach(button => { button.onclick = () => load(button.dataset.section); });
    more.onclick = () => load(current, true);
    window.addEventListener('pageshow', () => load('orders'));
    window.addEventListener('pagehide', () => table.tBodies[0].replaceChildren());
})();
