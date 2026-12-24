// Draw at share size from the same SVGs as the Apps shelf. Keep the paper
// around each poster in the tool's catalog color.
import { loadImage, registerFont } from 'canvas';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const asset = path => fileURLToPath(new URL('../src/assets/' + path, import.meta.url));
registerFont(asset('fonts/VT323-Regular.ttf'), { family: 'VT323' });
const heavy = '"Arial Black", sans-serif';
const serif = 'Georgia, serif';
const mono = '"Courier New", monospace';

// Line breaks are intentional. Both lines of supporting copy come from projectCards.
const posters = {
  'craigslist-feed-builder': ['Listing|Watcher', '#fff9e9', '#122b47', '#195778', serif],
  'mp3-transcript': ['MP3 to text', '#f4efe3', '#222328', '#993016', heavy],
  'focus-timer': ['Focus|Timer', '#faf5e9', '#242522', '#b23719', heavy],
  'silicon-dreams': ['Silicon Dreams', '#84d6cb', '#171629', '#171629', 'VT323'],
  'chrome-extension-icon-generator': ['Chrome|Extension Icons', '#1746ac', '#ffffff', '#ffcd53', heavy],
  'secret-message-image-encoder': ['Hide Text|in Images', '#f8e2b6', '#173f38', '#9d2c24', mono],
  'meta-tags': ['Meta Tag|Generator', '#25234b', '#f3efff', '#cced76', mono],
  'text-converter': ['Text Case|Converter', '#fbf6e9', '#221d1a', '#ad302e', serif],
  'timezone-converter': ['Time Zone|Converter', '#ffdfb6', '#18274d', '#613450', heavy],
  'receipt-generator': ['Receipt|Generator', '#f6efff', '#392541', '#11614c', mono],
  'meta-images': ['Photo Metadata|Remover', '#292927', '#fff1d6', '#ff916b', heavy],
  emoji: ['Emoji|Search', '#ffde83', '#382155', '#6b2261', heavy],
  netflix: ['Netflix|Categories', '#24161e', '#fff3ce', '#ffa383', heavy],
  'contrast-checker': ['Color Contrast|Checker', '#fffdf3', '#172523', '#176453', serif],
  'dyslexia-font-tester': ['Dyslexia|Font Tester', '#fff9e9', '#143f36', '#40665b', serif],
  'accessible-palette-generator': ['Accessible|Palettes', '#f8f5eb', '#1e2331', '#56459b', heavy],
  flip: ['Flip a Coin', '#1c1733', '#fff0d0', '#ffd266', serif],
  'vibe-check': ['Vibe|Check', '#d9ccff', '#291449', '#291449', heavy],
  'citizenship-test': ['U.S. Citizenship|Practice', '#fef9eb', '#173358', '#ab342d', serif],
  'realtor-exam-prep': ['Real Estate|Exam Prep', '#124739', '#fff9e9', '#ffb17f', heavy],
  'drop-dungeon': ['Drop Dungeon', '#110f22', '#fff5d2', '#ffcd62', 'VT323']
};

export async function freeToolCover(ctx, { mark, coverLines }) {
  const slug = mark?.split('/').pop().replace(/\.svg$/, '');
  if (!Object.hasOwn(posters, slug)) return false;
  const [title, paper, ink, accent, face] = posters[slug];
  const lines = title.split('|');
  const night = ink.startsWith('#f');
  const logo = await loadImage(asset('images/brand/coffee-and-fun-logo' + (night ? '' : '-dark') + '.png'));
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const disc = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  };
  const text = (value, x, y, font, color, width) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  };
  const grid = (color, step, dots = false) => {
    for (let x = 0; x < 1200; x += step) {
      if (dots) {
        for (let y = 0; y < 630; y += step) disc(x, y, 2, color);
      } else {
        rect(x, 0, 1, 630, color);
        rect(0, x, 1200, 1, color);
      }
    }
  };
  ctx.save();
  ctx.beginPath(); ctx.rect(14, 14, 1172, 602); ctx.clip();
  rect(0, 0, 1200, 630, paper);

  if (slug === 'drop-dungeon') {
    const hall = await loadImage(execFileSync('dwebp',
      [asset('images/apps/drop-dungeon-hall.webp'), '-quiet', '-o', '-'], { maxBuffer: 8_000_000 }));
    ctx.drawImage(hall, 0, -22, 1200, 675);
    ctx.textAlign = 'center';
    ctx.drawImage(logo, 545, 44, 110, 110);
    text('DROP', 600, 274, '166px VT323', ink, 680);
    text('DUNGEON', 600, 395, '182px VT323', accent, 680);
    coverLines.forEach((line, i) => text(line, 600, 473 + i * 45, 'bold 36px Arial', ink, 675));
    ctx.restore();
    return true;
  }

  const svg = readFileSync(asset('images/marks/' + slug + '.svg'), 'utf8')
    .replace(/<rect width="160"[^>]+\/>/, '')
    .replace('width="160" height="160"', 'width="720" height="720"');
  const art = await loadImage(Buffer.from(svg));
  let size = 476, angle = 0, x = 924, y = 310;
  switch (slug) {
    case 'realtor-exam-prep':
    case 'chrome-extension-icon-generator':
      grid('#ffffff26', 35);
      for (let n = 52; n < 1180; n += 20) rect(n, 581, 2, (n - 52) % 100 === 0 ? 24 : 12, ink);
      break;
    case 'vibe-check':
    case 'emoji':
      grid(ink + '30', 22, true);
      if (slug === 'vibe-check') angle = -.12;
      else disc(x, y, 231, '#ffefe2');
      break;
    case 'mp3-transcript':
      ['#ffb728','#f96425','#b03017'].forEach((color, i) => {
        rect(74, 176 + i * 15, 190, 15, color);
        rect(740, 246 + i * 47, 480, 47, color);
      });
      break;
    case 'focus-timer':
      rect(73, 161, 545, 4, ink);
      for (let n = 0; n < 60; ++n) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(n * Math.PI / 30);
        rect(-2, -251, 4, n % 5 ? 11 : 23, ink); ctx.restore();
      }
      size = 438;
      break;
    case 'silicon-dreams': {
      const valley = await loadImage(Buffer.from(readFileSync(asset('images/apps/silicon-valley.svg'), 'utf8')
        .replace('<svg ', '<svg width="1200" height="750" ')));
      ctx.drawImage(valley, 0, -120);
      rect(57, 191, 661, 289, ink); rect(63, 197, 649, 277, '#fff4d8');
      rect(63, 197, 649, 38, '#ffb186'); rect(63, 235, 649, 5, ink);
      size = 420; y = 329;
      break;
    }
    case 'timezone-converter':
      disc(1110, 313, 415, '#6375ac');
      disc(1004, 118, 37, '#ffcd67');
      disc(1124, 467, 7, '#ffcd67'); disc(800, 120, 5, '#fff');
      break;
    case 'flip':
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      for (const a of [-.48, .48]) {
        ctx.beginPath(); ctx.ellipse(x, y, 300, 114, a, 0, Math.PI * 2); ctx.stroke();
      }
      for (const [u, v] of [[636,210],[1147,481],[762,91],[675,507]]) {
        rect(u - 13, v - 2, 26, 4, accent); rect(u - 2, v - 18, 4, 36, accent);
      }
      break;
    case 'receipt-generator':
      rect(745, 14, 378, 602, '#fff');
      for (let n = 748; n < 1123; n += 22) disc(n, 17, 9, paper);
      for (let n = 775; n < 1100; n += 8) rect(n, 532, n % 3 + 2, 48, ink);
      angle = .12; y = 270;
      break;
    case 'meta-images':
    case 'netflix':
      for (let n = 44; n < 1175; n += 42) {
        for (const h of [43, 586]) {
          if (slug === 'netflix') disc(n, h, 8, '#ffcc78');
          else rect(n - 10, h - 8, 21, 16, ink);
        }
      }
      angle = -.1;
      break;
    case 'meta-tags':
      grid('#a5a4fa49', 24, true);
      disc(x, y, 239, '#716abe');
      rect(76, 165, 170, 7, accent); rect(259, 165, 79, 7, '#fb96b8');
      break;
    case 'secret-message-image-encoder':
      for (let n = 0; n < 3; n++) rect(763, 110+n*197, 345, 32, '#163d3833');
      angle = -.13;
      break;
    case 'citizenship-test':
      for (let n = 0; n < 1200; n += 85) {
        for (const h of [14,602]) {
          rect(n, h, 27, 14, ink); rect(n + 42, h, 27, 14, accent);
        }
      }
      angle = .13;
      break;
    case 'dyslexia-font-tester':
      rect(1010, 0, 82, 190, '#f78062');
      for (let n = 548; n < 593; n += 12) rect(47, n, 1100, 2, ink);
      break;
    case 'contrast-checker':
      disc(x, y, 249, '#b5ead5');
      x += 9; size = 441;
      rect(76, 163, 529, 6, ink); rect(76, 170, 245, 6, accent);
      break;
    case 'craigslist-feed-builder':
    case 'text-converter':
      for (const h of [164, 172, 543]) rect(72, h, 1056, 3, ink);
      rect(677, 190, 2, 330, ink);
      size = 392; y = 357;
      break;
    case 'accessible-palette-generator':
      ['#fc8f76','#ffbe58','#ffe686','#95e4ca','#769de9','#8261cc'].forEach((color, i) => rect(611+i*96, 14, 96, 78, color));
      y = 344;
      break;
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.drawImage(art, -size / 2, -size / 2, size, size);
  ctx.restore();

  const terminal = face === 'VT323';
  const weight = face === heavy || terminal ? '' : 'bold ';
  ctx.drawImage(logo, 64, 43, 112, 112);
  if (lines.length === 1) {
    text(title, 76, terminal ? 339 : 353, weight + (terminal ? 88 : 118) + 'px ' + face, ink, terminal ? 620 : 591);
  } else {
    const caps = slug === 'vibe-check' || slug === 'netflix';
    const font = weight + (caps ? 102 : 93) + 'px ' + face;
    lines.forEach((line, i) => {
      text(caps ? line.toUpperCase() : line, 73, 271 + i * 92, font, i ? accent : ink, 590);
    });
  }
  coverLines.forEach((line, i) => text(line, 77, (terminal ? 392 : 437) + i * 47,
    i ? '32px Arial' : 'bold 36px Arial', ink, terminal ? 609 : 583));
  ctx.restore();
  return true;
}
