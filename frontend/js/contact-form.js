const NAME_PATTERN = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё\s'-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_MESSAGE_LENGTH = 10;

function validateName(input) {
    const name = input.value.trim();
    if (name === '') {
        showFieldError(input, 'Введите ваше имя.');
    } else if (!NAME_PATTERN.test(name)) {
        showFieldError(input, 'Имя может содержать только буквы, пробел и дефис (не меньше двух символов).');
    }
}

function validateEmail(input) {
    const email = input.value.trim();
    if (email === '') {
        showFieldError(input, 'Введите email.');
    } else if (!EMAIL_PATTERN.test(email)) {
        showFieldError(input, 'Введите email в формате name@example.ru.');
    }
}

function validateMessage(input) {
    const length = input.value.trim().length;
    if (length === 0) {
        showFieldError(input, 'Напишите сообщение.');
    } else if (length < MIN_MESSAGE_LENGTH) {
        showFieldError(input, 'Сообщение слишком короткое: нужно минимум ' + MIN_MESSAGE_LENGTH + ' символов.');
    }
}

function initContactForm() {
    const form = document.getElementById('contact-form');
    const nameInput = document.getElementById('name');
    const emailInput = document.getElementById('email');
    const messageInput = document.getElementById('message');
    const status = document.getElementById('contact-status');

    clearErrorOnInput(form);
    form.addEventListener('input', () => {
        status.hidden = true;
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        status.hidden = true;
        [nameInput, emailInput, messageInput].forEach(clearFieldError);

        validateName(nameInput);
        validateEmail(emailInput);
        validateMessage(messageInput);

        if (form.querySelector('[aria-invalid="true"]')) {
            focusFirstInvalidField(form);
            return;
        }

        status.textContent = 'Поля заполнены верно.';
        status.hidden = false;
    });
}

document.addEventListener('DOMContentLoaded', initContactForm);
