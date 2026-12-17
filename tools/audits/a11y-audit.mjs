/**
 * Accessibility audit against WCAG 2.2 AA, out of docs/ with real headless Chrome.
 *
 *   npm run audit:a11y                     # the homepage
 *   node tools/audits/a11y-audit.mjs home apps support
 *
 * Each page runs at desktop (1280px) and phone (390px) widths, in light mode,
 * and in dark mode too when the page has the theme toggle. Per run:
 *
 *   axe-core        WCAG 2.0/2.1/2.2 A and AA rules plus best practices
 *                   (contrast, names, roles, landmarks, headings, alt text...)
 *   text contrast   every visible text element measured against the paint
 *                   behind it, including the ones axe leaves for review
 *                   (text shadows, decorative doodles overlapping) (1.4.3)
 *   keyboard        Tabs through the whole page. Every stop needs a visible
 *                   focus indicator with 3:1 contrast against what is around
 *                   it, and must not be covered by anything (2.4.7, 2.4.11)
 *   target size     interactive targets at least 24x24px, inline text links
 *                   excepted (2.5.8)
 *   reduced motion  with prefers-reduced-motion, nothing animates or moves
 *                   on hover or focus (2.3.3)
 *   reflow          no sideways scrolling at 320px wide (1.4.10)
 *   text spacing    the 1.4.12 spacing overrides clip no text
 *
 * axe-core comes with Lighthouse, which the SEO audit already depends on.
 * Writes a JSON report to audits/ (gitignored) and exits 1 on any failure.
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { launch } from 'chrome-launcher';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const VIEWPORTS = {
	desktop: { width: 1280, height: 900, deviceScaleFactor: 1 },
	phone: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
};
const MIME = {
	'.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
	'.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
	'.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml'
};

const slugs = process.argv.slice(2).length ? process.argv.slice(2) : ['home'];
const urlFor = (slug) => {
	if (slug === 'home') return '/';
	const name = slug.replace(/^\/|\/$/g, '');
	return '/' + name + (name.endsWith('.html') ? '' : '/');
};

const server = http.createServer((req, res) => {
	const p = decodeURIComponent(req.url.split('?')[0]);
	let file = path.join('docs', p);
	if (p.endsWith('/')) file = path.join(file, 'index.html');
	if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
		res.writeHead(404);
		return res.end('not found');
	}
	res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
	fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const origin = `http://localhost:${server.address().port}`;

const chrome = await launch({ chromeFlags: ['--headless=new', '--disable-gpu', '--hide-scrollbars'] });
const browser = await puppeteer.connect({ browserURL: `http://localhost:${chrome.port}`, defaultViewport: null });

// Shared in-page helpers: color parsing, WCAG contrast, effective background.
const HELPERS = `
window.__a11y = {
	parse(c) { const m = String(c).match(/rgba?\\(([^)]+)\\)/); if (!m) return this.paint(c);
		const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; },
	// Colors in other notations (oklch, color()) are painted on a 1px canvas and read back as sRGB.
	paint(c) { if (!c || c === 'none') return null; const x = (this.ctx ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }));
		x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; },
	blend(t, b) { const a = t[3]; return [t[0]*a + b[0]*(1-a), t[1]*a + b[1]*(1-a), t[2]*a + b[2]*(1-a), 1]; },
	lum([r, g, b]) { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
		return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b); },
	ratio(a, b) { const x = this.lum(a), y = this.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); },
	bgBehind(el) { const stack = []; for (let n = el; n; n = n.parentElement) {
			const c = this.parse(getComputedStyle(n).backgroundColor); if (c && c[3] > 0) { stack.push(c); if (c[3] >= 1) break; } }
		let bg = this.parse(getComputedStyle(document.documentElement).backgroundColor) || [255,255,255,1];
		if (bg[3] < 1) bg = this.blend(bg, [255,255,255,1]);
		for (let i = stack.length - 1; i >= 0; i--) bg = this.blend(stack[i], bg); return bg; },
	hidden(el) { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
		return r.width <= 1 || r.height <= 1 || /inset\(50%\)/.test(cs.clipPath) || cs.clip === 'rect(0px, 0px, 0px, 0px)' || !!el.closest('.sr-only, .cf-sr-only, .visually-hidden'); },
	overImage(el) { for (let n = el; n; n = n.parentElement) { const cs = getComputedStyle(n);
			if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
			const c = this.parse(cs.backgroundColor); if (c && c[3] >= 1) return false; } return false; },
	describe(el) { const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('title') || '').replace(/\\s+/g, ' ').trim();
		return el.tagName.toLowerCase() + (name ? ' "' + name.slice(0, 40) + '"' : ''); }
};`;

async function openPage(slug, viewport, scheme, reduced = false) {
	const page = await browser.newPage();
	await page.setViewport(VIEWPORTS[viewport]);
	await page.emulateMediaFeatures([
		{ name: 'prefers-color-scheme', value: scheme },
		{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }
	]);
	await page.goto(origin + urlFor(slug), { waitUntil: 'networkidle0' });
	await page.evaluate(() => document.fonts.ready);
	await page.addScriptTag({ content: HELPERS });
	return page;
}

async function axeRun(page) {
	await page.addScriptTag({ content: AXE });
	const r = await page.evaluate(
		(tags) => axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations', 'incomplete'] }),
		TAGS
	);
	const shape = (v) => ({
		id: v.id,
		impact: v.impact,
		help: v.help,
		nodes: v.nodes.slice(0, 8).map((n) => ({ target: n.target.join(' '), why: [...n.any, ...n.all, ...n.none].map((c) => c.message).join(' ') }))
	});
	return { violations: r.violations.map(shape), review: r.incomplete.map(shape) };
}

async function keyboard(page) {
	await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
	const stops = [];
	const problems = [];
	let first = null;
	for (let i = 0; i < 250; i++) {
		await page.keyboard.press('Tab');
		// The site scrolls smoothly; measure once the focused element has arrived.
		await page.evaluate(
			() => new Promise((done) => {
				let last = -1, still = 0, tries = 0;
				const tick = () => {
					still = scrollY === last ? still + 1 : 0;
					last = scrollY;
					if (still >= 3 || ++tries > 40) return done();
					setTimeout(tick, 50);
				};
				tick();
			})
		);
		const measure = () => page.evaluate(() => {
			const el = document.activeElement;
			if (!el || el === document.body) return null;
			const A = window.__a11y;
			const r = el.getBoundingClientRect();
			const ring = (n) => { const s = getComputedStyle(n); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; };
			// A field may draw its ring on a wrapper with :focus-within instead.
			let host = el;
			if (!ring(el)) for (let n = el.parentElement, i = 0; n && i < 3; n = n.parentElement, i++) if (n.matches(':focus-within') && ring(n)) { host = n; break; }
			const cs = getComputedStyle(host);
			const outline = ring(host);
			const shadow = cs.boxShadow && cs.boxShadow !== 'none';
			let contrast = null;
			if (outline) {
				let c = A.parse(cs.outlineColor);
				const around = A.bgBehind(host.parentElement || host);
				if (c[3] < 1) c = A.blend(c, around);
				contrast = +A.ratio(c, around).toFixed(2);
			}
			const cx = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1);
			const cy = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
			const hit = document.elementFromPoint(cx, cy);
			const covered = r.width > 0 && hit && !(el === hit || el.contains(hit) || hit.contains(el));
			const key = el.outerHTML.slice(0, 120) + Math.round(r.top + scrollY);
			return { key, label: A.describe(el), outline, shadow, contrast, covered: covered ? A.describe(hit) : null };
		});
		let info = await measure();
		// Images and late layout can still be settling; only report a cover that stays.
		if (info?.covered) {
			await new Promise((r) => setTimeout(r, 500));
			info = await measure();
		}
		if (!info) break;
		if (first === info.key) break;
		first ??= info.key;
		stops.push(info.label);
		if (!info.outline && !info.shadow) problems.push(`no visible focus indicator: ${info.label}`);
		if (info.outline && info.contrast < 3) problems.push(`focus ring contrast ${info.contrast}:1 (needs 3:1): ${info.label}`);
		if (info.covered) problems.push(`focused ${info.label} is covered by ${info.covered}`);
	}
	return { stops, problems };
}

async function textContrast(page) {
	return page.evaluate(() => {
		const A = window.__a11y;
		const out = [];
		const review = [];
		const seen = new Set();
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		let checked = 0, lowest = Infinity;
		while (walker.nextNode()) {
			const el = walker.currentNode.parentElement;
			if (!walker.currentNode.textContent.trim() || seen.has(el)) continue;
			seen.add(el);
			// Decorative glyphs (chevrons, arrows) carry no text to read.
			if (!/[\p{L}\p{N}]/u.test(walker.currentNode.textContent)) continue;
			const cs = getComputedStyle(el);
			const r = el.getBoundingClientRect();
			if (!r.width || cs.visibility === 'hidden' || A.hidden(el) || el.closest('.cf-skip, details:not([open]) > div, [hidden]')) continue;
			// Text over a gradient or picture cannot be measured from colors alone.
			if (A.overImage(el)) { review.push(A.describe(el)); continue; }
			const bg = A.bgBehind(el);
			let fg = A.parse(cs.color);
			if (fg[3] < 1) fg = A.blend(fg, bg);
			const ratio = A.ratio(fg, bg);
			const size = parseFloat(cs.fontSize);
			const need = size >= 24 || (parseInt(cs.fontWeight) >= 700 && size >= 18.66) ? 3 : 4.5;
			checked++;
			lowest = Math.min(lowest, ratio);
			if (ratio < need) out.push(`${A.describe(el)} is ${ratio.toFixed(2)}:1 (needs ${need}:1)`);
		}
		return { failures: out, review, checked, lowest: +lowest.toFixed(2) };
	});
}

async function targetSize(page) {
	return page.evaluate(() => {
		const A = window.__a11y;
		const out = [];
		document.querySelectorAll('a[href], button, summary, input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])').forEach((el) => {
			const r = el.getBoundingClientRect();
			const cs = getComputedStyle(el);
			if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[hidden], .cf-skip')) return;
			// 2.5.8 exempts links inside a sentence or block of text.
			const parent = el.parentElement;
			const inline = el.tagName === 'A' && cs.display === 'inline' && parent && parent.textContent.trim().length > el.textContent.trim().length + 10;
			if (inline) return;
			if (r.width < 24 || r.height < 24) out.push(`${A.describe(el)} is ${Math.round(r.width)}x${Math.round(r.height)}px`);
		});
		return out;
	});
}

async function reducedMotion(slug, viewport, scheme) {
	const page = await openPage(slug, viewport, scheme, true);
	const moving = ['transform', 'all', 'clip-path', 'translate', 'rotate', 'scale', 'top', 'left', 'right', 'bottom', 'margin'];
	const out = await page.evaluate((moving) => {
		const A = window.__a11y;
		const found = [];
		const check = (el, pseudo) => {
			const cs = getComputedStyle(el, pseudo);
			const props = cs.transitionProperty.split(',').map((s) => s.trim());
			const durs = cs.transitionDuration.split(',').map((s) => parseFloat(s));
			props.forEach((p, i) => {
				if (moving.includes(p) && (durs[i % durs.length] || 0) > 0) found.push(`${A.describe(el)}${pseudo || ''} transitions ${p}`);
			});
			if (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0) found.push(`${A.describe(el)}${pseudo || ''} animates ${cs.animationName}`);
		};
		document.querySelectorAll('body *').forEach((el) => { check(el); check(el, '::before'); check(el, '::after'); });
		return [...new Set(found)];
	}, moving);
	await page.close();
	return out;
}

async function reflow(slug, scheme) {
	const page = await openPage(slug, 'phone', scheme);
	await page.setViewport({ ...VIEWPORTS.phone, width: 320 });
	await new Promise((r) => setTimeout(r, 200));
	const over = await page.evaluate(() => {
		const w = document.documentElement.clientWidth;
		const sw = document.documentElement.scrollWidth;
		if (sw <= w + 1) return null;
		const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > w + 1 && getComputedStyle(el).position !== 'fixed').slice(0, 3).map((el) => window.__a11y.describe(el));
		return `page is ${sw}px wide at 320px (${wide.join(', ')})`;
	});
	await page.close();
	return over ? [over] : [];
}

async function textSpacing(page) {
	await page.addStyleTag({ content: '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' });
	await new Promise((r) => setTimeout(r, 200));
	return page.evaluate(() => {
		const out = [];
		document.querySelectorAll('body *').forEach((el) => {
			const cs = getComputedStyle(el);
			if (!/(hidden|clip)/.test(cs.overflowX + cs.overflowY) || !el.textContent.trim()) return;
			if (el.closest('[aria-hidden="true"], .cf-skip, details:not([open]) > div') || window.__a11y.hidden(el)) return;
			const r = el.getBoundingClientRect();
			if (!r.width || !r.height) return;
			if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) out.push(`text clipped in ${window.__a11y.describe(el)}`);
		});
		return out;
	});
}

const report = [];
let failures = 0;
try {
	for (const slug of slugs) {
		const probe = await openPage(slug, 'desktop', 'light');
		const themeable = await probe.evaluate(() => !!document.querySelector('[data-theme-toggle]'));
		await probe.close();
		const schemes = themeable ? ['light', 'dark'] : ['light'];
		for (const scheme of schemes) {
			for (const viewport of Object.keys(VIEWPORTS)) {
				const page = await openPage(slug, viewport, scheme);
				const ax = await axeRun(page);
				const tc = await textContrast(page);
				const kb = await keyboard(page);
				const targets = await targetSize(page);
				const spacing = await textSpacing(page);
				await page.close();
				const motion = await reducedMotion(slug, viewport, scheme);
				const wide = viewport === 'phone' ? await reflow(slug, scheme) : [];
				const fails = [
					...ax.violations.map((v) => `axe ${v.id} (${v.impact}): ${v.help} -> ${v.nodes.map((n) => n.target).join(' | ')}`),
					...tc.failures.map((t) => `text contrast: ${t}`),
					...kb.problems,
					...targets.map((t) => `target size: ${t}`),
					...motion.map((m) => `reduced motion: ${m}`),
					...wide.map((w) => `reflow: ${w}`),
					...spacing.map((s) => `text spacing: ${s}`)
				];
				failures += fails.length;
				report.push({ page: urlFor(slug), viewport, scheme, tabStops: kb.stops.length, textChecked: tc.checked, lowestContrast: tc.lowest, textOverImages: tc.review, axeReview: ax.review, failures: fails, tabOrder: kb.stops });
				const mark = fails.length ? `FAIL ${fails.length}` : 'pass';
				console.log(`${urlFor(slug).padEnd(14)} ${viewport.padEnd(8)} ${scheme.padEnd(6)} ${mark.padEnd(8)} ${tc.checked} texts, lowest ${tc.lowest}:1; ${kb.stops.length} tab stops; axe needs-review: ${ax.review.map((r) => r.id).join(', ') || 'none'}`);
				fails.forEach((f) => console.log(`    - ${f}`));
				if (tc.review.length) console.log(`    ? check by eye, text over an image or gradient: ${tc.review.slice(0, 4).join(', ')}${tc.review.length > 4 ? ' ...' : ''}`);
			}
		}
	}
} finally {
	await browser.disconnect();
	await chrome.kill();
	server.close();
}
fs.mkdirSync('audits', { recursive: true });
const out = path.join('audits', `a11y-${new Date().toISOString().slice(0, 10)}.json`);
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(`\n${failures ? `${failures} failure(s)` : 'No failures'} across ${report.length} runs. Report: ${out}`);
process.exit(failures ? 1 : 0);
