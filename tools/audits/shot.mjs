/**
 * Screenshot pages out of docs/ with real headless Chrome.
 *
 * The editor preview pane suspends timers and rAF while hidden, so its
 * screenshots go stale and scrolling is ignored. This drives actual Chrome
 * instead, which is why it lives in the repo rather than the scratchpad:
 * puppeteer-core and chrome-launcher resolve from node_modules here. Both
 * arrive with Lighthouse, which the SEO gate already depends on.
 *
 *   node tools/audits/shot.mjs <out-dir> <slug> [slug...]
 *   node tools/audits/shot.mjs <out-dir> --full <slug>      # full-page capture
 *   node tools/audits/shot.mjs <out-dir> --mobile --dark home
 *
 * --mobile uses a 390x844 phone viewport, --dark emulates
 * prefers-color-scheme: dark. "home" is the homepage.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { launch } from 'chrome-launcher';
import puppeteer from 'puppeteer-core';

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon',
  '.txt': 'text/plain', '.xml': 'application/xml',
};

const argv = process.argv.slice(2);
const flags = new Set(argv.filter(a => a.startsWith('--')));
const full = flags.has('--full');
const mobile = flags.has('--mobile');
const dark = flags.has('--dark');
const viewport = mobile
  ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
  : { width: 1280, height: 900, deviceScaleFactor: 2 };
const [outDir, ...slugs] = argv.filter(a => !a.startsWith('--'));
if (!outDir || !slugs.length) {
  console.error('usage: node tools/audits/shot.mjs <out-dir> [--full] <slug> [slug...]');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join('docs', p);
  if (p.endsWith('/')) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end('not found');
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, r));
const port = server.address().port;

const chrome = await launch({
  chromeFlags: ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const browser = await puppeteer.connect({
  browserURL: `http://localhost:${chrome.port}`,
  defaultViewport: { width: 1280, height: 900, deviceScaleFactor: 2 },
});

try {
  for (const slug of slugs) {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }]);
    const url = slug === 'home' ? '/' : '/' + slug + (slug.endsWith('.html') ? '' : '/');
    await page.goto(`http://localhost:${port}${url}`, { waitUntil: 'networkidle0' });
    // fonts settle, and the sketch draw-in IntersectionObserver gets a chance to fire
    await page.evaluate(() => document.fonts.ready);
    // A full-page shot never scrolls, so lazy images below the fold would stay blank.
    if (full) {
      await page.evaluate(async () => {
        const images = [...document.querySelectorAll('img')];
        await Promise.all(images.filter((img) => img.loading === 'lazy').map((img) => {
          img.loading = 'eager';
          return img.complete ? null : new Promise((done) => { img.onload = img.onerror = done; });
        }));
        // Images off screen can still be undecoded, and the shot would catch them blank.
        await Promise.all(images.map((img) => img.decode().catch(() => {})));
      });
    }
    await new Promise(r => setTimeout(r, 900));
    const suffix = (mobile ? '-mobile' : '') + (dark ? '-dark' : '');
    const out = path.join(outDir, `${slug.replace(/\//g, '_')}${suffix}.png`);
    await page.screenshot({ path: out, fullPage: full });
    console.log('  ' + out);
    await page.close();
  }
} finally {
  await browser.disconnect();
  await chrome.kill();
  server.close();
}
