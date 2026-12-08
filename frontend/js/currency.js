
const CBR_URL = 'https://www.cbr-xml-daily.ru/daily_json.js';
const REQUEST_TIMEOUT_MS = 8000;
const FOREIGN_CURRENCIES = ['USD', 'EUR', 'CNY'];

// Возвращает { rates, date }, где rates[код] — сколько рублей стоит 1 единица валюты.
async function fetchCurrencyRates() {
    const response = await fetch(CBR_URL, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!response.ok) {
        throw new Error('Сервер вернул ошибку ' + response.status);
    }
    const data = await response.json();

    const rates = { RUB: 1 };
    for (const code of FOREIGN_CURRENCIES) {
        const currency = data.Valute[code];
        // Nominal — за сколько единиц валюты указан курс (например, 10 или 100)
        rates[code] = currency.Value / currency.Nominal;
    }
    return { rates, date: new Date(data.Date) };
}

function convertFromRubles(amountRub, currencyCode, rates) {
    return amountRub / rates[currencyCode];
}

function formatPrice(amount, currencyCode) {
    return new Intl.NumberFormat('ru-RU', {
        style: 'currency',
        currency: currencyCode,
        maximumFractionDigits: currencyCode === 'RUB' ? 0 : 2,
    }).format(amount);
}
