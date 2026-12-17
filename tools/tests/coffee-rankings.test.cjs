const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('cheerio');
const model = require('../../src/assets/js/pages/coffee-model.js');
const source = require('../../src/_data/coffees.json');
const data = require('../../src/_data/coffeeRankings.js');
const fixture = (slug, reviews, extra = {}) => ({
	slug,
	name: slug,
	roaster: 'Fixture',
	dateTried: '2026-11-01',
	roastLevel: 'light',
	origin: 'Ethiopia',
	tastingNotes: ['citrus'],
	price: 15,
	reviews,
	...extra
});

test('averages only tasted styles and honors an overall override', () => {
	const coffee = fixture('a', { 'pour-over': { score: 8 }, 'flat-white': { score: 9 } });
	assert.equal(model.score(coffee), 8.5);
	assert.equal(model.score(coffee, 'cold-brew'), null);
	assert.equal(model.score({ ...coffee, overall: 9.7 }), 9.7);
	assert.equal(model.score({ ...coffee, overall: 9.7 }, 'pour-over'), 8);
});
test('mathematically equal averages use the newest date, not float noise', () => {
	const old = fixture('old', { 'pour-over': { score: 8.5 }, 'flat-white': { score: 9.3 } });
	const fresh = fixture(
		'fresh',
		{ 'pour-over': { score: 9.2 }, 'flat-white': { score: 8.6 }, 'cold-brew': { score: 8.9 } },
		{ dateTried: '2026-11-07' }
	);
	assert.deepEqual(
		model.rank([old, fresh]).map((c) => c.slug),
		['fresh', 'old']
	);
	assert.deepEqual(
		model.rank([old, fresh], 'cold-brew').map((c) => c.slug),
		['fresh']
	);
});
test('search, combined filters, price boundaries, and sorting', () => {
	const a = fixture('a', { 'pour-over': { score: 9 } }, { price: 14 });
	const b = fixture(
		'b',
		{ 'flat-white': { score: 8 } },
		{
			price: 20,
			roastLevel: 'medium',
			episode: { number: 1 },
			tastingNotes: ['chocolate', 'caramel']
		}
	);
	const c = fixture(
		'c',
		{ 'pour-over': { score: 7 } },
		{ price: null, origin: 'Brazil', dateTried: '2026-11-07' }
	);
	assert.deepEqual(
		model.select([a, b, c], 'all', {
			q: 'CHOCOLATE',
			roast: 'medium',
			price: '15-20',
			podcast: true,
			notes: ['caramel']
		}),
		[b]
	);
	assert.deepEqual(model.select([a, b, c], 'all', { price: 'under-15' }), [a]);
	assert.deepEqual(model.select([a, b, c], 'all', { price: 'over-20' }), []);
	assert.deepEqual(model.select([a, b, c], 'all', { notes: ['chocolate', 'citrus'] }), []);
	assert.deepEqual(model.select([b, c, a], 'all', { sort: 'price' }), [a, b, c]);
	assert.deepEqual(model.select([b, c, a], 'all', { sort: 'az' }), [a, b, c]);
	assert.equal(model.select([a, b, c], 'all', { sort: 'newest' })[0], c);
	assert.deepEqual(model.select([a, b, c], 'pour-over', { q: 'fixture', origin: 'Brazil' }), [c]);
});
for (const view of data.views) {
	test(`static HTML, metadata, and disclosure content: ${view.path}`, () => {
		const html = fs.readFileSync(
			path.join(__dirname, '../../docs', view.path, 'index.html'),
			'utf8'
		);
		const $ = load(html);
		assert.equal($('h1').length, 1);
		assert.equal($('link[rel="canonical"]').attr('href'), view.canonical);
		assert.equal(
			$('meta[name="robots"]').attr('content'),
			view.indexable ? 'index, follow' : 'noindex, follow'
		);
		assert.equal($('#coffee-list > article:not([hidden])').length, view.count);
		const ranked = model.rank(source.coffees, view.key);
		assert.deepEqual(
			$('#coffee-list > article:not([hidden])')
				.map((_, item) => $(item).attr('data-coffee'))
				.get(),
			ranked.map((c) => c.slug)
		);
		const ids = $('[id]')
			.map((_, node) => $(node).attr('id'))
			.get();
		assert.equal(new Set(ids).size, ids.length, 'unique element IDs');
		for (const coffee of source.coffees) {
			assert.equal($(`#coffee-${coffee.slug} details`).length, 1);
			for (const review of Object.values(coffee.reviews))
				for (const comment of review.comments) {
					assert.ok(
						$(`#coffee-${coffee.slug}`).text().includes(comment.text),
						'host comment available without JS'
					);
				}
			assert.ok(fs.existsSync(path.join(__dirname, '../../src', coffee.image)));
		}
		$('script[type="application/ld+json"]').each((_, node) => JSON.parse($(node).text()));
		assert.ok(
			!$('#coffee-schema').text().includes('ratingValue'),
			'no fabricated rich review data'
		);
		assert.equal($('[data-brew]').length, 4);
		assert.equal($('#send-coffee-dialog').attr('aria-modal'), 'true');
		assert.equal(
			$('#send-coffee-form').attr('data-configured'),
			String(source.submission.configured)
		);
	});
}

test('the active brew, podium and named disclosures match each static ranking', () => {
	for (const view of data.views) {
		const $ = load(
			fs.readFileSync(path.join(__dirname, '../../docs', view.path, 'index.html'), 'utf8')
		);
		assert.equal($('[data-brew][aria-current=page]').length, 1);
		assert.equal($('[data-brew][aria-current=page]').attr('href'), view.path);
		const ranked = model.rank(source.coffees, view.key);
		const podium = $('#coffee-list > .cr-podium-card');
		assert.equal(podium.length, Math.min(3, ranked.length));
		ranked.forEach((coffee, i) => {
			const card = $('#coffee-list > article').eq(i);
			const medal = ['Gold', 'Silver', 'Bronze'][i];
			assert.equal(card.hasClass('cr-podium-card'), Boolean(medal));
			assert.equal(card.attr('data-place'), String(i + 1));
			assert.equal(card.find('summary [data-rank]').text(), String(i + 1));
			assert.equal(card.find('summary [data-medal]').text().trim(), medal ? medal + ' medal,' : '');
			assert.equal(
				card.find('summary [data-score]').text(),
				model.score(coffee, view.key).toFixed(1)
			);
			assert.equal(card.find('details').attr('name'), medal ? 'coffee-medals' : undefined);
		});
		for (const coffee of source.coffees) {
			const card = $('#coffee-' + coffee.slug);
			assert.ok(card.find('summary').text().includes(coffee.name));
			assert.ok(card.find('summary').text().includes('Tasting notes'));
			if (coffee.placeholder) {
				assert.equal(card.find('.cr-sample-label').length, 1);
				assert.equal(
					card.find('a').length,
					0,
					'sample entries never send visitors to a fake shop or episode'
				);
			} else {
				if (coffee.buyUrl) assert.equal(card.find('.cr-buy-row a').attr('href'), coffee.buyUrl);
				if (coffee.episode)
					assert.equal(card.find('.cr-card-copy a').attr('href'), coffee.episode.url);
			}
		}
	}
});

test('the coffee page shares the show artwork and links to an existing podcast section', () => {
	const page = (slug) =>
		load(fs.readFileSync(path.join(__dirname, '../../docs', slug, 'index.html'), 'utf8'));
	const coffee = page('coffee');
	const podcast = page('podcast');
	const album = coffee('.cr-podcast .pc-album');
	assert.equal(album.attr('href'), podcast('.pc-album').attr('href'));
	assert.equal(album.find('img').attr('src'), podcast('.pc-album img').attr('src'));
	const href = coffee('.cr-podcast .page-link').attr('href');
	if (href.startsWith('/podcast/#'))
		assert.equal(podcast(href.slice('/podcast/'.length)).length, 1);
	else assert.equal(href, require('../../src/_data/podcast.js')().latest.url);
});
