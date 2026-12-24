// The same pair of cans hosts the chat and the link preview.
import { loadImage } from 'canvas';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const image = path => fileURLToPath(new URL('../src/assets/images/' + path, import.meta.url));

export async function privateLineCover(ctx, { coverLines }) {
  const cans = await loadImage(execFileSync('dwebp', [image('apps/private-line-cans.webp'), '-quiet', '-o', '-'], {
    maxBuffer: 8 * 1024 * 1024
  }));
  const studio = await loadImage(image('brand/coffee-and-fun-logo-dark.png'));
  const ink = '#201d19';
  ctx.beginPath();
  ctx.roundRect(20, 18, 1160, 588, 32);
  ctx.fillStyle = '#fff5df';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.shadowColor = ink;
  ctx.shadowOffsetY = 5;
  ctx.fill();
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  ctx.patternQuality = 'best';
  ctx.drawImage(cans, 183, 52, 834, 278);
  ctx.drawImage(studio, 36, 447, 152, 152);

  ctx.font = 'bold 112px Georgia';
  const first = ctx.measureText('Private ').width;
  ctx.font = 'italic bold 112px Georgia';
  const second = ctx.measureText('Line').width;
  const x = (1200 + first - second) / 2;
  ctx.fillStyle = '#00634f';
  ctx.fillText('Line', x, 445);
  ctx.font = 'bold 112px Georgia';
  ctx.fillStyle = ink;
  ctx.fillText('Private', x - first, 445);
  ctx.fillStyle = '#ef492a';
  ctx.beginPath();
  ctx.moveTo(x + 4, 466);
  ctx.quadraticCurveTo(x + 106, 445, x + second, 455);
  ctx.quadraticCurveTo(x + second + 7, 458, x + second, 461);
  ctx.quadraticCurveTo(x + 96, 458, x + 6, 472);
  ctx.quadraticCurveTo(x, 472, x + 4, 466);
  ctx.fill();

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px Arial';
  ctx.fillText(coverLines.join(' '), 600, 543, 814);
}
