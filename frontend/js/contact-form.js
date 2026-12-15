const NAME_PATTERN = /^\p{L}[\p{L}\p{M} .’'-]+$/u;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_MESSAGE_LENGTH = 10;

function validateName(input) {
    const name = input.value.trim();
    if (name === '') {
        showFieldError(input, 'Введите ваше имя.');
    } else if (name.length > input.maxLength || !NAME_PATTERN.test(name)) {
        showFieldError(input, 'Введите имя длиной от 2 до 60 символов.');
    }
}

function validateEmail(input) {
    const email = input.value.trim();
    if (email === '') {
        showFieldError(input, 'Введите email.');
    } else if (email.length > input.maxLength || !EMAIL_PATTERN.test(email)) {
        showFieldError(input, 'Введите email в формате name@example.ru.');
    }
}

function validateMessage(input) {
    const length = input.value.trim().length;
    if (length === 0) {
        showFieldError(input, 'Напишите сообщение.');
    } else if (length < MIN_MESSAGE_LENGTH) {
        showFieldError(input, 'Сообщение слишком короткое: нужно минимум ' + MIN_MESSAGE_LENGTH + ' символов.');
    } else if (length > input.maxLength) {
        showFieldError(input, 'Сообщение должно быть не длиннее 2000 символов.');
    }
}

function initContactForm() {
    const form = document.getElementById('contact-form');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const messageInput = document.getElementById('message');
    const status = document.getElementById('contact-status');
    const submit = form.querySelector('button[type="submit"]');
    const fields = [nameInput, emailInput, messageInput];

    clearErrorOnInput(form);
    form.addEventListener('input', () => {
        status.hidden = true;
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        status.hidden = true;
        status.classList.remove('is-error');
        fields.forEach(clearFieldError);

        validateName(nameInput);
        validateEmail(emailInput);
        validateMessage(messageInput);

        if (form.querySelector('[aria-invalid="true"]')) {
            focusFirstInvalidField(form);
            return;
        }

        submit.disabled = true;
        submit.textContent = 'Отправляем…';
        fields.forEach(field => { field.readOnly = true; });
        try {
            const result = await apiFetch('/api/feedback', {
                method: 'POST',
                body: JSON.stringify({
                    name: nameInput.value.trim(),
                    email: emailInput.value.trim(),
                    website: form.elements.website.value,
                    message: messageInput.value.trim(),
                }),
            });
            if (!result?.ok) throw new Error();
            form.reset();
            status.textContent = 'Спасибо! Ваше сообщение принято.';
            status.hidden = false;
        } catch (error) {
            if (error.status === 422 && error.field === 'email') {
                showFieldError(emailInput, 'Введите email в формате name@example.ru.');
                focusFirstInvalidField(form);
            } else {
                status.textContent = 'Не удалось отправить сообщение. Попробуйте ещё раз.';
                status.classList.add('is-error');
                status.hidden = false;
            }
        } finally {
            fields.forEach(field => { field.readOnly = false; });
            submit.textContent = 'Отправить';
            submit.disabled = false;
        }
    });
}

document.addEventListener('DOMContentLoaded', initContactForm);
