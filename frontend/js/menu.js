const menuButton = document.querySelector('.menu-toggle');
const menuPanel = document.getElementById('main-nav-panel');

function setMenuExpanded(expanded) {
    menuButton.setAttribute('aria-expanded', String(expanded));
    menuPanel.classList.toggle('is-open', expanded);
}

menuButton.hidden = false;
menuButton.addEventListener('click', () => {
    setMenuExpanded(menuButton.getAttribute('aria-expanded') !== 'true');
});

menuButton.closest('nav').addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setMenuExpanded(false);
        menuButton.focus();
    }
});
