// The same sitting and running frames the editor uses. Nothing moves until requested.
const perch = document.querySelector('[data-cat]');
const cat = perch.querySelector('.md-cat');
const yarn = perch.querySelector('.md-yarn');
const play = perch.querySelector('button');
const status = perch.querySelector('[role="status"]');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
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
play.addEventListener('click', () => {
  if (chase.length) return;
  rest();
  status.textContent = '';
  if (motion.matches || !cat.animate) return caught();
  const distance = Math.max(0, perch.clientWidth - 114);
  const duration = Math.min(2600, 850 + 3 * distance);
  const turn = -distance + 'px';
  perch.classList.add('is-playing');
  const run = cat.animate([
    { transform: 'translateX(0) scaleX(-1)' },
    { transform: 'translateX(' + turn + ') scaleX(-1)', offset: .48 },
    { transform: 'translateX(' + turn + ') scaleX(1)', offset: .5 },
    { transform: 'translateX(0) scaleX(1)' }
  ], { duration });
  const ball = yarn.animate([
    { transform: 'translate(0) rotate(0)', opacity: 1 },
    { transform: 'translate(-' + distance / 2 + 'px, -48px) rotate(-270deg)', offset: .15 },
    { transform: 'translate(' + turn + ') rotate(-540deg)', offset: .33, opacity: 1 },
    { transform: 'translate(' + turn + ') rotate(-540deg)', offset: .49, opacity: 1 },
    { opacity: 0, offset: .5 }
  ], { duration });
  chase = [run, ball];
  run.onfinish = caught;
});
motion.addEventListener('change', rest);
window.addEventListener('resize', rest);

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

// A small, local sample of Split view. Keep each example's edits in this tab.
const demo = document.querySelector('[data-demo]');
if (demo && window.markdownit) {
  const samples = JSON.parse(document.getElementById('md-samples').textContent);
  const source = demo.querySelector('textarea');
  const output = demo.querySelector('.md-output');
  const buttons = demo.querySelectorAll('[data-example]');
  const download = demo.querySelector('[data-save-example]');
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
  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener('click', () => {
      samples[selected][2] = source.value;
      selected = Number(button.dataset.example);
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      source.value = samples[selected][2];
      source.scrollTop = output.scrollTop = 0;
      renderExample();
    });
  }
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
