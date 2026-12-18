import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, loadImage } from 'canvas';
import { socialPath, previewLabel } from '../social-path.mjs';

test('stable URLs for the homepage, 404, and nested or similarly named pages', () => {
  const base = '/assets/images/social/';
  assert.equal(socialPath('/'), base + 'pages/home.png');
  assert.equal(socialPath('/404.html'), base + 'pages/404-tournament.png');
  assert.equal(socialPath('/help/'), base + 'pages/help.png');
  assert.equal(socialPath('/fpl/gameweek-2/'), base + 'pages/fpl-gameweek-2.png');
  assert.equal(socialPath('/help/contrast-checker/'), base + 'help/contrast-checker.png');
  assert.equal(socialPath('/blog/contrast-checker/'), base + 'blog/contrast-checker.png');
  assert.throws(() => socialPath('/../other/'));
});

test('the preview omits decorative emoji without dropping accents or punctuation', () => {
  assert.equal(previewLabel('☕  Café & Fun  🎉'), 'Café & Fun');
});

test('published product artwork matches the page background and the Markdown logo', async () => {
  const src = new URL('../../src/', import.meta.url);
  const products = JSON.parse(readFileSync(new URL('_data/products.json', src), 'utf8'));
  const ctx = createCanvas(1, 1).getContext('2d');
  async function sample(file, x, y) {
    const image = await loadImage(readFileSync(new URL(file.slice(1), src)));
    ctx.clearRect(0, 0, 1, 1);
    ctx.drawImage(image, -x, -y);
    return '#' + Buffer.from(ctx.getImageData(0, 0, 1, 1).data).toString('hex');
  }
  for (const product of Object.values(products)) {
    const cover = socialPath('/' + product.slug + '/');
    assert.equal(await sample(cover, 0, 0), product.brand.background + 'ff', cover);
  }
  const editor = products['markdown-editor'];
  // Sample the opaque margin above the M, clear of the icon's rounded corners.
  assert.equal(await sample(editor.icon, 256, 40), editor.brand.background + 'ff');
});
