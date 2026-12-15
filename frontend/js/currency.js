
const CBR_URL = 'https://www.cbr-xml-daily.ru/daily_json.js';
const REQUEST_TIMEOUT_MS = 8000;
const FOREIGN_CURRENCIES = ['USD', 'EUR', 'CNY', 'JPY', 'KZT'];

// Возвращает { rates, date }, где rates[код] — сколько рублей стоит 1 единица валюты.
async function fetchCurrencyRates() {
    const response = await fetch(CBR_URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!response.ok) {
        throw new Error('Сервер вернул ошибку ' + response.status);
    }
    const data = await response.json();

    const rates = { RUB: 1 };
    for (const code of FOREIGN_CURRENCIES) {
        const currency = data.Valute?.[code];
        // Nominal — за сколько единиц валюты указан курс (например, 10 или 100)
        const rate = currency?.Value / currency?.Nominal;
        if (!Number.isFinite(rate) || rate <= 0) continue;
        rates[code] = rate;
    }
    const date = new Date(data.Date);
    if (Object.keys(rates).length === 1 || !Number.isFinite(date.getTime())) throw new Error('Некорректный курс валют');
    return { rates, date };
}

function convertFromRubles(amountRub, currencyCode, rates) {
    return amountRub / rates[currencyCode];
}

function formatPrice(amount, currencyCode) {
    return new Intl.NumberFormat(siteLocale, {
        style: 'currency',
        currency: currencyCode,
        maximumFractionDigits: ['RUB', 'JPY'].includes(currencyCode) ? 0 : 2,
    }).format(amount);
}

async function displayBrowsePrices(updatePrices) {
    if (siteCurrency === 'RUB') return;
    try {
        const { rates } = await fetchCurrencyRates();
        if (!rates[siteCurrency]) throw new Error('Курс недоступен');
        updatePrices(amount => formatPrice(convertFromRubles(amount, siteCurrency, rates), siteCurrency));
    } catch {
        const status = document.getElementById('browse-rates-status');
        if (status) status.textContent = translate('Не удалось загрузить курсы. Цены показаны в рублях.');
    }
}
