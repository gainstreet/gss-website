(() => {
  const menu = document.querySelector('.gs-menu');
  const nav = document.getElementById('gs-links');
  if (!menu || !nav) return;
  const expanded = () => menu.getAttribute('aria-expanded') === 'true';
  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', () => setOpen(!expanded()));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded()) {
      setOpen(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (expanded() && !menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (expanded() && !menu.contains(event.target) && !nav.contains(event.target)) setOpen(false);
  });
  window.matchMedia('(max-width: 1050px)').addEventListener('change', () => setOpen(false));
  window.addEventListener('pageshow', event => { if (event.persisted) setOpen(false); });
})();
