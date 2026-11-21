// Rebuild this post's minimal card with Coffee & Fun colours and brand assets.
// Artwork: official GTA VI logo, downloaded from Rockstar's GTA VI site.
// Source: https://www.rockstargames.com/VI/_next/static/media/vi.0hxa9~pf214xe.png
// No generated illustration is used in the final card.
import { createCanvas, loadImage, registerFont } from 'canvas';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
registerFont(path.join(root, 'tools/fonts/ArchivoBlack.ttf'), {
  family: 'CoffeeHeadline', weight: '900'
});

const canvas = createCanvas(1200, 630);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#fef5ec';
ctx.fillRect(0, 0, 1200, 630);
ctx.textAlign = 'left';
ctx.textBaseline = 'alphabetic';
ctx.fillStyle = '#6b625b';
ctx.font = '500 22px Arial';
ctx.fillText('GTA VI ACCESSIBILITY SETTINGS', 85, 169);
ctx.fillStyle = '#292524';
ctx.font = '900 76px CoffeeHeadline';
ctx.fillText('More ways', 80, 272);
ctx.fillText('to play.', 80, 358);

const coffee = await loadImage(path.join(root, 'src/assets/images/brand/coffee-and-fun-logo-dark.png'));
ctx.drawImage(coffee, 80, 447, coffee.width / coffee.height * 105, 105);
const gta = await loadImage(path.join(root, 'src/assets/images/blog/gta-6-accessibility/gta-vi-official-logo.png'));
const gtaWidth = 360;
ctx.drawImage(gta, 755, 188, gtaWidth, gta.height / gta.width * gtaWidth);

const output = path.join(root, 'src/assets/images/blog/gta-6-accessibility-settings.png');
fs.writeFileSync(output, canvas.toBuffer('image/png'));
execFileSync('cwebp', ['-quiet', '-q', '90', output, '-o', output.replace(/\.png$/, '.webp')]);
console.log(`Wrote ${output} (1200 × 630) and WebP companion.`);
