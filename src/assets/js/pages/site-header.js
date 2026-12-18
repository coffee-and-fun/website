// Native disclosures stay usable without JavaScript. Enhance dismissal and keyboard focus.
(() => {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  const menus = [...header.querySelectorAll('.cf-dropdown')];
  const mobile = header.querySelector('.cf-mobile-navigation');
  mobile?.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      mobile.open = false;
      mobile.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (mobile?.open && !mobile.contains(event.target)) mobile.open = false;
  });
  const close = (menu, restoreFocus = false) => {
    menu.open = false;
    if (restoreFocus) menu.querySelector('summary').focus();
  };
  menus.forEach(menu => {
    menu.addEventListener('toggle', () => {
      if (menu.open) menus.forEach(other => { if (other !== menu) close(other); });
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        event.preventDefault();
        close(menu, true);
      }
      if (event.key === 'ArrowDown' && event.target === menu.querySelector('summary')) {
        event.preventDefault();
        menu.open = true;
        menu.querySelector('a').focus();
      }
    });
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) close(menu);
    });
  });
  document.addEventListener('click', event => menus.forEach(menu => {
    if (menu.open && !menu.contains(event.target)) close(menu);
  }));
})();

// Dark mode toggle, rendered only on pages that support it. Hidden until this
// runs, so it never shows as a dead button without JavaScript.
(() => {
  const toggle = document.querySelector('[data-theme-toggle]');
  if (!toggle) return;
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const colors = { light: '#fef5ec', dark: '#1e1611' };
  const saved = () => {
    try { return localStorage.getItem('cf-scheme'); } catch (e) { return null; }
  };
  const apply = scheme => {
    root.dataset.scheme = scheme;
    toggle.setAttribute('aria-pressed', String(scheme === 'dark'));
    if (meta) meta.content = colors[scheme];
  };
  apply(root.dataset.scheme === 'dark' ? 'dark' : 'light');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const next = root.dataset.scheme === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem('cf-scheme', next); } catch (e) {}
  });
  // Follow the system setting live until the visitor picks one themselves.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', event => {
    if (!saved()) apply(event.matches ? 'dark' : 'light');
  });
})();

// Every layout loads this file. The first visit finishes before the worker
// controls the page, so pass along the local resources it already used.
if ('serviceWorker' in navigator) {
  const register = async () => {
    const firstVisit = !navigator.serviceWorker.controller;
    try {
      await navigator.serviceWorker.register('/service-worker.js', { updateViaCache: 'none' });
      if (firstVisit && location.pathname !== '/' && !location.search) {
        const registration = await navigator.serviceWorker.ready;
        const assets = performance.getEntriesByType('resource')
          .map(entry => entry.name)
          .filter(url => url.startsWith(location.origin + '/assets/'));
        registration.active.postMessage({ type: 'first-visit', assets });
      }
    } catch (error) {
      console.warn('Coffee & Fun offline mode is unavailable.', error);
    }
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
