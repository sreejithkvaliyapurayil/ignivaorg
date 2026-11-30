(() => {
  const header = document.querySelector('.igniva-header');
  const button = header.querySelector('.igniva-menu-toggle');
  const nav = header.querySelector('.igniva-menu');
  const content = document.querySelectorAll('main, body > footer');
  const mobile = matchMedia('(max-width: 860px)');

  function setOpen(open) {
    document.body.classList.toggle('igniva-menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'Menu';
    content.forEach(element => { element.inert = open; });
  }

  button.hidden = false;
  header.classList.add('igniva-menu-ready');
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'false';
    setOpen(open);
    if (open) nav.querySelector('a').focus();
  });

  nav.addEventListener('click', event => {
    if (mobile.matches && event.target.closest('a') &&
        !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      setOpen(false);
      button.focus({ preventScroll: true });
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      button.focus();
    }
  });

  mobile.addEventListener('change', () => setOpen(false));
  window.addEventListener('pageshow', () => setOpen(false));

  if (header.classList.contains('igniva-header-overlay')) {
    const updateHeader = () => header.classList.toggle('igniva-header-scrolled', window.scrollY > 40);
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  }
})();
