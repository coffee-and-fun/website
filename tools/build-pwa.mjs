import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { load } from 'cheerio';

const manifest = '/assets/images/social/site.webmanifest';
const touch = '/assets/images/brand/apple-touch-icon.png';

// Some layouts already have their own install identity, including Tactical Tiles.
export function installLinks(content, outputPath) {
	if (!outputPath?.endsWith('.html') || outputPath.endsWith('/404.html')) return content;
	return content.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, head => {
		if (!/<link\b[^>]*\brel=["']manifest["']/i.test(head)) {
			head = head.replace('</head>', `<link rel="manifest" href="${manifest}"></head>`);
		}
		if (!head.includes(manifest)) return head;
		if (!/<link\b[^>]*\brel=["']apple-touch-icon["']/i.test(head)) {
			head = head.replace('</head>', `<link rel="apple-touch-icon" href="${touch}"></head>`);
		}
		return head.replace(/<link\b[^>]*href="\/assets\/images\/social\/192\.png"[^>]*>/gi, link =>
			link.replace('/assets/images/social/192.png', link.includes('apple-touch-icon') ? touch : '/assets/images/brand/icon-192.png'));
	});
}

// Pin the actual homepage bundles, including their build hashes. A changed
// shell produces a new worker, even when the fetch policy hasn't changed.
export function buildPwa(output = 'docs') {
	const $ = load(readFileSync(`${output}/index.html`));
	const shell = new Set([
		'/', manifest, touch,
		'/assets/images/brand/favicon.png',
		'/assets/fonts/Caveat-SemiBold.woff2',
		'/assets/fonts/Caveat-Bold.woff2'
	]);
	$('link[rel=stylesheet], link[rel=preload], link[rel=icon], script[src], img[src]').each((_, el) => {
		const src = $(el).attr('href') || $(el).attr('src');
		if (src?.startsWith('/assets/')) shell.add(src);
	});

	const offline = readFileSync('src/_includes/offline.html', 'utf8');
	const worker = readFileSync('src/assets/js/service-worker.js', 'utf8')
		.replace("'__OFFLINE__'", () => JSON.stringify(offline));
	const hash = createHash('sha256').update(worker);
	for (const url of shell) {
		const file = url === '/' ? '/index.html' : url.split('?')[0];
		hash.update(url).update(readFileSync(output + file));
	}
	const version = hash.digest('hex').slice(0, 16);
	const files = JSON.stringify([...shell], null, 2);
	// Keep the old install endpoint available for workers already in the wild.
	writeFileSync(`${output}/cache-assets.json`, files);
	writeFileSync(`${output}/service-worker.js`, worker
		.replace('__VERSION__', version)
		.replace('/* shell */ []', files));
}
