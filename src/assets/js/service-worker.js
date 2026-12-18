// tools/build-pwa.mjs inserts the version and the rendered homepage's assets.
const SHELL = 'coffee-fun-cache-__VERSION__';
const FILES = /* shell */ [];
const PAGES = 'coffee-fun-pages-v1';
const ASSETS = 'coffee-fun-assets-v1';

self.addEventListener('install', event => {
	// Leave the active worker intact if even one critical file fails to load.
	event.waitUntil(caches.open(SHELL).then(cache =>
		cache.addAll(FILES.map(url => new Request(url, { cache: 'no-cache' })))
	));
});

self.addEventListener('activate', event => {
	event.waitUntil((async () => {
		const old = (await caches.keys()).filter(key => key.startsWith('coffee-fun-cache-') && key !== SHELL);
		await Promise.all(old.map(key => caches.delete(key)));
		await self.clients.claim();
	})());
});

function isAsset(url) {
	return url.origin === self.location.origin && url.pathname.startsWith('/assets/') &&
		/\.(css|js|woff2|webp|png|jpe?g|svg|avif|webmanifest|json)$/i.test(url.pathname) &&
		(!url.search || /^\?v=[a-f0-9]+$/i.test(url.search));
}

function isPage(url) {
	return url.origin === self.location.origin && url.pathname.endsWith('/') &&
		!/^\/(api|cdn-cgi|assets)\//.test(url.pathname);
}

function cacheName(url) {
	if (FILES.includes(url.pathname + url.search)) return SHELL;
	return isPage(url) ? PAGES : ASSETS;
}

function saved(url) {
	// A cache read failure must not block the network request.
	return caches.match(url.pathname + url.search, { cacheName: cacheName(url) }).catch(() => undefined);
}

async function save(url, response) {
	if (response.status !== 200 || response.redirected ||
		/\b(no-store|private)\b/i.test(response.headers.get('cache-control')) ||
		Number(response.headers.get('content-length')) > 2 * 1024 * 1024) return;

	const page = isPage(url);
	const html = /^text\/html/i.test(response.headers.get('content-type'));
	if (page !== html || (page && url.search)) return;
	const name = cacheName(url);
	const cache = await caches.open(name);
	await cache.put(url.pathname + url.search, response);
	if (name !== SHELL) {
		const keys = await cache.keys();
		const limit = page ? 24 : 120;
		await Promise.all(keys.slice(0, -limit).map(key => cache.delete(key)));
	}
}

// The initial page load predates registration. Reuse its browser-cache entries
// where possible and never persist invite links or other query strings.
self.addEventListener('message', event => {
	if (event.data?.type !== 'first-visit' || !Array.isArray(event.data.assets) || !event.source?.url) return;
	const page = new URL(event.source.url);
	if (!isPage(page) || page.search) return;
	const assets = [...new Set(event.data.assets)]
		.filter(src => typeof src === 'string' && src.startsWith(self.location.origin + '/assets/'))
		.map(src => new URL(src)).filter(isAsset);
	event.waitUntil(Promise.allSettled([page, ...assets.slice(0, 60)].map(async url => {
		if (!await saved(url)) await save(url, await fetch(url, { cache: 'force-cache' }));
	})));
});

self.addEventListener('fetch', event => {
	const { request } = event;
	if (request.method !== 'GET' || request.headers.has('range') || request.headers.has('authorization') ||
		['audio', 'video'].includes(request.destination)) return;
	const url = new URL(request.url);
	const page = request.mode === 'navigate' && isPage(url);
	if (!page && !isAsset(url)) return;

	event.respondWith((async () => {
		// Each deployment pins the matching assets for its own homepage.
		// Check the network for fresh HTML and install metadata.
		if (!page && !url.pathname.endsWith('.webmanifest') && (url.search || cacheName(url) === SHELL)) {
			const cached = await saved(url);
			if (cached) return cached;
		}
		try {
			const response = await fetch(request);
			if (response.status >= 500) return (await saved(url)) || response;
			if (response.ok && !(page && url.search)) {
				event.waitUntil(save(url, response.clone()).catch(error => console.warn('Offline save failed', error)));
			}
			return response;
		} catch {
			if (page) url.search = '';
			return (await saved(url)) || (page ? offlinePage() : Response.error());
		}
	})());
});

function offlinePage() {
	return new Response('__OFFLINE__', {
		status: 503,
		headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
	});
}
