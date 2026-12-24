// Use the converter's real block matches for both the example recipe and share card.
import { createCanvas, loadImage, registerFont } from 'canvas';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import generator from '../src/assets/js/pages/minecraft-pixel-art.js';

const asset = path => fileURLToPath(new URL('../src/assets/' + path, import.meta.url));
const webp = name => loadImage(execFileSync('dwebp', [asset('images/apps/minecraft-' + name + '.webp'), '-quiet', '-o', '-'], { maxBuffer: 8 * 1024 * 1024 }));

function sample(photo) {
  const side = 48;
  const canvas = createCanvas(side, side);
  const ctx = canvas.getContext('2d');
  ctx.patternQuality = 'best';
  ctx.drawImage(photo, 0, 0, side, side);
  const pixels = ctx.getImageData(0, 0, side, side).data;
  const plan = generator.matchBlocks(pixels, side, generator.PALETTES.All);
  generator.drawArt(canvas, plan.cells, side, side, 1);
  writeFileSync(asset('images/apps/minecraft-fox-blocks.png'), canvas.toBuffer());
  return canvas;
}

export async function minecraftCover(ctx, { coverLines, brand }) {
  registerFont(asset('fonts/VT323-Regular.ttf'), { family: 'VT323' });
  const scene = await webp('valley');
  const photo = await webp('fox');
  const art = sample(photo);
  const title = await loadImage(asset('images/apps/minecraft-title.png'));
  const logo = await loadImage(asset('images/brand/coffee-and-fun-logo.png'));
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function slot(image, x) {
    rect('#fff', x - 10, 211, 276, 276);
    rect('#535353', x - 10, 211, 270, 270);
    rect('#888', x - 4, 217, 264, 264);
    ctx.drawImage(image, x, 221, 256, 256);
  }
  rect(brand.background, 0, 0, 1200, 630);
  rect('#476295', 7, 7, 1193, 623);
  rect('#141414', 7, 7, 1186, 616);
  ctx.drawImage(scene, 0, 38, scene.width, scene.height - 76, 10, 10, 1180, 610);
  ctx.drawImage(title, 330, 21, 540, 147);
  rect('#0006', 244, 190, 712, 330);
  rect('#171717', 244, 180, 712, 328);
  rect('#555', 250, 186, 700, 316);
  rect('#fff', 250, 186, 692, 308);
  rect('#c6c6c6', 258, 194, 684, 300);
  slot(photo, 278);
  ctx.imageSmoothingEnabled = false;
  slot(art, 666);
  for (let i = 0; i < 7; i++) rect('#525252', 629 - i * 6, 344 - (i + 1) * 5, 6, 10 * (i + 1));
  rect('#525252', 556, 329, 44, 30);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(logo, 24, 444, 164, 164);
  rect('#101010', 248, 530, 704, 80);
  rect('#80cd52', 253, 535, 694, 70);
  rect('#184411', 259, 541, 688, 64);
  rect('#367923', 259, 541, 682, 58);
  ctx.font = '53px VT323';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#112809';
  ctx.fillText(coverLines[1], 603, 587);
  ctx.fillStyle = '#fff';
  ctx.fillText(coverLines[1], 600, 584);
}
