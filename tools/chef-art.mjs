// The small app icon and the sharing card use the same still as the timer.
// node-canvas doesn't decode WebP. Convert in memory, only for this artwork.
import { execFileSync } from 'node:child_process';
import { createCanvas, loadImage } from 'canvas';
import { fileURLToPath } from 'node:url';

const images = new URL('../src/assets/images/', import.meta.url);
const ink = '#35121c';
const red = '#bf2718';
const cream = '#fffaf0';

async function portrait(file) {
  const path = fileURLToPath(new URL('../src' + file, import.meta.url));
  return loadImage(execFileSync('dwebp', [path, '-quiet', '-resize', '680', '680', '-o', '-']));
}

function burst(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd338';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#ffe58a';
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, 0, Math.PI / 20);
    ctx.fill();
    ctx.rotate(Math.PI / 10);
  }
  ctx.restore();
}

function sticker(ctx, photo, x, y, side, edge) {
  const mask = createCanvas(side, side);
  const m = mask.getContext('2d');
  m.drawImage(photo, 0, 0, side, side);
  m.globalCompositeOperation = 'source-in';
  m.fillStyle = '#fff';
  m.fillRect(0, 0, side, side);
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    ctx.drawImage(mask, x + Math.round(edge * Math.cos(a)), y + Math.round(edge * Math.sin(a)));
  }
  ctx.drawImage(photo, x, y, side, side);
}

function chefIcon(photo) {
  const canvas = createCanvas(192, 192);
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.roundRect(0, 0, 192, 192, 46);
  ctx.clip();
  burst(ctx, 96, 96, 140);
  sticker(ctx, photo, -72, -4, 336, 4);
  return canvas.toBuffer('image/png');
}

export async function chefCover(ctx, card) {
  const photo = await portrait(card.portrait);
  const size = 116;
  ctx.fillStyle = '#91d6c1';
  for (let x = 30; x < 1200; x += 76) ctx.fillRect(x, 0, 3, 630);
  for (let y = 28; y < 630; y += 76) ctx.fillRect(0, y, 1200, 3);
  burst(ctx, 910, 332, 304);
  sticker(ctx, photo, 562, 35, 680, 10);

  const logo = await loadImage(fileURLToPath(new URL('brand/favicon.png', images)));
  ctx.drawImage(logo, 57, 27, 96, 96);
  ctx.fillStyle = ink;
  ctx.font = '42px Pacifico';
  ctx.fillText('Coffee & Fun', 156, 94);
  ctx.font = '900 ' + size + 'px "Arial Black", "Helvetica Neue", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 12;
  ctx.strokeStyle = cream;
  card.displayName.toUpperCase().split(' ').forEach((word, i) => {
    const y = 233 + i * size;
    ctx.strokeText(word, 60, y, 536);
    ctx.fillText(word, 60, y, 536);
  });

  ctx.save();
  ctx.translate(65, 390);
  ctx.rotate(-.045);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.roundRect(0, 0, 522, 118, 21);
  ctx.fill();
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.roundRect(6, 6, 510, 98, 15);
  ctx.fill();
  ctx.fillStyle = cream;
  ctx.textAlign = 'center';
  ctx.font = '900 62px "Arial Black", "Helvetica Neue", sans-serif';
  ctx.fillText(card.coverLines[0].toUpperCase(), 261, 78, 462);
  ctx.restore();
  ctx.fillStyle = ink;
  ctx.font = 'bold 30px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(card.coverLines[1].toUpperCase(), 72, 572, 520);
  return { size, icon: chefIcon(photo) };
}
