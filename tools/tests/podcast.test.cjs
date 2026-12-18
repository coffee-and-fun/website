const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { load } = require('cheerio');
const { buildPodcast, renderFeed } = require('../../src/podcast/build.cjs');
const source = require('../../src/podcast/data.json');
const root = path.resolve(__dirname, '../..');
const clone = () => structuredClone(source);
const episode = (overrides = {}) => ({
	slug: 'test-episode',
	title: 'Test episode',
	status: 'published',
	date: '2026-11-01',
	summary: '',
	description: '',
	artwork: '',
	youtubeId: '',
	audioUrl: '',
	duration: '',
	transcriptUrl: '',
	number: null,
	segments: [],
	notes: [],
	coffee: {},
	chapters: [],
	links: [],
	...overrides
});

async function render(source) {
	const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'coffee-podcast-test-'));
	await fs.mkdir(path.join(folder, 'src/pages/podcast'), { recursive: true });
	await fs.cp(path.join(root, 'src/_includes'), path.join(folder, 'src/_includes'), {
		recursive: true
	});
	await fs.cp(path.join(root, 'src/pages/podcast'), path.join(folder, 'src/pages/podcast'), {
		recursive: true
	});
	await fs.copyFile(
		path.join(root, 'src/pages/podcast.liquid'),
		path.join(folder, 'src/pages/podcast.liquid')
	);
	await fs.mkdir(path.join(folder, 'src/podcast'), { recursive: true });
	await fs.copyFile(
		path.join(root, 'src/podcast/build.cjs'),
		path.join(folder, 'src/podcast/build.cjs')
	);
	const { default: Eleventy } = await import('@11ty/eleventy');
	const { socialPath, previewLabel } = await import('../social-path.mjs');
	const model = buildPodcast(source);
	const eleventy = new Eleventy(path.join(folder, 'src/pages'), path.join(folder, 'docs'), {
		configPath: false,
		quietMode: true,
		config: (config) => {
			config.addGlobalData('podcast', model);
			config.addGlobalData('apps', { tools: [] });
			config.addFilter('date', () => '2026');
			config.addFilter('json', JSON.stringify);
			config.addLiquidFilter('socialImage', socialPath);
			config.addLiquidFilter('previewLabel', previewLabel);
			config.addLiquidFilter('imageWidth', () => 1200);
			config.addLiquidFilter('imageHeight', () => 630);
			config.addShortcode(
				'pageCss',
				(name) => `<link rel="stylesheet" href="/assets/css/pages/${name}.css">`
			);
			config.addShortcode(
				'pageJs',
				(name) => `<script src="/assets/js/pages/${name}.js" defer></script>`
			);
			config.setLiquidOptions({ dynamicPartials: false });
			config.setIncludesDirectory('../_includes');
		}
	});
	await eleventy.write();
	const html = await fs.readFile(path.join(folder, 'docs/podcast/index.html'), 'utf8');
	return { folder, model, html, $: load(html) };
}

// Synthetic data is isolated in temporary builds and never changes the real JSON.
test('planned entries stay previews with no invented release, player or feed button', async () => {
	const planned = clone();
	delete planned.show.theme;
	planned.episodes = ['one', 'two', 'three'].map((slug) => episode({ slug, status: 'upcoming' }));
	planned.show.platforms = { youtube: 'https://www.youtube.com/@CoffeeFunLLC' };
	const result = await render(planned);
	const { $ } = result;
	assert.equal($('h1').length, 1);
	assert.equal($('#coming-up .pc-episode-card').length, 3);
	assert.equal($('#latest, audio, iframe, .pc-video, [data-copy-rss]').length, 0);
	assert.equal($('.pc-platforms a').length, 2);
	assert.equal($('.pc-platforms a').first().text().trim(), 'YouTube');
	assert.equal($('.pc-platforms a svg.cf-inline-arrow[aria-hidden="true"] path').length, 2);
	assert.equal($('main').text().includes('every other week'), false);
	assert.equal($('main').text().includes('Video coming soon'), false);
	assert.equal(JSON.parse($('script[type="application/ld+json"]').text())['@graph'].length, 1);
	await fs.rm(result.folder, { recursive: true });
});

test('optional music is playable before launch but never enters the archive, RSS or schema as an episode', async () => {
	const data = clone();
	data.show.artwork = '/show.webp';
	data.show.theme = { title: 'Sound check', audioUrl: '/sounds/check.mp3', duration: 'PT22S' };
	data.episodes = [episode({ status: 'upcoming' })];
	const { $, model, folder } = await render(data);
	assert.equal($('#theme .pc-sleeve img').attr('src'), data.show.artwork);
	const preview = 'https://www.coffeeandfun.com/assets/images/social/pages/podcast.png';
	assert.equal($('meta[property="og:image"]').attr('content'), preview);
	assert.equal($('meta[name="twitter:image"]').attr('content'), preview);
	assert.equal($('#theme audio[controls]').attr('src'), '/sounds/check.mp3');
	assert.equal($('#theme [data-player]').attr('data-seconds'), '22');
	assert.equal($('#latest, [data-episode]').length, 0);
	assert.equal(JSON.parse(model.schema)['@graph'].length, 1);
	assert.equal(renderFeed(model).includes('check.mp3'), false);
	data.episodes = [episode()];
	assert.equal(buildPodcast(data).theme, null);
	data.show.theme.audioUrl = 'javascript:alert(1)';
	assert.throws(() => buildPodcast(data), /HTTPS/);
	await fs.rm(folder, { recursive: true });
});

test('the sleeve opens full-size artwork and falls back to the web cover', async () => {
	const data = clone();
	data.episodes = [];
	data.show.artwork = '/show.webp';
	data.show.feedArtwork = '/cover.png';
	for (const image of ['/cover.png', '/show.webp']) {
		const { $, folder } = await render(data);
		assert.equal($('.pc-album').attr('href'), image);
		assert.equal($('.pc-album .pc-cover').attr('src'), '/show.webp');
		assert.equal($('.pc-album .pc-vinyl').attr('aria-hidden'), 'true');
		await fs.rm(folder, { recursive: true });
		delete data.show.feedArtwork;
	}
	data.show.feedArtwork = 'javascript:alert(1)';
	assert.throws(() => buildPodcast(data), /show.feedArtwork/);
});

test('one JSON renders ordering, full media, show notes, episode routes, sitemap and RSS', async () => {
	const data = clone();
	data.episodes = [
		episode({ slug: 'older', date: '2026-10-01' }),
		episode({
			slug: 'hidden-record',
			date: '2027-01-01',
			status: 'hidden',
			title: 'Secret test title'
		}),
		episode({
			slug: 'newest',
			number: 2,
			date: '2026-11-06',
			title: 'Latest & <test>',
			summary: 'Summary & details',
			description: 'Full notes\nMore notes',
			duration: 'PT1H2M3S',
			youtubeId: 'abcdefghijk',
			audioUrl: 'https://example.com/episode.mp3?x=1&y=2',
			audioBytes: 1234567,
			audioMimeType: 'audio/mpeg',
			artwork: source.show.artwork,
			artworkAlt: 'Test cover',
			segments: ['coffee-tasting', 'research'],
			transcriptUrl: 'https://example.com/transcript.html',
			coffee: { name: 'Test coffee', roaster: 'Test roaster', url: 'https://example.com/roaster' },
			chapters: [
				{ time: '00:00', title: 'Intro' },
				{ time: '', title: '' }
			],
			links: [
				{ label: 'A link', url: 'https://example.com/link' },
				{ label: '', url: '' }
			]
		})
	];
	const { $, html, model, folder } = await render(data);
	assert.deepEqual(
		model.published.map((item) => item.slug),
		['newest', 'older']
	);
	assert.equal($('#latest h3').first().text(), 'Latest & <test>');
	assert.equal($('#coming-up').length, 0);
	assert.equal($('[data-episode]').length, 2);
	assert.equal($('audio[preload="none"]').length, 1);
	assert.equal($('[data-video]').length, 1);
	assert.equal($('iframe').length, 0);
	assert.equal($('.pc-coffee').length, 1);
	assert.equal($('.pc-chapters li').length, 1);
	assert.equal($('a[href="https://example.com/transcript.html"]').length, 1);
	assert.equal($('.pc-meta').first().text().includes('1 hr 2 min 3 sec'), true);
	assert.equal(html.includes('Secret test title'), false);
	const graph = JSON.parse($('script[type="application/ld+json"]').text())['@graph'];
	assert.equal(graph.filter((item) => item['@type'] === 'PodcastEpisode').length, 2);
	assert.equal(graph[1].video.uploadDate, '2026-11-06T00:00:00Z');
	assert.equal(graph[1].associatedMedia.encodingFormat, 'audio/mpeg');
	const detail = load(
		await fs.readFile(path.join(folder, 'docs/podcast/newest/index.html'), 'utf8')
	);
	assert.equal(detail('h1').text(), 'Latest & <test>');
	assert.equal(
		detail('link[rel="canonical"]').attr('href'),
		'https://www.coffeeandfun.com/podcast/newest/'
	);
	assert.equal(detail('.pc-description').text().includes('Full notes'), true);
	await assert.rejects(fs.stat(path.join(folder, 'docs/podcast/hidden-record/index.html')));
	const rss = load(await fs.readFile(path.join(folder, 'docs/podcast/feed.xml'), 'utf8'), {
		xmlMode: true
	});
	assert.equal(rss('item').length, 1);
	assert.equal(rss('enclosure').attr('url'), data.episodes[2].audioUrl);
	assert.equal(rss('enclosure').attr('length'), '1234567');
	assert.equal(rss('enclosure').attr('type'), 'audio/mpeg');
	assert.equal(rss('itunes\\:image').first().attr('href').endsWith('.png'), true);
	const { buildSitemap } = await import('../build-sitemap.mjs');
	const before = process.cwd();
	try {
		process.chdir(folder);
		buildSitemap();
		const sitemap = await fs.readFile('docs/sitemap.xml', 'utf8');
		assert(sitemap.includes('/podcast/newest/'));
		assert(sitemap.includes('/podcast/older/'));
		assert(!sitemap.includes('hidden-record'));
	} finally {
		process.chdir(before);
	}
	// Keep a disposable populated page for interactive QA when explicitly requested.
	if (process.env.PODCAST_QA_OUTPUT) {
		await fs.cp(path.join(folder, 'docs'), process.env.PODCAST_QA_OUTPUT, { recursive: true });
	}
	await fs.rm(folder, { recursive: true });
});

test('empty optional fields hide their UI and external RSS replaces the generated feed', async () => {
	const data = clone();
	data.episodes = [episode({ date: '', coffee: { roaster: ' ', name: '', origin: '', url: '' } })];
	data.show.platforms = {
		youtube: '',
		spotify: '',
		apple: '',
		rss: 'https://example.com/feed.xml'
	};
	const { $, folder } = await render(data);
	assert.equal(
		$(
			'#coming-up, audio, iframe, .pc-video, .pc-coffee, .pc-chapters, .pc-links, .pc-meta, .pc-tags, .pc-show-notes'
		).length,
		0
	);
	assert.equal($('.pc-platforms a').length, 2);
	assert.equal($('.pc-platforms a').first().attr('href'), 'https://example.com/feed.xml');
	assert.equal($('main img').length, 1);
	const detail = load(
		await fs.readFile(path.join(folder, 'docs/podcast/test-episode/index.html'), 'utf8')
	);
	assert.equal(detail('.pc-detail-notes, .pc-meta, img.pc-detail-art').length, 0);
	await assert.rejects(fs.stat(path.join(folder, 'docs/podcast/feed.xml')));
	await fs.rm(folder, { recursive: true });
});

test('a hosted video includes captions, chapter times and a direct video URL without a YouTube request', async () => {
	const data = clone();
	data.episodes = [
		episode({
			videoUrl: '/assets/video/first.mp4',
			captionsUrl: '/assets/video/first.vtt',
			chapters: [{ time: '01:30', title: 'Coffee' }]
		})
	];
	const { $, model, folder } = await render(data);
	assert.equal($('video[controls]').attr('src'), '/assets/video/first.mp4');
	assert.equal($('video track[kind="captions"]').attr('src'), '/assets/video/first.vtt');
	assert.equal($('[data-chapter]').attr('data-chapter'), '90');
	assert.equal($('[data-video], iframe, audio').length, 0);
	assert.equal(
		JSON.parse(model.schema)['@graph'][1].video.contentUrl,
		'https://www.coffeeandfun.com/assets/video/first.mp4'
	);
	data.episodes[0].youtubeId = 'abcdefghijk';
	assert.throws(() => buildPodcast(data), /either videoUrl/);
	await fs.rm(folder, { recursive: true });
});

test('invalid media, dates and duplicates fail the build with actionable errors', () => {
	const base = clone();
	assert.throws(
		() =>
			buildPodcast({ ...base, episodes: [episode({ audioUrl: 'https://example.com/audio.mp3' })] }),
		/audioBytes/
	);
	assert.throws(
		() => buildPodcast({ ...base, episodes: [episode({ youtubeId: 'not-valid' })] }),
		/YouTube/
	);
	assert.throws(
		() => buildPodcast({ ...base, episodes: [episode({ date: '2026-02-30' })] }),
		/date/
	);
	assert.throws(() => buildPodcast({ ...base, episodes: [episode(), episode()] }), /duplicate/);
	assert.throws(
		() => buildPodcast({ ...base, episodes: [episode({ transcriptUrl: 'javascript:alert(1)' })] }),
		/HTTPS/
	);
	const data = { ...base, episodes: [episode({ title: '</script><script>test</script>' })] };
	assert(!buildPodcast(data).schema.includes('</script>'));
	assert.equal(load(renderFeed(buildPodcast(base)), { xmlMode: true })('item').length, 0);
});

test('retracting an episode removes its stale HTML while preserving unrelated output', async () => {
	const { removeStalePodcastPages } = require('../../src/podcast/plugin.cjs');
	const data = clone();
	data.episodes = [episode()];
	const { folder } = await render(data);
	const output = path.join(folder, 'docs/podcast');
	await fs.mkdir(path.join(output, 'keep'));
	await fs.writeFile(path.join(output, 'keep/index.html'), 'Unrelated page');
	data.episodes[0].status = 'hidden';
	data.show.platforms.rss = 'https://example.com/feed.xml';
	removeStalePodcastPages(output, buildPodcast(data));
	await assert.rejects(fs.stat(path.join(output, 'test-episode/index.html')));
	await assert.rejects(fs.stat(path.join(output, 'feed.xml')));
	assert.equal(await fs.readFile(path.join(output, 'keep/index.html'), 'utf8'), 'Unrelated page');
	await fs.rm(folder, { recursive: true });
});

test('omitted fields and either single-media format render independently', async () => {
	for (const media of [
		{},
		{ youtubeId: 'abcdefghijk', date: '2026-11-01' },
		{
			audioUrl: 'https://example.com/audio.mp3',
			audioBytes: 42,
			audioMimeType: 'audio/mpeg',
			date: '2026-11-01'
		}
	]) {
		const data = clone();
		data.episodes = [{ slug: 'minimal', title: 'Minimal test', status: 'published', ...media }];
		data.show.platforms = {};
		const { $, folder } = await render(data);
		assert.equal($('audio').length, media.audioUrl ? 1 : 0);
		assert.equal($('.pc-video').length, media.youtubeId ? 1 : 0);
		assert.equal($('.pc-coffee, .pc-chapters, .pc-show-notes, .pc-links, #coming-up').length, 0);
		assert.equal($('main [src=""], main [href=""]').length, 0);
		assert.equal($('.pc-platforms a').length, media.audioUrl ? 2 : 0);
		await fs.rm(folder, { recursive: true });
	}
});
