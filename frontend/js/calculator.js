// Калькулятор расхода гипсовой штукатурки (страница корзины).

const AREA_LIMITS = { min: 1, max: 1000 };
const THICKNESS_LIMITS = { min: 0.5, max: 5 };

// Возвращает число или null, если значение некорректно (и тогда показывает ошибку у поля).
function readNumberField(input, fieldName, limits, unit) {
    const value = input.valueAsNumber;

    if (Number.isNaN(value)) {
        showFieldError(input, 'Введите ' + fieldName + ' числом.');
        return null;
    }
    if (value < limits.min || value > limits.max) {
        showFieldError(input, fieldName[0].toUpperCase() + fieldName.slice(1) +
            ' должна быть от ' + limits.min + ' до ' + limits.max + ' ' + unit + '.');
        return null;
    }
    return value;
}

function formatNumber(value) {
    return new Intl.NumberFormat(siteLocale, { maximumFractionDigits: 2 }).format(value);
}

function buildCalculationSteps(r) {
    const kg = translate('кг');
    return [
        formatNumber(r.areaM2) + ' × ' + formatNumber(r.thicknessCm) + ' × 10 = ' + formatNumber(r.totalKg) + ' ' + kg,
        formatNumber(r.totalKg) + ' ' + kg + ' ÷ ' + r.bagKg + ' ' + kg + ' ≈ ' +
            formatNumber(r.totalKg / r.bagKg) + ' → ' + r.bags,
        r.bags + ' × ' + formatPrice(r.price, 'RUB') + ' = ' + formatPrice(r.costRub, 'RUB'),
    ];
}

function showCalculationResult(container, result) {
    const summary = document.createElement('p');
    summary.textContent = translate('Мешков') + ': ' + result.bags + ' · ' +
        formatPrice(result.costRub, 'RUB') + ' · ' + translate('В наличии') + ': ' + result.stock;

    const title = document.createElement('p');
    title.className = 'calc-steps-title';
    title.textContent = 'Как получен результат:';

    const steps = document.createElement('ol');
    steps.className = 'calc-steps';
    buildCalculationSteps(result).forEach((text) => {
        const item = document.createElement('li');
        item.textContent = text;
        steps.appendChild(item);
    });

    const note = document.createElement('p');
    note.className = 'calc-note';
    note.textContent = 'Мешки продаются целыми, поэтому количество округляется вверх: небольшой запас лучше нехватки.';

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'btn';
    action.textContent = translate('Добавить в корзину') + ' (' + result.bags + ')';
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    if (!result.available) {
        action.disabled = true;
        status.textContent = result.bags > result.stock ? 'Недостаточно товара на складе.' : 'Лимит на один товар — 999.';
    }
    action.addEventListener('click', async () => {
        action.disabled = true;
        status.textContent = '';
        try {
            await addProduct(result.productId, result.bags, result.stock);
            status.textContent = 'Добавлено в корзину: ' + result.bags + ' шт.';
            document.dispatchEvent(new Event('cartupdated'));
        } catch (error) {
            status.textContent = error.message;
            action.disabled = false;
        }
    });
    container.replaceChildren(summary, title, steps, note, action, status);
}

function initCalculator() {
    const form = document.getElementById('calc-form');
    const areaInput = document.getElementById('area');
    const thicknessInput = document.getElementById('thickness');
    const resultBox = document.getElementById('calc-result');

    let request = 0;
    clearErrorOnInput(form);
    form.addEventListener('input', () => {
        request++;
        resultBox.textContent = 'Результат расчета появится здесь.';
    });

    const example = document.getElementById('calc-example');
    example.addEventListener('click', () => {
        areaInput.value = example.dataset.area;
        thicknessInput.value = example.dataset.thickness;
        form.requestSubmit();
    });


    form.addEventListener('submit', async (event) => {
        const current = ++request;
        event.preventDefault();
        clearFieldError(areaInput);
        clearFieldError(thicknessInput);

        const area = readNumberField(areaInput, 'площадь', AREA_LIMITS, 'м²');
        const thickness = readNumberField(thicknessInput, 'толщина слоя', THICKNESS_LIMITS, 'см');

        if (area === null || thickness === null) {
            resultBox.textContent = 'Исправьте ошибки в форме, чтобы получить расчёт.';
            focusFirstInvalidField(form);
            return;
        }
        resultBox.textContent = 'Загрузка…';
        try {
            const result = await apiFetch('/api/calculator', {
                method: 'POST', body: JSON.stringify({ area, thickness, bag_kg: 30 }),
            });
            if (request === current) showCalculationResult(resultBox, result);
        } catch (error) {
            if (request === current) resultBox.textContent = error.status === 422
                ? 'Проверьте данные в форме.' : error.message;
        }
    });
}

document.addEventListener('DOMContentLoaded', initCalculator);
