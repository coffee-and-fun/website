(function () {
  'use strict';

  // Each entry points to a word's row and starting column. Minute and hour
  // words with the same spelling live in different places on the dial.
  const rows = [
    'ITLISASAMPM',
    'ACQUARTERDC',
    'TWENTYFIVEX',
    'HALFSTENFTO',
    'PASTERUNINE',
    'ONESIXTHREE',
    'FOURFIVETWO',
    'EIGHTELEVEN',
    'SEVENTWELVE',
    'TENSEOCLOCK'
  ];
  const hours = [
    ['TWELVE', 8, 5], ['ONE', 5, 0], ['TWO', 6, 8], ['THREE', 5, 6],
    ['FOUR', 6, 0], ['FIVE', 6, 4], ['SIX', 5, 3], ['SEVEN', 8, 0],
    ['EIGHT', 7, 0], ['NINE', 4, 7], ['TEN', 9, 0], ['ELEVEN', 7, 5]
  ];
  const five = ['FIVE', 2, 6];
  const twenty = ['TWENTY', 2, 0];
  const minutes = [
    [], [five], [['TEN', 3, 5]], [['A', 1, 0], ['QUARTER', 1, 2]],
    [twenty], [twenty, five], [['HALF', 3, 0]]
  ];

  function wordsFor(hour, minute) {
    const block = Math.floor(minute / 5);
    const to = block > 6;
    const words = [['IT', 0, 0], ['IS', 0, 3]];
    if (block) {
      words.push(...minutes[to ? 12 - block : block]);
      words.push(to ? ['TO', 3, 9] : ['PAST', 4, 0]);
    }
    words.push(hours[(hour + (to ? 1 : 0)) % 12]);
    if (!block) words.push(['OCLOCK', 9, 5]);

    const lit = new Set();
    for (const [word, row, column] of words) {
      for (let i = 0; i < word.length; i++) lit.add(row * 11 + column + i);
    }
    const phrase = words.map(([word]) => word).join(' ').toLowerCase().replace('oclock', "o’clock");
    return { lit, dots: minute % 5, phrase: 'I' + phrase.slice(1) };
  }

  const finishes = {
    graphite: ['Graphite', '#1c1d20'], midnight: ['Midnight', '#11263c'],
    olive: ['Olive', '#303927'], cocoa: ['Cocoa', '#462c25'], porcelain: ['Porcelain', '#f4f0e6']
  };
  // Use dark inks for the same light choices on porcelain.
  const lights = {
    neutral: ['Neutral', '#ffffff', '#171717'], amber: ['Amber', '#ffd28a', '#843c04'],
    rose: ['Rose', '#ffb8c8', '#932345'], sky: ['Sky', '#a7d9ff', '#154a8e'],
    mint: ['Mint', '#a1f5d8', '#005a45']
  };
  const defaults = {
    finish: 'graphite', light: 'neutral', font: 'sans', zone: '',
    use24Hour: false, smoothTransitions: true, showTime: true, showDate: true, seconds: true, dots: true
  };
  const zones = ['UTC', ...(Intl.supportedValuesOf?.('timeZone') || [])];

  function readSettings(saved) {
    const next = { ...defaults };
    if (!saved || typeof saved !== 'object') return next;
    for (const key of Object.keys(defaults)) {
      if (typeof defaults[key] === 'boolean' && typeof saved[key] === 'boolean') next[key] = saved[key];
    }
    if (Object.keys(finishes).includes(saved.finish)) next.finish = saved.finish;
    if (Object.keys(lights).includes(saved.light)) next.light = saved.light;
    if (['sans', 'serif', 'mono'].includes(saved.font)) next.font = saved.font;
    if (zones.includes(saved.zone)) next.zone = saved.zone;
    return next;
  }

  // One formatter drives both the letters and the digits, even across midnight
  // or a daylight-saving transition in a different time zone.
  function clockTime(options) {
    const timeZone = options.zone || undefined;
    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    const date = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    return now => {
      const [hh, mm, ss] = time.format(now).split(':');
      const hour = Number(hh);
      const prefix = options.use24Hour ? hh : String(hour % 12 || 12);
      const period = options.use24Hour ? '' : hour < 12 ? ' AM' : ' PM';
      const exact = prefix + ':' + mm;
      return {
        hour, minute: Number(mm), date: date.format(now), exact: exact + period,
        digital: exact + (options.seconds ? ':' + ss : '') + period
      };
    };
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { rows, wordsFor, readSettings, clockTime };
    return;
  }

  const studio = document.getElementById('studio');
  const main = document.getElementById('main-content');
  const spoken = document.getElementById('spoken-time');
  const feedback = document.getElementById('feedback');
  const dialog = document.getElementById('settings');
  const guide = document.getElementById('instructions');
  const form = document.getElementById('clock-options');
  const fields = form.elements;
  const sample = form.querySelector('.sample');
  const mode = document.getElementById('mode');
  const fullButton = document.getElementById('btn-fullscreen');
  const key = 'wordClockSettings';
  let settings = { ...defaults };
  try { settings = readSettings(JSON.parse(localStorage.getItem(key))); } catch { /* storage unavailable */ }

  function makeDial(container) {
    const grid = container.querySelector('.letters');
    const dots = container.querySelectorAll('.dial > i');
    const cells = Array.from(rows.join(''), letter => {
      const cell = document.createElement('span');
      cell.textContent = letter;
      grid.appendChild(cell);
      return cell;
    });
    return result => {
      cells.forEach((cell, i) => cell.classList.toggle('on', result.lit.has(i)));
      dots.forEach((dot, i) => dot.classList.toggle('on', i < result.dots));
    };
  }

  function makeClock(container) {
    const paint = makeDial(container);
    const readout = container.querySelector('.readout');
    const digits = readout.querySelector('.digits');
    const date = readout.querySelector('.date');
    const zone = readout.querySelector('.zone-label');
    let getTime;
    let lastMinute;
    let options;
    return function render(now, changes) {
      if (changes) {
        options = changes;
        getTime = clockTime(options);
        lastMinute = null;
        container.dataset.finish = options.finish;
        container.dataset.font = options.font;
        container.classList.toggle('no-dots', !options.dots);
        container.classList.toggle('smooth', options.smoothTransitions);
        container.style.setProperty('--plate', finishes[options.finish][1]);
        container.style.setProperty('--light', lights[options.light][options.finish === 'porcelain' ? 2 : 1]);
        readout.hidden = !options.showTime && !options.showDate;
        digits.hidden = !options.showTime;
        date.hidden = !options.showDate;
        if (zone) {
          zone.hidden = !options.zone;
          zone.textContent = options.zone.replaceAll('_', ' ').split('/').pop();
        }
      }
      const current = getTime(now);
      if (options.showTime && digits.textContent !== current.digital) digits.textContent = current.digital;
      if (current.exact === lastMinute && date.textContent === current.date) return;
      lastMinute = current.exact;
      date.textContent = current.date;
      const result = wordsFor(current.hour, current.minute);
      paint(result);
      if (container === main) {
        const extra = result.dots ? ' plus ' + result.dots + (result.dots === 1 ? ' minute' : ' minutes') : '';
        const label = result.phrase + extra + '. ' + current.exact + (zone.hidden ? '' : ' in ' + zone.textContent) + '.';
        if (spoken.textContent !== label) spoken.textContent = label;
      }
    };
  }

  const render = makeClock(main);
  const preview = makeClock(sample);
  makeDial(guide)(wordsFor(7, 32));

  function swatches(id, name, choices) {
    const group = document.getElementById(id);
    for (const [value, [label, color]] of Object.entries(choices)) {
      const choice = document.createElement('input');
      choice.type = 'radio';
      choice.name = name;
      choice.value = value;
      choice.title = label;
      choice.setAttribute('aria-label', label);
      choice.style.setProperty('--swatch', color);
      group.appendChild(choice);
    }
  }
  swatches('finishes', 'finish', finishes);
  swatches('lights', 'light', lights);
  for (const zone of zones) fields.zone.add(new Option(zone.replaceAll('_', ' '), zone));

  function draft() {
    const next = {};
    for (const [name, value] of Object.entries(defaults)) {
      next[name] = typeof value === 'boolean' ? fields[name].checked : fields[name].value;
    }
    return readSettings(next);
  }

  function updatePreview() {
    const options = draft();
    document.getElementById('finish-name').textContent = finishes[options.finish][0];
    document.getElementById('light-name').textContent = lights[options.light][0];
    fields.seconds.disabled = fields.use24Hour.disabled = !options.showTime;
    preview(new Date(), options);
  }

  function fillForm(options) {
    for (const [name, value] of Object.entries(options)) {
      if (typeof value === 'boolean') fields[name].checked = value;
      else fields[name].value = value;
    }
    updatePreview();
  }

  form.addEventListener('change', updatePreview);
  document.getElementById('customize').addEventListener('click', () => {
    fillForm(settings);
    dialog.showModal();
  });
  document.getElementById('restore').addEventListener('click', () => fillForm(defaults));
  form.addEventListener('submit', event => {
    event.preventDefault();
    settings = draft();
    render(new Date(), settings);
    dialog.close();
    try {
      localStorage.setItem(key, JSON.stringify(settings));
      feedback.textContent = 'Clock settings saved.';
    } catch {
      feedback.textContent = 'Changes applied for this visit. Storage is unavailable.';
    }
  });
  document.getElementById('help').addEventListener('click', () => guide.showModal());
  for (const panel of [dialog, guide]) {
    panel.querySelector('.close-dialog').addEventListener('click', () => panel.close());
    panel.addEventListener('close', reveal);
  }

  function applyMode(dark) {
    document.documentElement.dataset.scheme = dark ? 'dark' : 'light';
    mode.setAttribute('aria-pressed', String(dark));
    document.querySelector('meta[name="theme-color"]').content = dark ? '#242322' : '#e9e4dc';
  }
  applyMode(document.documentElement.dataset.scheme === 'dark');
  mode.addEventListener('click', () => {
    applyMode(document.documentElement.dataset.scheme !== 'dark');
    try { localStorage.setItem('cf-scheme', document.documentElement.dataset.scheme); } catch { /* session only */ }
  });

  // A full-window fallback keeps a visible exit on touch devices and in embeds
  // that do not grant permission to use the browser's Fullscreen API.
  let idle;
  function reveal() {
    clearTimeout(idle);
    studio.classList.remove('idle');
    if (!studio.classList.contains('immersive')) return;
    idle = setTimeout(() => {
      if (!dialog.open && !studio.querySelector('header :focus-visible')) studio.classList.add('idle');
    }, 2600);
  }
  function setFull(active) {
    studio.classList.toggle('immersive', active);
    fullButton.querySelector('span').textContent = active ? 'Exit full screen' : 'Full screen';
    if (active) main.focus({ preventScroll: true });
    else fullButton.focus({ preventScroll: true });
    reveal();
  }
  fullButton.addEventListener('click', async () => {
    if (document.fullscreenElement === studio) {
      await document.exitFullscreen();
    } else if (studio.classList.contains('immersive')) {
      setFull(false);
    } else {
      if (studio.requestFullscreen && document.fullscreenEnabled) {
        try { await studio.requestFullscreen(); return; } catch { /* use the whole tab */ }
      }
      setFull(true);
    }
  });
  document.addEventListener('fullscreenchange', () => setFull(document.fullscreenElement === studio));
  document.addEventListener('keydown', event => {
    if (!studio.classList.contains('immersive')) return;
    reveal();
    if (event.key === 'Escape' && !dialog.open && !document.fullscreenElement) setFull(false);
  });
  for (const event of ['pointermove', 'pointerdown', 'focusin']) {
    studio.addEventListener(event, () => {
      if (studio.classList.contains('immersive')) reveal();
    });
  }

  let timer;
  function tick() {
    clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    render(now);
    if (dialog.open) preview(now);
    timer = setTimeout(tick, 1000 - now.getMilliseconds());
  }
  render(new Date(), settings);
  tick();
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pageshow', tick);
})();
