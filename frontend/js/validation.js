// Общие функции показа ошибок рядом с полем формы.
// У каждого поля с id="x" рядом должен быть элемент <span id="x-error" class="field-error">.

function showFieldError(input, message) {
    const errorElement = document.getElementById(input.id + '-error');
    errorElement.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', errorElement.id);
}

function clearFieldError(input) {
    const errorElement = document.getElementById(input.id + '-error');
    errorElement.textContent = '';
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
}

function focusFirstInvalidField(form) {
    const firstInvalid = form.querySelector('[aria-invalid="true"]');
    if (firstInvalid) {
        firstInvalid.focus();
    }
}

// Ошибка у поля пропадает, как только пользователь начинает его исправлять.
function clearErrorOnInput(form) {
    form.addEventListener('input', (event) => {
        if (event.target.hasAttribute('aria-invalid')) {
            clearFieldError(event.target);
        }
    });
}
