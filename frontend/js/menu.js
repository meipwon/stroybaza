const menuButton = document.querySelector('.menu-toggle');
const menuLinks = document.getElementById('main-nav-links');

function setMenuExpanded(expanded) {
    menuButton.setAttribute('aria-expanded', String(expanded));
    menuLinks.classList.toggle('is-open', expanded);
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
