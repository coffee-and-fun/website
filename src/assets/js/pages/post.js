// An article, its section links, and each full-size picture work without JS.
(() => {
  const article = document.querySelector('.article-content');
  const toolbar = document.querySelector('.po-toolbar');
  const jump = toolbar.querySelector('details');
  const copy = toolbar.querySelector('button');
  const status = document.querySelector('.po-feedback');

  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    const label = copy.querySelector('span');
    let timer;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(document.querySelector('link[rel="canonical"]').href);
        label.textContent = 'Copied!';
        status.textContent = 'Article link copied.';
      } catch {
        label.textContent = 'Try again';
        status.textContent = 'Copy failed. You can copy the address from your browser.';
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        label.textContent = 'Copy link';
        status.textContent = '';
      }, 2500);
    });
  }

  if (jump) {
    const summary = jump.querySelector('summary');
    const label = summary.querySelector('span');
    const prompt = label.textContent;
    const links = [...jump.querySelectorAll('a')];
    const headings = links.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
    let current;
    let frame;

    function update() {
      frame = null;
      const bounds = article.getBoundingClientRect();
      const top = toolbar.offsetHeight + 24;
      const progress = (top - bounds.top) / Math.max(1, bounds.height - innerHeight + top);
      toolbar.style.setProperty('--progress', Math.max(0, Math.min(1, progress)));
      const index = headings.findLastIndex(heading => heading?.getBoundingClientRect().top <= top);
      if (current === index) return;
      links[current]?.removeAttribute('aria-current');
      current = index;
      links[index]?.setAttribute('aria-current', 'location');
      label.textContent = index < 0 ? prompt : 'Section ' + (index + 1) + ' of ' + links.length;
      summary.setAttribute('aria-label', index < 0 ? prompt :
        label.textContent + '. ' + links[index].textContent + '. ' + prompt);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    toolbar.classList.add('po-ready');
    update();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    jump.addEventListener('toggle', () => {
      if (!jump.open) return;
      const list = jump.querySelector('nav');
      list.scrollTop = current > 0 ? links[current].offsetTop - list.clientHeight / 3 : 0;
    });
    jump.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        jump.open = false;
        summary.focus();
      }
    });
    function dismiss(event) {
      if (jump.open && !jump.contains(event.target)) jump.open = false;
    }
    jump.addEventListener('click', event => {
      if (event.target.closest('a')) jump.open = false;
    });
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
  }

  // Enhance only direct links to pictures. Keep modified clicks and the
  // original URL available for opening a screenshot in its own tab.
  const viewer = document.querySelector('.po-viewer');
  if (!viewer?.showModal) return;
  const photo = viewer.querySelector('img');
  const frame = viewer.querySelector('#po-picture');
  const zoom = viewer.querySelector('.po-zoom');
  const original = viewer.querySelector('a');
  const caption = viewer.querySelector('p');
  zoom.addEventListener('click', () => {
    const zoomed = frame.toggleAttribute('data-zoom');
    zoom.setAttribute('aria-pressed', String(zoomed));
    if (zoomed) {
      frame.tabIndex = 0;
      frame.focus({ preventScroll: true });
    } else {
      frame.removeAttribute('tabindex');
    }
  });
  viewer.addEventListener('close', () => {
    frame.removeAttribute('data-zoom');
    frame.removeAttribute('tabindex');
    zoom.setAttribute('aria-pressed', 'false');
  });
  article.querySelectorAll('figure a:has(img)').forEach(link => {
    const image = link.querySelector('img');
    if (link.href !== image.src) return;
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      photo.src = original.href = link.href;
      photo.alt = image.alt;
      caption.textContent = link.closest('figure').querySelector('figcaption')?.textContent || '';
      viewer.showModal();
    });
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
})();
