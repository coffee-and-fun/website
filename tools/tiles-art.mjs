// Draw from the game's two-piece sprite, keeping the board and its winning row legible at link-preview size.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadImage } from 'canvas';

const images = new URL('../src/assets/images/', import.meta.url);
const ink = '#211c37', paper = '#fff9e9', gold = '#ffd43d';

export async function tilesCover(ctx, { coverLines }) {
  const sprite = fileURLToPath(new URL('apps/tactical-tiles.webp', images));
  const pieces = await loadImage(execFileSync('dwebp', [sprite, '-quiet', '-o', '-']));
  const logo = await loadImage(fileURLToPath(new URL('brand/coffee-and-fun-logo-dark.png', images)));
  const unit = pieces.height;

  function piece(side, x, y, size, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.shadowColor = ink;
    ctx.shadowOffsetY = size * .027;
    ctx.drawImage(pieces, side === 'X' ? 0 : unit, 0, unit, unit, -size/2, -size/2, size, size);
    ctx.restore();
  }

  function key(x, y, size, radius, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, size, size, radius);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  ctx.fillStyle = '#7152a423';
  for (let x = 20; x < 1200; x += 40) ctx.fillRect(x, 0, 1.5, 630);
  for (let y = 15; y < 630; y += 40) ctx.fillRect(0, y, 1200, 1.5);

  ctx.save();
  ctx.translate(600, 110);
  ctx.rotate(-.046);
  ctx.transform(1, 0, -.16, 1, 0, 0);
  ctx.font = '96px "Arial Black"';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 14;
  const left = -ctx.measureText('TACTICAL TILES').width/2;
  ctx.strokeText('TACTICAL TILES', left, 6);
  ctx.strokeText('TACTICAL TILES', left, 0);
  ctx.fillStyle = paper;
  ctx.fillText('TACTICAL', left, 0);
  ctx.fillStyle = gold;
  ctx.fillText('TILES', left + ctx.measureText('TACTICAL ').width, 0);
  ctx.restore();

  piece('X', 242, 316, 280, -.12);
  piece('O', 958, 316, 280, .10);
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = ink;
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(87, 279);
  for (const [x,y] of [[54,332],[78,330],[65,372],[115,310],[91,313],[111,278]]) ctx.lineTo(x,y);
  ctx.closePath();
  ctx.moveTo(1100, 179);
  ctx.quadraticCurveTo(1104,216,1139,222);
  ctx.quadraticCurveTo(1106,226,1099,264);
  ctx.quadraticCurveTo(1094,228,1062,222);
  ctx.quadraticCurveTo(1095,216,1100,179);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  key(428, 153, 344, 30, ink);
  key(428, 145, 344, 30, '#40395d');
  const win = [2, 5, 8];
  for (let i = 0; i < 16; i++) {
    const x = 477 + (i % 4)*82, y = 192 + Math.floor(i/4)*82;
    const won = win.includes(i);
    key(x-38, y-35, 76, 13, won ? '#e7a427' : '#d9c8b9');
    key(x-38, y-38, 76, 13, won ? gold : paper);
    if (won || i === 9) piece('X', x, y, 57);
    if ([1, 3, 4].includes(i)) piece('O', x, y, 57);
  }
  ctx.beginPath();
  ctx.moveTo(664, 169);
  ctx.lineTo(454, 379);
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Arial';
  ctx.fillText(coverLines[0], 600, 552);
  ctx.font = '30px Arial';
  ctx.fillText(coverLines[1], 600, 598);
  ctx.drawImage(logo, 34, 478, 128, 128 * logo.height / logo.width);
}
