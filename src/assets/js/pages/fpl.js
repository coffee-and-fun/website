// Without scripts the complete lineup, fixtures and league code remain readable.
(() => {
  const team = document.querySelector('.fpl-team');
  const dialog = team?.querySelector('dialog');
  if (dialog?.showModal) {
    const views = team.querySelector('.fpl-switch');
    const tip = team.querySelector('.fpl-tap');
    const setView = view => {
      team.dataset.view = view;
      for (const button of views.children) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
      }
      tip.hidden = view !== 'pitch';
    };
    for (const button of views.children) {
      button.addEventListener('click', () => setView(button.dataset.view));
    }
    for (const row of team.querySelectorAll('.fpl-player')) {
      const shirt = document.createElement('button');
      shirt.type = 'button';
      shirt.className = 'fpl-select';
      shirt.setAttribute('aria-haspopup', 'dialog');
      const role = row.querySelector('.fpl-role')?.textContent;
      shirt.setAttribute('aria-label', ['Player details for ' + row.querySelector('strong').textContent, role].filter(Boolean).join(', '));
      shirt.addEventListener('click', () => {
        const content = dialog.querySelector('[data-player-details]');
        const player = row.cloneNode(true);
        player.querySelector('button').remove();
        dialog.setAttribute('aria-label', 'Player details for ' + player.querySelector('strong').textContent);
        content.dataset.club = row.dataset.club;
        content.replaceChildren(...player.childNodes);
        dialog.showModal();
      });
      row.append(shirt);
    }
    views.hidden = false;
    setView('pitch');
  }

  const copy = document.querySelector('[data-fpl-copy]');
  if (!copy) return;
  const status = document.querySelector('[data-fpl-copied]');
  const code = document.querySelector('[data-fpl-code]');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      status.textContent = 'Code copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Code selected. Use Copy on your device.';
    }
  });
})();
