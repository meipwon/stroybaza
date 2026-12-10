// Калькулятор расхода гипсовой штукатурки (страница корзины).

const CONSUMPTION_KG_PER_M2_PER_CM = 10;
const BAG_WEIGHT_KG = 30;
const BAG_PRICE_RUB = 400;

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

function calculatePlaster(areaM2, thicknessCm) {
    const kgPerM2 = thicknessCm * CONSUMPTION_KG_PER_M2_PER_CM;
    const totalKg = areaM2 * kgPerM2;
    const bagsExact = totalKg / BAG_WEIGHT_KG;
    const bags = Math.ceil(bagsExact);
    return { areaM2, thicknessCm, kgPerM2, totalKg, bagsExact, bags, costRub: bags * BAG_PRICE_RUB };
}

function formatNumber(value) {
    return new Intl.NumberFormat(siteLocale, { maximumFractionDigits: 2 }).format(value);
}

// Шаги расчёта: формула, подстановка чисел и результат каждого действия.
function buildCalculationSteps(r) {
    if (siteLanguage !== 'ru') {
        return [
            `Coverage per m²: ${CONSUMPTION_KG_PER_M2_PER_CM} kg × ${formatNumber(r.thicknessCm)} cm = ${formatNumber(r.kgPerM2)} kg/m².`,
            `Plaster needed: ${formatNumber(r.kgPerM2)} kg/m² × ${formatNumber(r.areaM2)} m² = ${formatNumber(r.totalKg)} kg.`,
            `Bags needed: ${formatNumber(r.totalKg)} kg ÷ ${BAG_WEIGHT_KG} kg = ${formatNumber(r.bagsExact)}. Round up to ${r.bags}.`,
            `Cost: ${r.bags} × ${formatPrice(BAG_PRICE_RUB, 'RUB')} = ${formatPrice(r.costRub, 'RUB')}.`,
        ];
    }
    return [
        'Расход на 1 м² при слое ' + formatNumber(r.thicknessCm) + ' см: ' +
            CONSUMPTION_KG_PER_M2_PER_CM + ' кг × ' + formatNumber(r.thicknessCm) + ' см = ' +
            formatNumber(r.kgPerM2) + ' кг/м².',
        'Всего штукатурки на всю площадь: ' + formatNumber(r.kgPerM2) + ' кг/м² × ' +
            formatNumber(r.areaM2) + ' м² = ' + formatNumber(r.totalKg) + ' кг.',
        'Количество мешков: ' + formatNumber(r.totalKg) + ' кг ÷ ' + BAG_WEIGHT_KG + ' кг = ' +
            formatNumber(r.bagsExact) + ', округляем вверх до ' + r.bags + '.',
        'Стоимость: ' + r.bags + ' (число мешков) × ' + formatPrice(BAG_PRICE_RUB, 'RUB') +
            ' (цена мешка) = ' + formatPrice(r.costRub, 'RUB') + '.',
    ];
}

function showCalculationResult(container, result) {
    const summary = document.createElement('p');
    summary.textContent = 'Потребуется около ' + Math.ceil(result.totalKg) + ' кг штукатурки. ' +
        'Мешков по ' + BAG_WEIGHT_KG + ' кг: ' + result.bags + '. ' +
        'Стоимость: ' + formatPrice(result.costRub, 'RUB') + '.';

    if (siteLanguage !== 'ru') {
        summary.textContent = `You need about ${Math.ceil(result.totalKg)} kg of plaster, or ${result.bags} bags of ${BAG_WEIGHT_KG} kg. Total: ${formatPrice(result.costRub, 'RUB')}.`;
    }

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
    action.textContent = 'Добавить в корзину (' + result.bags + ' шт.)';
    action.setAttribute('aria-label', 'Добавить в корзину мешки штукатурки: ' + result.bags);
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    action.addEventListener('click', async () => {
        action.disabled = true;
        status.textContent = '';
        try {
            const products = await apiFetch('/api/products?category=dry');
            const plaster = products.find((product) =>
                product.name === 'Штукатурка гипсовая' && product.unit === 'мешок');
            if (!plaster) throw new Error('Штукатурка сейчас недоступна в каталоге.');

            await apiFetch('/api/cart', {
                method: 'POST',
                body: JSON.stringify({ product_id: plaster.id, quantity: result.bags }),
            });
            status.textContent = 'Добавлено в корзину: ' + result.bags + ' шт.';
            document.dispatchEvent(new Event('cartupdated'));
        } catch (error) {
            if (error.message === 'Требуется вход') {
                const login = document.createElement('a');
                login.href = 'login.html?next=cart.html%23calculator';
                login.textContent = 'Войти, чтобы добавить штукатурку';
                status.replaceChildren(login);
            } else {
                status.textContent = error.message;
            }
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

    clearErrorOnInput(form);
    form.addEventListener('input', () => {
        resultBox.textContent = 'Результат расчета появится здесь.';
    });

    const example = document.getElementById('calc-example');
    example.addEventListener('click', () => {
        areaInput.value = example.dataset.area;
        thicknessInput.value = example.dataset.thickness;
        form.requestSubmit();
    });


    form.addEventListener('submit', (event) => {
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
        showCalculationResult(resultBox, calculatePlaster(area, thickness));
    });
}

document.addEventListener('DOMContentLoaded', initCalculator);
