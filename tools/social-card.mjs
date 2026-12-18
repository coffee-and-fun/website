// Preview cards are checked in, so deployments don't depend on native canvas.
// npm run build && npm run social && npm run build
// node tools/social-card.mjs cover.png "A single headline" [--icon image.png] [--theme page]
import { createCanvas, loadImage, registerFont } from 'canvas';
import { Liquid } from 'liquidjs';
import { load } from 'cheerio';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { socialPath, previewLabel } from './social-path.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = path.join(root, 'src/assets');
const images = path.join(assets, 'images');
const ink = '#332219';
const accent = '#a4533e';
const paper = '#fef5ec';
const pastels = ['#ffd5c4', '#fbe19a', '#bde8d9', '#dfd3ff', '#c8e2ff'];
const liquid = new Liquid();
const drawing = liquid.parse(fs.readFileSync(path.join(root, 'src/_includes/journal-mark.liquid'), 'utf8'));
const artCache = new Map();
registerFont(path.join(assets, 'fonts/Pacifico-Regular.ttf'), { family: 'Pacifico' });

const sketches = {
  home: 'maker', about: 'embrace', apps: 'app-builder', blog: 'bookworm', resources: 'book',
  'open-source': 'branch', help: 'guide', support: 'send-off', authors: 'hello',
  'robert-james-gabriel': 'maker', 'anna-brown': 'bookworm', 'courtney-hood': 'pencil',
  '404.html': 'search-cat', 'stop-wasting': 'timer', accessibility: 'embrace', privacy: 'lock',
  security: 'shield', terms: 'check', podcast: 'on-air', fpl: 'keeper',
  coffee: 'coffee-stack', 'pour-over': 'pour-over', 'cold-brew': 'roast', 'flat-white': 'morning'
};

function artwork(slug) {
  const file = path.join(images, 'marks', slug + '.svg');
  if (fs.existsSync(file)) return { file };
  if (sketches[slug]) return { sketch: sketches[slug] };
  const subjects = [
    [/fantasy-premier|gameweek/, 'keeper'], [/pet-cat|markdown.*cat|cat.*markdown/, 'search-cat'],
    [/markdown|notes|writing/, 'pencil'], [/privacy|password|incognito|spoiler|signing|private-key|hidden-text/, 'lock'],
    [/psa|pokemon|card/, 'cards'], [/email|mail|signature/, 'letter'], [/metadata|photo|image/, 'photo'],
    [/accessibility|representation/, 'embrace'], [/movie|netflix|dvd|video|cinema/, 'film'],
    [/minecraft|game-?boy|xbox|lego|gaming/, 'pixel-grid'], [/emoji|snoopification/, 'faces'],
    [/chrome|extension|browser/, 'tabs'], [/app-store|apple|ios|mac-/, 'app-builder'],
    [/developer|code|node|api|scrap|reverse|program|production/, 'code'], [/coffee|team|year/, 'coffee-stack']
  ];
  return { sketch: subjects.find(([rule]) => rule.test(slug))?.[1] || 'bookworm' };
}

// Render the very same line work as the page. Rasterize at twice display size.
async function illustration({ sketch, file }) {
  const key = file || sketch;
  if (artCache.has(key)) return artCache.get(key);
  let svg, color;
  if (file) {
    svg = fs.readFileSync(file, 'utf8');
    color = svg.match(/<rect width="160" height="160" rx="42" fill="(#[a-f0-9]+)"/i)?.[1];
    svg = svg.replace(/<rect width="160" height="160" rx="42"[^>]*\/>/, '')
      .replace('width="160" height="160"', 'width="800" height="800"');
  } else {
    svg = liquid.renderSync(drawing, { drawing: sketch })
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="800" ')
      .replaceAll('class="cf-journal-accent"', 'stroke="' + accent + '"')
      .replaceAll('currentColor', ink).replaceAll('var(--cf-paper, #fef5ec)', paper);
    if (!svg.includes('<path')) throw new Error('Unknown journal drawing: ' + sketch);
  }
  const result = { image: await loadImage(Buffer.from(svg)), color };
  artCache.set(key, result);
  return result;
}

function fit(ctx, paragraphs) {
  // First find the largest legible type, then even out the lines so a short
  // last word doesn't sit on its own. Keep deliberate paragraph breaks.
  for (let size = 92; size >= 26; size -= 2) {
    ctx.font = 'bold ' + size + 'px "Helvetica Neue", Arial, sans-serif';
    const measure = text => ctx.measureText(text).width;
    const wrap = (text, width) => {
      const lines = [];
      const words = text.replaceAll('Coffee & Fun', 'Coffee\u00a0&\u00a0Fun').split(' ');
      for (const word of words) {
        const joined = lines.at(-1) + ' ' + word;
        if (!lines.length || measure(joined) > width) lines.push(word);
        else lines[lines.length - 1] = joined;
      }
      return lines;
    };
    const lines = paragraphs.flatMap(text => {
      let best = wrap(text, 685);
      for (let width = 665; width >= 400; width -= 20) {
        const next = wrap(text, width);
        if (next.length > best.length) break;
        best = next;
      }
      return best;
    });
    if (lines.length * size * 1.12 <= 330 && lines.every(line => measure(line) <= 685)) {
      return { lines, size };
    }
  }
  throw new Error('Set a shorter preview title for ' + paragraphs.join(' '));
}

export async function renderCard({ output, paragraphs, icon, theme = 'blog', label, art, tone = 0 }) {
  const canvas = createCanvas(1200, 630);
  const ctx = canvas.getContext('2d');
  const { image, color } = icon ? { image: await loadImage(path.resolve(icon)) }
    : await illustration(art || { sketch: theme === 'blog' ? 'bookworm' : 'maker' });
  const tint = color || pastels[tone % pastels.length];
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.moveTo(0, 571);
  ctx.bezierCurveTo(190, 539, 340, 635, 615, 584);
  ctx.bezierCurveTo(850, 535, 928, 621, 1200, 559);
  ctx.lineTo(1200, 630);
  ctx.lineTo(0, 630);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(819, 211);
  ctx.bezierCurveTo(877, 151, 1020, 111, 1087, 180);
  ctx.bezierCurveTo(1177, 275, 1164, 425, 1072, 466);
  ctx.bezierCurveTo(930, 534, 760, 479, 767, 346);
  ctx.bezierCurveTo(769, 288, 786, 247, 819, 211);
  ctx.fill();
  const scale = Math.min((art?.file ? 394 : 385) / image.width, 355 / image.height);
  ctx.drawImage(image, 951 - image.width * scale / 2, 317 - image.height * scale / 2,
    image.width * scale, image.height * scale);
  const logo = await loadImage(path.join(images, 'brand/coffee-and-fun-logo-dark.png'));
  ctx.drawImage(logo, 59, 50, 107, 107);
  ctx.font = '38px Pacifico';
  ctx.fillStyle = '#80432c';
  ctx.fillText(label || (theme === 'blog' ? 'From the blog' : 'Coffee & Fun'), 192, 120);
  const { size, lines } = fit(ctx, paragraphs.map(previewLabel));
  const leading = size * 1.12;
  const top = 337 - lines.length * leading / 2;
  ctx.fillStyle = ink;
  lines.forEach((line, i) => ctx.fillText(line, 68, top + leading * i + size * .87));
  const y = top + leading * lines.length + 24;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(69, y);
  ctx.bezierCurveTo(80, y - 10, 362, y - 15, 383, y - 5);
  ctx.bezierCurveTo(363, y - 1, 137, y + 4, 73, y + 7);
  ctx.fill();
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, canvas.toBuffer('image/png'));
  return { output, width: 1200, height: 630, size };
}

async function renderSite() {
  const docs = path.join(root, 'docs');
  const files = fs.readdirSync(docs, { recursive: true }).filter(file => file.endsWith('.html')).sort();
  const written = new Set();
  for (const file of files) {
    const $ = load(fs.readFileSync(path.join(docs, file), 'utf8'));
    const alt = $('meta[property="og:image:alt"]').attr('content');
    // Only templates using social-preview participate. Keep custom covers intact.
    if (!alt?.endsWith(' · Coffee & Fun')) continue;
    const url = '/' + file.replace(/index\.html$/, '');
    const slug = url.split('/').filter(Boolean).at(-1) || 'home';
    const output = path.join(root, 'src', socialPath(url));
    if (written.has(output)) throw new Error('Duplicate preview path: ' + output);
    const art = artwork(slug);
    const title = alt.slice(0, -' · Coffee & Fun'.length);
    const label = $('.po-hero').length ? 'From the blog' : url.startsWith('/help/') ? 'Help guide'
      : url.startsWith('/fpl/') ? 'Fantasy football' : url.startsWith('/coffee/') ? 'Coffee journal'
      : url.startsWith('/authors/') ? 'Our authors' : $('[data-tool]').length ? 'Tools & games'
      : art.file ? 'Our apps' : title.includes('Coffee & Fun') ? 'From the studio' : 'Coffee & Fun';
    const tone = [...slug].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    await renderCard({ output, art, label, tone, paragraphs: [title] });
    written.add(output);
  }
  if (!written.size) throw new Error('Run npm run build before generating previews.');
  console.log('Rendered', written.size, 'social previews at 1200 × 630.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--site') await renderSite();
  else {
    const args = process.argv.slice(2);
    function option(key) {
      const index = args.indexOf(key);
      if (index >= 0) return args.splice(index, 2)[1];
    }
    const theme = option('--theme'), icon = option('--icon');
    const [output, ...paragraphs] = args;
    if (!output || !paragraphs.length) throw new Error('Provide an output filename and headline.');
    await renderCard({ output, paragraphs, theme, icon });
  }
}
