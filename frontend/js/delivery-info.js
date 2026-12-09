async function loadDeliveryInfo() {
    const status = document.getElementById('delivery-info-status');
    try {
        const { methods, payment } = await apiFetch('/api/checkout-options');
        document.getElementById('delivery-estimate').textContent = methods.delivery.estimate;
        document.getElementById('pickup-address').textContent = methods.pickup.address;
        document.getElementById('pickup-hours').textContent = methods.pickup.hours;
        document.getElementById('pickup-estimate').textContent = methods.pickup.estimate;
        document.getElementById('delivery-payment').textContent = payment;
        document.getElementById('delivery-info-details').hidden = false;
        status.textContent = '';
        status.hidden = true;
    } catch {
        status.textContent = 'Не удалось загрузить условия. Обновите страницу, чтобы повторить попытку.';
    }
}

loadDeliveryInfo();
