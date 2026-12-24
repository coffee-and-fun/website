// Render the live dial's own letters and minute dots for the 7:32 link preview.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadImage } from 'canvas';
import clock from '../src/assets/js/pages/word-clock.js';

const images = new URL('../src/assets/images/', import.meta.url);

export async function wordClockCover(ctx, { displayName, coverLines, brand }) {
  const file = fileURLToPath(new URL('apps/word-clock-wall.webp', images));
  const wall = await loadImage(execFileSync('dwebp', [file, '-quiet', '-o', '-']));
  const logo = await loadImage(fileURLToPath(new URL('brand/coffee-and-fun-logo-dark.png', images)));
  ctx.save();
  ctx.globalAlpha = .52;
  ctx.drawImage(wall, 0, 0, 1200, 675);
  ctx.restore();
  const wash = ctx.createLinearGradient(0, 0, 680, 0);
  wash.addColorStop(0, brand.background);
  wash.addColorStop(1, brand.background + '00');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.drawImage(logo, 49, 35, 156, 156);
  ctx.fillStyle = '#24231f';
  ctx.font = 'bold 94px Arial';
  ctx.fillText(displayName, 63, 322, 524);
  ctx.font = '36px Arial';
  ctx.fillText(coverLines[0], 68, 400, 512);
  ctx.fillText(coverLines[1], 68, 451, 512);

  ctx.translate(622, 57);
  const plate = ctx.createLinearGradient(0, 340, 516, 90);
  plate.addColorStop(0, '#121315');
  plate.addColorStop(1, '#35363a');
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.roundRect(0, 0, 516, 516, 5);
  ctx.save();
  ctx.shadowColor = '#18140eb3';
  ctx.shadowOffsetX = -9;
  ctx.shadowOffsetY = 16;
  ctx.shadowBlur = 22;
  ctx.fill();
  ctx.restore();
  const { lit, dots } = clock.wordsFor(7, 32);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffffff9c';
  [...clock.rows.join('')].forEach((letter, i) => {
    const on = lit.has(i);
    ctx.shadowBlur = on ? 7 : 0;
    ctx.fillStyle = on ? '#ffffff' : '#636469';
    ctx.font = on ? 'bold 24px Arial' : '24px Arial';
    ctx.fillText(letter, 83 + i % 11 * 35, 96 + Math.floor(i / 11) * 36);
  });
  ctx.fillStyle = '#ffffff';
  ctx.shadowBlur = 7;
  for (const [x, y] of [[28, 28], [488, 28], [488, 488], [28, 488]].slice(0, dots)) {
    ctx.beginPath();
    ctx.arc(x, y, 2.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#85868a';
  ctx.font = 'bold 8px Arial';
  ctx.fillText('C O F F E E   &   F U N', 258, 488);
}
