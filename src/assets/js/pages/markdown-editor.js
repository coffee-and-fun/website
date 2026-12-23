// The hero and the demo share the app's sprite. Only play on request.
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
function enableCat(perch) {
  const cat = perch.querySelector('.md-cat');
  const yarn = perch.querySelector('.md-yarn');
  const play = perch.querySelector('button');
  const status = perch.querySelector('[role="status"]');
  let reset;
  let chase = [];

  function rest() {
    for (const clip of chase) clip.cancel();
    chase = [];
    perch.classList.remove('is-playing', 'is-happy');
    clearTimeout(reset);
  }

  function caught() {
    rest();
    perch.classList.add('is-happy');
    status.textContent = 'The cat caught the yarn!';
    reset = setTimeout(rest, 1900);
  }

  play.hidden = false;
  play.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'p' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) play.click();
    }
  });
  play.addEventListener('click', () => {
    if (chase.length) return;
    rest();
    status.textContent = '';
    if (motion.matches || !cat.animate) return caught();
    const distance = Math.max(0, perch.clientWidth - 114);
    const duration = Math.min(2600, 850 + 3 * distance);
    const turn = -distance + 'px';
    // The desk cat runs along the top of the formatting bar.
    const leap = perch.closest('.md-desk-bottom') ? -54 : 0;
    const lift = ' translateY(' + leap + 'px)';
    perch.classList.add('is-playing');
    const run = cat.animate([
      { transform: 'translateX(0) scaleX(-1)' },
      { transform: 'translateX(' + -distance * .18 + 'px)' + lift + ' scaleX(-1)', offset: .1 },
      { transform: 'translateX(' + turn + ')' + lift + ' scaleX(-1)', offset: .48 },
      { transform: 'translateX(' + turn + ')' + lift + ' scaleX(1)', offset: .5 },
      { transform: 'translateX(' + -distance * .18 + 'px)' + lift + ' scaleX(1)', offset: .9 },
      { transform: 'translateX(0) scaleX(1)' }
    ], { duration });
    const ball = yarn.animate([
      { transform: 'translate(0) rotate(0)', opacity: 1 },
      { transform: 'translate(-' + distance / 2 + 'px, ' + (leap - 48) + 'px) rotate(-270deg)', offset: .15 },
      { transform: 'translate(' + turn + ')' + lift + ' rotate(-540deg)', offset: .33, opacity: 1 },
      { transform: 'translate(' + turn + ')' + lift + ' rotate(-540deg)', offset: .49, opacity: 1 },
      { opacity: 0, offset: .5 }
    ], { duration });
    chase = [run, ball];
    run.onfinish = caught;
  });
  motion.addEventListener('change', rest);
  window.addEventListener('resize', rest);
  return rest;
}
enableCat(document.querySelector('#preview [data-cat]'));

// Like the scene in the editor, the header can switch from Ink to Paper.
// Keep this preview independent of the app's saved preferences.
const daylight = document.querySelector('[data-daylight]');
const capture = document.querySelector('#preview [data-capture]');
const preview = capture.querySelector('img');
const ink = { src: preview.src, srcset: preview.srcset, alt: preview.alt };
const themeColor = document.querySelector('meta[name="theme-color"]');
daylight.hidden = false;
daylight.addEventListener('click', () => {
  const day = document.body.classList.toggle('md-day');
  daylight.setAttribute('aria-pressed', String(day));
  daylight.title = day ? 'Preview the Ink theme' : 'Preview the Paper theme';
  themeColor.content = day ? '#fffbf4' : '#0c0d1a';
  preview.srcset = day ? '' : ink.srcset;
  preview.src = day ? preview.dataset.paper : ink.src;
  preview.alt = day ? preview.dataset.paperAlt : ink.alt;
  capture.href = preview.src;
});

// A local sample of the editor. Keep each example's edits in this tab.
const demo = document.querySelector('[data-demo]');
if (demo && window.markdownit) {
  const samples = JSON.parse(document.getElementById('md-samples').textContent);
  const source = demo.querySelector('textarea');
  const output = demo.querySelector('.md-output');
  const buttons = demo.querySelectorAll('[data-example]');
  const download = demo.querySelector('[data-save-example]');
  const settleCat = enableCat(demo.querySelector('[data-cat]'));
  const title = demo.querySelector('[data-doc-title]');
  const counter = demo.querySelector('.md-words');
  let selected = 0;

  // Only the parser may create markup. Pasted HTML stays text, and image
  // syntax cannot cause a network request. Map tasks back to their source.
  const md = window.markdownit({ html: false }).disable(['image', 'autolink', 'link']);
  md.core.ruler.after('inline', 'tasks', ({ tokens }) => {
    tokens.forEach((item, i) => {
      // Keep authored headings below the section heading in the page outline.
      if (item.type === 'heading_open' || item.type === 'heading_close') {
        item.tag = 'h' + Math.min(6, Number(item.tag.slice(1)) + 2);
      }
      if (item.type !== 'list_item_open' || tokens[i + 1]?.type !== 'paragraph_open') return;
      const text = tokens[i + 2]?.children?.[0];
      if (text?.type !== 'text' || !/^\[[ xX]\] /.test(text.content)) return;
      text.content = text.content.slice(4);
      item.attrSet('data-task', item.map[0]);
    });
  });
  function renderExample() {
    const lines = source.value.split('\n');
    settleCat();
    title.textContent = source.value.match(/^# +(.+)$/m)?.[1] || samples[selected][1];
    const words = source.value.replace(/\[[xX]\] /g, '').match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length || 0;
    counter.textContent = words + (words === 1 ? ' word' : ' words');
    download.disabled = !source.value.trim();
    output.innerHTML = md.render(source.value);
    if (download.disabled) output.textContent = 'Type in the Markdown pane to see a preview.';
    for (const item of output.querySelectorAll('[data-task]')) {
      const line = Number(item.dataset.task);
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = lines[line].match(/\[([ xX])\] /)?.[1].toLowerCase() === 'x';
      check.setAttribute('aria-label', item.textContent.trim() || 'Task');
      check.addEventListener('change', () => {
        lines[line] = lines[line].replace(/\[[ xX]\] /, check.checked ? '[x] ' : '[ ] ');
        source.value = lines.join('\n');
      });
      item.prepend(check);
    }
  }
  const exampleSelect = demo.querySelector('.md-file-picker select');
  const themes = demo.querySelector('.md-theme-picker select');
  const scenery = demo.querySelector('.md-scenery');
  const tools = demo.querySelector('.md-tools');
  const views = demo.querySelectorAll('[data-view-mode]');
  function selectTheme(name) {
    themes.value = demo.dataset.palette = name;
    const dark = getComputedStyle(demo).colorScheme === 'dark';
    scenery.title = dark ? 'Switch to Paper' : 'Switch to Ink';
    scenery.setAttribute('aria-label', scenery.title);
  }
  themes.addEventListener('change', () => selectTheme(themes.value));
  scenery.addEventListener('click', () => {
    selectTheme(getComputedStyle(demo).colorScheme === 'dark' ? 'paper' : 'night');
  });

  function selectExample(index) {
    samples[selected][2] = source.value;
    selected = index;
    exampleSelect.value = String(index);
    for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.example) === selected));
    source.value = samples[selected][2];
    source.scrollTop = output.scrollTop = 0;
    renderExample();
  }
  for (const button of buttons) {
    button.addEventListener('click', () => selectExample(Number(button.dataset.example)));
  }
  exampleSelect.addEventListener('change', () => selectExample(Number(exampleSelect.value)));
  for (const button of views) {
    button.addEventListener('click', () => {
      const mode = button.dataset.viewMode;
      demo.dataset.view = mode;
      for (const other of views) other.setAttribute('aria-pressed', String(other === button));
      source.hidden = tools.hidden = mode === 'read';
      output.hidden = mode === 'write';
    });
  }

  // Keep native selection and typing behavior. Inline actions wrap the selection;
  // block actions toggle the marker at the start of the current line.
  function formatText(kind) {
    const { value, selectionStart: start, selectionEnd: end } = source;
    const marker = { bold: '**', italic: '*', code: '`' }[kind];
    const scroll = source.scrollTop;
    source.focus({ preventScroll: true });
    if (marker) {
      const wrapped = start >= marker.length && value.slice(start - marker.length, start) === marker &&
        value.startsWith(marker, end);
      if (wrapped) {
        source.setRangeText(value.slice(start, end), start - marker.length, end + marker.length, 'select');
      } else {
        if (value.length + marker.length * 2 > source.maxLength) return;
        source.setRangeText(marker + value.slice(start, end) + marker, start, end);
        source.setSelectionRange(start + marker.length, end + marker.length);
      }
    } else {
      const line = value.slice(0, start).lastIndexOf('\n') + 1;
      const prefix = { heading: '## ', task: '- [ ] ', quote: '> ' }[kind];
      const old = value.slice(line).match(/^(?:#{1,6} |[-*+] \[[ xX]\] |> )/)?.[0] || '';
      const next = old && (old[0] === prefix[0] || (kind === 'task' && old.includes('['))) ? '' : prefix;
      const change = next.length - old.length;
      if (value.length + change > source.maxLength) return;
      source.setRangeText(next, line, line + old.length);
      source.setSelectionRange(Math.max(line, start + change), Math.max(line, end + change));
    }
    source.scrollTop = scroll;
    renderExample();
  }
  for (const tool of tools.querySelectorAll('button')) {
    tool.addEventListener('mousedown', event => event.preventDefault());
    tool.addEventListener('click', () => formatText(tool.dataset.format));
  }
  source.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.isComposing) return;
    const action = { b: 'bold', i: 'italic' }[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    formatText(action);
  });
  for (const control of demo.querySelectorAll('select, button')) control.disabled = false;
  selectTheme(themes.value);
  source.readOnly = false;
  source.addEventListener('input', renderExample);
  download.addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([source.value], { type: 'text/markdown;charset=utf-8' }));
    link.download = samples[selected][1];
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  renderExample();
}
