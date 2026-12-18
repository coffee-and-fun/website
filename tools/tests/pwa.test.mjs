import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { imageSize } from 'image-size';
import { installLinks } from '../build-pwa.mjs';

const read = path => fs.readFileSync(new URL('../../' + path, import.meta.url));
const manifest = JSON.parse(read('src/assets/images/social/site.webmanifest'));

test('Coffee & Fun keeps its installed identity and ships correctly sized install artwork', () => {
	assert.equal(manifest.id, '/');
	assert.equal(manifest.start_url, '/');
	assert.equal(manifest.scope, '/');
	assert.deepEqual(manifest.icons.filter(i => !i.purpose).map(i => i.sizes).sort(), ['192x192', '512x512']);
	assert.ok(manifest.icons.some(i => i.purpose === 'maskable' && i.sizes === '512x512'));
	assert.deepEqual(new Set(manifest.screenshots.map(s => s.form_factor)), new Set(['wide', 'narrow']));
	for (const asset of [...manifest.icons, ...manifest.screenshots]) {
		const { width, height, type } = imageSize(read('src' + asset.src));
		assert.equal(asset.sizes, width + 'x' + height, asset.src);
		assert.equal(asset.type, 'image/' + type, asset.src);
		if (asset.form_factor) assert.ok(asset.label, asset.src);
	}
});

test('shared links work once per page and preserve other apps’ identities', () => {
	const path = 'docs/flip/index.html';
	const empty = '<head></head>';
	const linked = installLinks(empty, path);
	assert.match(linked, /site\.webmanifest/);
	assert.match(linked, /brand\/apple-touch-icon.png/);
	assert.equal(installLinks(linked, path), linked);
	assert.equal(installLinks(empty, 'docs/404.html'), empty);
	for (const name of ['cards', 'site-tic']) {
		const head = '<head><link rel="manifest" href="/assets/images/social/' + name + '.webmanifest"></head>';
		assert.equal(installLinks(head, path), head);
	}
});

function worker() {
	const handlers = {};
	const storage = new Map();
	const origin = 'https://www.coffeeandfun.com';
	const context = {
		self: {
			location: { origin },
			addEventListener(name, handler) { handlers[name] = handler; },
			clients: { async claim() {} }
		},
		caches: {
			async keys() { return [...storage.keys()]; },
			async delete(key) { storage.delete(key); },
			async match(path, { cacheName }) { return storage.get(cacheName)?.get(path)?.clone(); },
			async open(name) {
				if (!storage.has(name)) storage.set(name, new Map());
				const values = storage.get(name);
				return {
					async put(path, response) { values.set(path, response); },
					async keys() { return [...values.keys()]; },
					async delete(key) { values.delete(key); }
				};
			}
		},
		URL, Response, console
	};
	vm.runInNewContext(read('src/assets/js/service-worker.js').toString(), context);
	async function visit(path, response, options = {}) {
		const request = { url: new URL(path, origin).href, method: 'GET', mode: 'navigate', headers: new Headers(), ...options };
		const writes = [];
		let result;
		context.fetch = async () => {
			if (!response) throw new Error('offline');
			return response;
		};
		handlers.fetch({ request, respondWith(p) { result = p; }, waitUntil(p) { writes.push(p); } });
		const value = await result;
		await Promise.all(writes);
		return value;
	}
	return { visit, storage, handlers };
}

const html = (text, policy = 'public') => new Response(text, {
	headers: { 'content-type': 'text/html', 'cache-control': policy }
});

test('offline navigation recovers a good page without storing errors, query strings or private content', async () => {
	const { visit, storage } = worker();
	await visit('/help/', html('good'));
	assert.equal((await visit('/help/', new Response('missing', { status: 404 }))).status, 404);
	assert.equal(await (await visit('/help/', new Response('down', { status: 502 }))).text(), 'good');
	await visit('/help/?invite=sensitive', html('other'));
	assert.equal(await (await visit('/help/')).text(), 'good');
	for (const policy of ['no-store', 'private, max-age=0']) {
		await visit('/secret/', html('secret', policy));
		assert.equal((await visit('/secret/')).status, 503);
	}
	assert.deepEqual([...storage.get('coffee-fun-pages-v1').keys()], ['/help/']);
});

test('worker bypasses media, API calls, authenticated requests and foreign assets', async () => {
	const { visit } = worker();
	for (const [path, options] of [
		['/assets/poster.png', { headers: new Headers({ Range: 'bytes=1-10' }) }],
		['/assets/music.mp3', { destination: 'audio' }],
		['/api/feed/'], ['https://example.com/assets/image.png'], ['/assets/logo.png?token=secret'],
		['/help/', { method: 'POST' }], ['/help/', { headers: new Headers({ Authorization: 'test' }) }]
	]) assert.equal(await visit(path, html('bypass'), options), undefined);
});

test('runtime storage stays bounded and activation leaves unrelated caches alone', async () => {
	const { visit, handlers, storage } = worker();
	for (let i = 0; i < 26; i++) await visit('/post-' + i + '/', html(String(i)));
	storage.set('another-app', new Map());
	storage.set('coffee-fun-cache-v3', new Map());
	await new Promise((resolve, reject) => handlers.activate({ waitUntil(p) { p.then(resolve, reject); } }));
	assert.ok(storage.has('another-app'));
	assert.ok(!storage.has('coffee-fun-cache-v3'));
	assert.equal(storage.get('coffee-fun-pages-v1').size, 24);
	assert.equal((await visit('/post-0/')).status, 503);
	assert.equal(await (await visit('/post-25/')).text(), '25');
});
