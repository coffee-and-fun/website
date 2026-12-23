const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const product = require('../../src/_data/products.json')['markdown-editor'];
const { apps } = require('../../src/_data/apps.json');
const { guides } = require('../../src/_data/help.json');

const src = path.join(__dirname, '../../src');
const asset = url => fs.readFileSync(path.join(src, url));

test('the Markdown Editor tour pairs each benefit with a real screenshot and alt text', () => {
  assert.equal(product.features.length, product.screenshots.length);
  const captures = [
    ['apps/' + product.image, product.imageAlt, product.imageCaption],
    ...product.screenshots.map(([file, alt, caption]) => ['products/' + file, alt, caption])
  ];
  assert.equal(new Set(captures.map(([file]) => file)).size, 4);
  for (const [file, alt, caption] of captures) {
    assert.ok(alt.trim() && caption.trim() && alt !== caption, file);
    assert.equal(asset('/assets/images/' + file).toString('ascii', 8, 12), 'WEBP', file);
  }
  const png = asset(product.social);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
});

test('the editor has compact and wide cabin scenes in both appearances', () => {
  for (const theme of ['night', 'dawn']) {
    for (const [suffix, width] of [['', 600], ['-compact', 286]]) {
      const png = asset('/assets/images/products/markdown-editor-' + theme + suffix + '.png');
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, 276]);
    }
  }
  const paper = asset('/assets/images/products/markdown-editor-paper.webp');
  assert.equal(paper.toString('ascii', 8, 12), 'WEBP');
});

test('the editor listing, help links and store destinations stay connected', () => {
  const listing = apps.filter(app => app.link === '/markdown-editor/');
  assert.equal(listing.length, 1);
  assert.equal(listing[0].image, '/assets/images/apps/' + product.image.replace('@2x', ''));
  assert.deepEqual(product.downloads.map(([, url]) => new URL(url).hostname).sort(), [
    'addons.mozilla.org', 'apps.apple.com', 'chromewebstore.google.com', 'microsoftedge.microsoft.com'
  ]);
  for (const [, url] of product.guides) {
    assert.ok(guides.some(guide => guide.link === url && guide.app === product.name), url);
    assert.ok(fs.existsSync(path.join(src, 'pages', url.slice(0, -1) + '.md')), url);
  }
});
