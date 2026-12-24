// Structural release checks for every generated HTML page. Run after npm run build.
import fs from 'node:fs';
import path from 'node:path';
import { load } from 'cheerio';
const root = path.resolve('docs');
const { apps, tools } = JSON.parse(fs.readFileSync('src/_data/apps.json', 'utf8'));
const unlisted = new Set([...apps, ...tools].filter(item => item.unlisted).map(item => item.link));
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.join(dir, e.name)] : []);
const failures = [], warnings = [], pages = walk(root);
const titles = new Map();
const origin = 'https://www.coffeeandfun.com';
const targets = new Map(), fragments = [], incoming = new Set(), indexed = new Set(), covers = new Map();
for (const file of pages) {
  const relative = path.relative(root, file);
  const url = '/' + relative.replace(/index\.html$/, '');
  // Include native fallback destinations, such as the letter links in Netflix's directory.
  const $ = load(fs.readFileSync(file, 'utf8'), { scriptingEnabled: false });
  const ids = $('[id]').toArray().map(e => e.attribs.id);
  targets.set(url, new Set(ids));
  const check = (ok, issue) => { if (!ok) failures.push({ url, issue }); };
  // A page that brings its own chrome says so with <body data-standalone>.
  // It still needs the skip link, title, H1 and everything else below.
  const shared = $('body').is('[data-standalone]') ? 0 : 1;
  check($('.cf-header').length === shared, shared ? 'Expected exactly one shared header' : 'Standalone page should not load the shared header');
  // A product with its own header can still opt into the shared footer.
  const sharedFooter = shared || $('body').is('[data-standalone="header"]');
  check($('.cf-site-footer').length === Number(sharedFooter), sharedFooter ? 'Expected exactly one shared footer' : 'Standalone page should not load the shared footer');
  check(ids.length === targets.get(url).size, 'Duplicate element IDs');
  const skip = $('.cf-skip').attr('href');
  check(skip && targets.get(url).has(skip.slice(1)), 'Skip link must target a real element');
  check($('html').attr('lang') === 'en', 'Missing document language');
  check($('title').text().trim().length > 0, 'Missing page title');
  check($('meta[name="description"]').attr('content')?.length > 0, 'Missing description');
  // Vue renders one of Drop Dungeon’s mutually exclusive screens at a time.
  check($('h1').not('section[v-else-if] h1').length === 1, 'Expected one initial H1');
  if (!/\bnoindex\b/i.test($('meta[name=robots]').attr('content') || '')) indexed.add(url);
  const canonical = $('link[rel="canonical"]').attr('href');
  if (url !== '/404.html') check(canonical === 'https://www.coffeeandfun.com' + url, `Unexpected canonical: ${canonical}`);
  const entities = [];
  $('script[type="application/ld+json"]').each((_, e) => {
    try {
      const block = JSON.parse($(e).text());
      entities.push(...(block['@graph'] || [block]));
    } catch { failures.push({ url, issue: 'Invalid JSON-LD' }); }
  });
  const orgId = origin + '/#organization';
  const founderId = origin + '/#founder';
  const profile = origin + '/authors/robert-james-gabriel/';
  const home = 'https://www.robertjamesgabriel.com/';
  const series = entities.find(node => node['@type'] === 'PodcastSeries');
  if (series) {
    check(series.publisher?.['@id'] === orgId, 'Podcast publisher must link to the studio');
  } else {
    const studio = entities.find(node => node['@id'] === orgId);
    const founder = entities.find(node => node['@id'] === founderId);
    check(studio?.founder?.['@id'] === founderId, 'Disconnected founder');
    check(founder?.url === profile && founder?.sameAs?.includes(home), 'Inconsistent founder profile');
    // Retain the original Wikidata references while the records are under review.
    const studioWiki = 'https://www.wikidata.org/wiki/Q140453358';
    const founderWiki = 'https://www.wikidata.org/wiki/Q140453422';
    check(studio?.sameAs?.includes(studioWiki) && !studio.sameAs.includes(founderWiki), 'Incorrect studio Wikidata reference');
    check(founder?.sameAs?.includes(founderWiki) && !founder.sameAs.includes(studioWiki), 'Incorrect founder Wikidata reference');
    for (const node of [studio, founder]) {
      check(!node?.sameAs?.some(link => /robertgabriel\.ninja/.test(link)), 'Retired personal domain');
    }
    if (canonical === profile) {
      check(entities.some(node => node['@type'] === 'ProfilePage' && node.mainEntity?.['@id'] === founderId),
        'Founder must be the main entity of the author profile');
      check($('main a[rel~="me"][href="' + home + '"]').length, 'Missing personal website link');
    }
    for (const post of entities.filter(node => node['@type'] === 'BlogPosting')) {
      if (post.author?.['@id'] === founderId || post.author?.url === profile) {
        check(post.author['@id'] === founderId && post.author.url === profile, 'Incorrect founder byline');
      }
    }
  }
  const title = $('title').text();
  if (titles.has(title)) warnings.push({ url, issue: 'Duplicate title with ' + titles.get(title) });
  titles.set(title, url);
  for (const element of $('img').toArray()) {
    check($(element).attr('alt') !== undefined, 'Image missing alt: ' + $(element).attr('src'));
  }
  const meta = key => $('meta[property="' + key + '"], meta[name="' + key + '"]').attr('content')?.trim();
  const cover = meta('og:image');
  check(meta('og:url') === origin + url, 'Open Graph URL differs from the page URL');
  check(meta('twitter:card') === 'summary_large_image', 'Expected a wide sharing card');
  check(cover && cover === meta('twitter:image'), 'Missing or inconsistent sharing image');
  check(meta('og:image:alt') && meta('og:image:alt') === meta('twitter:image:alt'), 'Missing or inconsistent sharing image descriptions');
  for (const key of ['og:title', 'twitter:title', 'og:description', 'twitter:description']) {
    check(meta(key), 'Missing ' + key);
  }
  if (cover) {
    check(!covers.has(cover), 'Shared artwork reused from ' + covers.get(cover));
    covers.set(cover, url);
    check(cover.startsWith(origin + '/') && fs.existsSync(path.join(root, new URL(cover).pathname)), 'Missing sharing image: ' + cover);
  }
  // Resolve relative URLs from their own page. Collect targets once to avoid reparsing
  // the entire destination document for every fragment link in a long article.
  $('a').each((_, element) => {
    // Vue supplies user-specific destinations (downloads and search results) at runtime.
    if (element.attribs[':href']?.trim()) return;
    const href = element.attribs.href?.trim();
    check(href && href !== '#', 'Empty link destination');
    if (!href) return;
    try {
      const target = new URL(href, origin + url);
      if (target.hostname !== 'coffeeandfun.com' && target.hostname !== 'www.coffeeandfun.com') return;
      const route = decodeURIComponent(target.pathname);
      const destination = path.join(root, route, route.endsWith('/') ? 'index.html' : '');
      check(fs.existsSync(destination), 'Missing local destination: ' + href);
      if (url === '/apps/' || $(element).closest('.cf-app-menu').length) {
        check(!unlisted.has(route), 'Link to unlisted product: ' + href);
      }
      if (route !== url) incoming.add(route);
      if (target.hash) fragments.push({ url, route, id: decodeURIComponent(target.hash.slice(1)) });
    } catch {
      check(false, 'Invalid link: ' + href);
    }
  });
}
for (const { url, route, id } of fragments) {
  if (targets.has(route) && !targets.get(route).has(id)) failures.push({ url, issue: 'Missing anchor: ' + route + '#' + id });
}
for (const url of indexed) {
  if (url !== '/' && !unlisted.has(url) && !incoming.has(url)) failures.push({ url, issue: 'No incoming link from another page' });
}
// Unlisted products still need a working direct URL, but no catalogue or navigation links.
for (const url of unlisted) {
  if (!targets.has(url)) failures.push({ url, issue: 'Missing unlisted page' });
}
const report = { pages: pages.length, failures, warnings };
fs.mkdirSync('audits', { recursive: true });
fs.writeFileSync('audits/site-quality.json', JSON.stringify(report, null, 2) + '\n');
console.log(`${pages.length} pages checked; ${failures.length} failures; ${warnings.length} warnings.`);
for (const failure of failures) console.log(failure.url, failure.issue);
process.exitCode = failures.length ? 1 : 0;
