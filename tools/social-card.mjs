// Preview cards are checked in, so deployments don't depend on native canvas.
// npm run build && npm run social && npm run build
// node tools/social-card.mjs cover.png "A single headline" [--icon image.png] [--theme page]
import { createCanvas, loadImage, registerFont } from 'canvas';
import { execFileSync } from 'node:child_process';
import { Liquid } from 'liquidjs';
import { load } from 'cheerio';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { socialPath, previewLabel } from './social-path.mjs';
import { freeToolCover } from './free-tool-art.mjs';
import { chefCover } from './chef-art.mjs';
import { tilesCover } from './tiles-art.mjs';
import { wordClockCover } from './word-clock-art.mjs';
import { privateLineCover } from './private-line-art.mjs';
import { minecraftCover } from './minecraft-art.mjs';
import projectCards from '../src/_data/projectCards.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const assets = path.join(root, 'src/assets');
const images = path.join(assets, 'images');
const ink = '#ab5e45';
const accent = '#ce7157';
const paper = '#fef5ec';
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
    [/fantasy-premier|gameweek/, 'keeper'], [/gta-6|game-accessibility|minecraft-accessibility|nintendo-switch/, 'game-night'],
    [/pet-cat|markdown.*(cat|chaos-zone-update)|cat.*markdown/, 'search-cat'],
    [/markdown|notes|writing/, 'pencil'], [/privacy|password|incognito|spoiler|signing|private-key|hidden-text/, 'lock'],
    [/psa|pokemon|card/, 'cards'], [/email|mail|signature/, 'letter'], [/video-metadata/, 'film'], [/metadata|photo|image/, 'photo'],
    [/accessibility|representation/, 'embrace'], [/movie|netflix|dvd|video|cinema/, 'film'],
    [/minecraft|game-?boy|xbox|lego|gaming/, 'pixel-grid'], [/emoji|snoopification/, 'faces'],
    [/chrome|extension|browser/, 'tabs'], [/app-store|apple|ios|mac-/, 'app-builder'],
    [/developer|code|node|api|scrap|reverse|program|production/, 'code'], [/coffee|team|year/, 'coffee-stack']
  ];
  return { sketch: subjects.find(([rule]) => rule.test(slug))?.[1] || 'bookworm' };
}

// Render the very same line work as the page. Rasterize at twice display size.
async function illustration({ sketch, file }, brand) {
  const key = file || [sketch, brand?.accent, brand?.background, brand?.foreground].join(':');
  if (artCache.has(key)) return artCache.get(key);
  let svg;
  if (file) {
    svg = fs.readFileSync(file, 'utf8');
    svg = svg.replace(/<rect width="160" height="160" rx="42"[^>]*\/>/, '')
      .replace('width="160" height="160"', 'width="800" height="800"');
  } else {
    svg = liquid.renderSync(drawing, { drawing: sketch })
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1050" height="800" ')
      .replaceAll('class="cf-journal-accent"', 'stroke="' + (brand?.foreground || accent) + '"')
      .replaceAll('currentColor', brand?.accent || ink)
      .replaceAll('var(--cf-paper, #fef5ec)', brand?.background || paper);
    if (!svg.includes('<path')) throw new Error('Unknown journal drawing: ' + sketch);
  }
  const result = await loadImage(Buffer.from(svg));
  artCache.set(key, result);
  return result;
}

// Choose line breaks at a reference size, keeping short phrases together.
// Use the actual ascenders and descenders because Pacifico's loops are tall.
function fit(ctx, paragraphs) {
  ctx.font = '100px Pacifico';
  const metrics = new Map();
  function measure(text) {
    if (!metrics.has(text)) metrics.set(text, ctx.measureText(text));
    return metrics.get(text);
  }
  const phrases = paragraphs.map(text => text.replace(/Coffee & Fun|Apple Mail|Chrome Web Store|App Store|Game Boy|Pokémon Cards|San Francisco|GTA 6|LEGO Smart Play|PSA \d+|Gameweek \d+/g,
    phrase => phrase.replaceAll(' ', '\u00a0')).split(' '));
  let best;
  for (let width = 1100; width >= 300; width -= 10) {
    const lines = phrases.flatMap(([first, ...words]) => {
      const lines = [first];
      for (const word of words) {
        const candidate = lines.at(-1) + ' ' + word;
        if (measure(candidate).width > width) lines.push(word);
        else lines[lines.length - 1] = candidate;
      }
      return lines;
    });
    const widths = lines.map(line => measure(line).width);
    const widest = Math.max(...widths);
    const ascent = measure(lines[0]).actualBoundingBoxAscent;
    const descent = measure(lines.at(-1)).actualBoundingBoxDescent;
    const leading = 137;
    const height = (lines.length - 1) * leading + ascent + descent;
    // Short titles can use the full middle band. Taller ones need space
    // for the flight trail above and the subject and logo on either side.
    const horizontal = Math.min((lines.length === 1 ? 934 : 854) / widest, 249 / height);
    const vertical = Math.min(870 / widest, 768 / widths[0], 672 / widths.at(-1), 354 / height);
    const scale = Math.min(1.52, Math.max(horizontal, vertical));
    const balance = Math.min(...widths) / widest;
    let score = scale * (.78 + .22 * balance);
    for (const line of lines.slice(0, -1)) {
      if (/\b(an?|the|and|in|of|to|on|for|with)$| &$| -$/i.test(line)) score *= .89;
      if (/[,:?!]$/.test(line)) score *= 1.05;
    }
    if (!best || score > best.score) best = { lines, scale, score, leading, ascent, height };
  }
  return best;
}

function studioHeadline(ctx, paragraphs, output) {
  const title = paragraphs.map(previewLabel).filter(Boolean);
  if (!title.length) throw new Error('Missing preview title: ' + output);
  const { lines, scale, height, ascent, leading } = fit(ctx, title);
  const size = Math.floor(scale * 100);
  if (size < 48) throw new Error('Set a shorter preview title for ' + title.join(' '));
  ctx.save();
  ctx.translate(600, 290 - height * scale / 2);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d98f77';
  const end = Math.min(ctx.measureText(lines.at(-1)).width * .38, 240);
  const base = (lines.length - 1) * leading + ascent;
  ctx.beginPath();
  ctx.moveTo(-end, base + 26);
  ctx.bezierCurveTo(-end, base + 19, end * .7, base + 22, end, base + 10);
  ctx.bezierCurveTo(end * 1.05, base + 24, end * .3, base + 28, -end * .97, base + 30);
  ctx.fill();
  for (const [i, line] of lines.entries()) {
    const y = ascent + leading * i;
    ctx.fillStyle = '#ffb4a5';
    ctx.fillText(line, 4, y + 6);
    ctx.fillStyle = '#87502f';
    ctx.fillText(line, 0, y);
  }
  ctx.restore();
  return { size, tall: height * scale > 249 };
}

// Keep the platform and availability lines between the two corner drawings.
async function productHeadline(ctx, product) {
  const { displayName, brand, icon, mark, logoDrawing, coverLines } = product;
  if (coverLines?.length !== 2 || !coverLines.every(line => line.trim())) {
    throw new Error('Expected two short product cover lines for ' + displayName);
  }
  const image = logoDrawing
    ? await illustration({ sketch: logoDrawing }, brand)
    : await loadImage(path.join(root, 'src', mark || icon));
  const width = logoDrawing ? 178 : 160;
  const height = width * image.height / image.width;
  ctx.drawImage(image, 600 - width / 2, 137 - height / 2, width, height);

  const face = '"Helvetica Neue", Arial, sans-serif';
  function drawLine(text, weight, max, width, baseline, fill) {
    ctx.font = weight + ' 100px ' + face;
    const size = Math.min(max, Math.floor(width * 100 / ctx.measureText(text).width));
    if (size < 34) throw new Error('Shorten the product preview text: ' + text);
    ctx.font = weight + ' ' + size + 'px ' + face;
    ctx.fillStyle = fill;
    ctx.fillText(text, 600, baseline);
    return size;
  }

  ctx.textAlign = 'center';
  const size = drawLine(displayName, 'bold', 116, 1060, 330, brand.foreground);
  ctx.fillStyle = brand.stroke;
  ctx.beginPath();
  ctx.moveTo(350, 372);
  ctx.bezierCurveTo(396, 359, 724, 367, 848, 355);
  ctx.bezierCurveTo(868, 375, 501, 387, 358, 382);
  ctx.fill();
  drawLine(coverLines[0], 'bold', 46, 710, 462, brand.accent);
  drawLine(coverLines[1], 'normal', 38, 710, 522, brand.foreground);
  return { size, tall: false };
}

// Match the product page's Ink preview. Keep the landscape and sprite pixel sharp.
async function editorCover(ctx, { brand, coverLines, displayName }) {
  const [scene, screenshot, cat] = await Promise.all([
    'products/markdown-editor-night.png', 'apps/markdown-editor-app@2x.png', 'products/markdown-editor-cat.png'
  ].map(file => loadImage(path.join(images, file))));
  ctx.save();
  ctx.fillStyle = '#08090f';
  ctx.fillRect(0, 0, 1200, 630);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scene, 0, 0, 1200, 552);
  const sky = ctx.createLinearGradient(0, 0, 0, 68);
  sky.addColorStop(.04, brand.background);
  sky.addColorStop(1, brand.background + '00');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1200, 68);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 90px "Helvetica Neue", Arial';
  ctx.fillText(displayName, 600, 134, 825);
  ctx.font = '36px "Helvetica Neue", Arial';
  ctx.fillText(coverLines[0], 600, 196, 800);
  ctx.fillStyle = '#eeeefe';
  ctx.font = '27px "Helvetica Neue", Arial';
  ctx.fillText(coverLines[1], 600, 241, 750);

  const width = 784, height = Math.round(width * screenshot.height / screenshot.width);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.quality = 'best';
  ctx.translate((1200 - width) / 2, 320);
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 18);
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 12;
  ctx.shadowColor = '#0009';
  ctx.fillStyle = brand.background;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.drawImage(screenshot, 0, 0, width, height);
  ctx.strokeStyle = '#ffffff88';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.translate(965, 320);
  ctx.scale(-1, 1);
  ctx.drawImage(cat, 0, 192, 96, 96, 0, -106, 106, 106);
  ctx.restore();
}

// The cleanup page and Apps catalog use this same cut-out bird.
async function cleanupCover(ctx, { displayName, coverLines }) {
  const bird = path.join(images, 'apps/tweet-cleanup-sticker.webp');
  const sticker = await loadImage(execFileSync('dwebp', [bird, '-quiet', '-o', '-']));
  const logo = await loadImage(path.join(images, 'brand/coffee-and-fun-logo-dark.png'));
  const navy = '#182039';
  ctx.fillStyle = '#13776422';
  for (let x = 20; x < 1200; x += 40) ctx.fillRect(x, 0, 1.5, 630);
  for (let y = 15; y < 630; y += 40) ctx.fillRect(0, y, 1200, 1.5);
  ctx.drawImage(logo, 48, 2, 165, 165);

  ctx.save();
  ctx.translate(65, 281);
  ctx.rotate(-.052);
  ctx.transform(1, 0, -.16, 1, 0, 0);
  ctx.font = '123px "Arial Black", sans-serif';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = navy;
  ctx.lineWidth = 17;
  displayName.toUpperCase().split(' ').forEach((line, i) => {
    const y = i * 129;
    ctx.strokeText(line, 0, y + 8, 615);
    ctx.strokeText(line, 0, y, 615);
    ctx.fillStyle = i ? '#ffdc57' : '#fff9e9';
    ctx.fillText(line, 0, y, 615);
  });
  ctx.restore();
  ctx.save();
  ctx.shadowColor = navy;
  ctx.shadowOffsetY = 7;
  ctx.drawImage(sticker, 702, 57, 460, 460);
  ctx.restore();

  ctx.fillStyle = navy;
  ctx.font = 'bold 46px Arial';
  ctx.fillText(coverLines[0], 62, 506);
  ctx.font = '38px Arial';
  ctx.fillText(coverLines[1], 62, 562);
}

// Use the generator's winged letter, gridded background and airmail trim.
async function signatureCover(ctx, { displayName, mark, coverLines }) {
  const envelope = await illustration({ file: path.join(root, 'src', mark) });
  const logo = await loadImage(path.join(images, 'brand/coffee-and-fun-logo-dark.png'));
  const navy = '#182341';
  ctx.fillStyle = '#3269a823';
  for (let x = 18; x < 1200; x += 48) ctx.fillRect(x, 0, 1.5, 630);
  for (let y = 22; y < 630; y += 48) ctx.fillRect(0, y, 1200, 1.5);
  ctx.drawImage(logo, 40, 3, 164, 164);

  ctx.save();
  ctx.translate(58, 246);
  ctx.rotate(-.05);
  ctx.transform(1, 0, -.16, 1, 0, 0);
  ctx.font = '86px "Arial Black", sans-serif';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = navy;
  ctx.lineWidth = 14;
  const words = displayName.toUpperCase().split(' ');
  const last = words.pop();
  [words.join(' '), last].forEach((line, i) => {
    const y = i * 96;
    ctx.strokeText(line, 0, y + 6, 688);
    ctx.strokeText(line, 0, y, 688);
    ctx.fillStyle = i ? '#ffd43d' : '#fffaf0';
    ctx.fillText(line, 0, y, 688);
  });
  ctx.restore();
  ctx.drawImage(envelope, 780, 11, 404, 404);

  ctx.fillStyle = '#fff';
  ctx.strokeStyle = navy;
  ctx.lineWidth = 5;
  ctx.fillRect(-5, 404, 1210, 175);
  ctx.strokeRect(-5, 404, 1210, 175);
  for (const y of [407, 552]) {
    for (let x = -40; x < 1220; x += 60) {
      ctx.fillStyle = x % 120 === 20 ? '#4483df' : '#f65e58';
      ctx.beginPath();
      ctx.moveTo(x, y + 24);
      ctx.lineTo(x + 18, y);
      ctx.lineTo(x + 51, y);
      ctx.lineTo(x + 33, y + 24);
      ctx.fill();
    }
  }
  ctx.fillStyle = navy;
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Arial';
  ctx.fillText(coverLines[0], 600, 481);
  ctx.font = '36px Arial';
  ctx.fillText(coverLines[1], 600, 530);
}

// The logo and sketches stay in the margins. The title gets the same offset
// coral lettering and tapered brush underline as the studio's front page.
export async function renderCard({ output, paragraphs, icon, theme = 'blog', art, product }) {
  const canvas = createCanvas(1200, 630);
  const ctx = canvas.getContext('2d');
  const brand = product?.brand;
  ctx.fillStyle = brand?.background || paper;
  ctx.fillRect(0, 0, 1200, 630);
  if (product?.panelDrawing === 'private-line') {
    await privateLineCover(ctx, product);
    return saveCard(canvas, output, 112);
  }
  if (product?.panelDrawing === 'minecraft') {
    await minecraftCover(ctx, product);
    return saveCard(canvas, output, 88);
  }
  if (product?.panelDrawing === 'word-clock') {
    await wordClockCover(ctx, product);
    return saveCard(canvas, output, 94);
  }
  if (product?.panelDrawing === 'sweep') {
    await cleanupCover(ctx, product);
    return saveCard(canvas, output, 123);
  }
  if (product?.panelDrawing === 'airmail') {
    await signatureCover(ctx, product);
    return saveCard(canvas, output, 86);
  }
  if (product?.panelDrawing === 'tiles') {
    await tilesCover(ctx, product);
    return saveCard(canvas, output, 96);
  }
  if (product?.slug === 'markdown-editor') {
    await editorCover(ctx, product);
    return saveCard(canvas, output, 86);
  }
  if (product?.portrait) {
    const { size, icon } = await chefCover(ctx, product);
    return { ...saveCard(canvas, output, size), icon };
  }
  if (product && await freeToolCover(ctx, product)) return saveCard(canvas, output, 93);
  const { size, tall } = product ? await productHeadline(ctx, product) : studioHeadline(ctx, paragraphs, output);
  function place(image, x, y, width, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const h = image.height * width / image.width;
    ctx.drawImage(image, -width / 2, -h / 2, width, h);
    ctx.restore();
  }
  const subject = product ? await illustration({ sketch: product.panelDrawing }, brand)
    : icon ? await loadImage(path.resolve(icon))
    : await illustration(art || { sketch: theme === 'blog' ? 'bookworm' : 'maker' });
  place(await illustration({ sketch: 'stars' }, brand), tall ? 88 : 103, 92, 88, -.2);
  place(await illustration({ sketch: 'beans' }, brand), tall ? 145 : 173, 141, 64, .15);
  place(await illustration({ sketch: 'paper-plane' }, brand), 1080, 103, 157, -.08);
  if (icon && !product) place(subject, 1072, 510, Math.min(144, 144 * subject.width / subject.height));
  else place(subject, 1061, 505, art?.file && !product ? 168 : 201, -.065);
  const logo = brand?.wordmark === 'light' ? 'coffee-and-fun-logo.png' : 'coffee-and-fun-logo-dark.png';
  if (brand?.wordmark === 'multiply') ctx.globalCompositeOperation = 'multiply';
  place(await loadImage(path.join(images, 'brand', logo)), 116, 505, 162);
  return saveCard(canvas, output, size);
}

function saveCard(canvas, output, size) {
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
    const product = projectCards[url];
    const source = $('.help-doc-page .guide-icon img').first().attr('src');
    const icon = /^\/assets\/images\/[\w/-]+\.png$/.test(source) ? path.join(root, 'src', source) : undefined;
    const art = source?.startsWith('/assets/images/marks/') ? { file: path.join(root, 'src', source) } : artwork(slug);
    const title = alt.slice(0, -' · Coffee & Fun'.length);
    const chefIcon = path.join(images, 'apps/gordon-ramsay-timer.png');
    try {
      const result = await renderCard({ output, art, icon, product, paragraphs: [title] });
      if (result.icon) fs.writeFileSync(chefIcon, result.icon);
    } catch (error) {
      if (error.code !== 'ENOENT' || error.path !== 'dwebp' || !fs.existsSync(output) || (product?.portrait && !fs.existsSync(chefIcon))) throw error;
      console.warn('Install dwebp to refresh the artwork for ' + product.displayName + '. Kept the existing artwork.');
      continue;
    }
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
