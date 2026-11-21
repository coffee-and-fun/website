const source = require('./coffees.json');
const model = require('../assets/js/pages/coffee-model.js');

// Keep the editorial file small. Presentation, ordering, and route metadata live here.
const coffees = source.coffees.map((coffee) => {
	for (const [style, review] of Object.entries(coffee.reviews)) {
		if (
			!model.styles.some((item) => item.key === style && style !== 'all') ||
			!Number.isFinite(review.score) ||
			review.score < 1 ||
			review.score > 10
		) {
			throw new Error(`Invalid coffee review: ${coffee.slug}/${style}`);
		}
	}
	if (!Object.keys(coffee.reviews).length) throw new Error(`No reviews: ${coffee.slug}`);
	if (
		coffee.overall != null &&
		(!Number.isFinite(coffee.overall) || coffee.overall < 1 || coffee.overall > 10)
	) {
		throw new Error(`Invalid overall score: ${coffee.slug}`);
	}
	return {
		...coffee,
		priceDisplay:
			coffee.price == null
				? 'price not recorded'
				: new Intl.NumberFormat('en-US', { style: 'currency', currency: source.currency }).format(
						coffee.price
					),
		reviewList: model.styles
			.filter((style) => style.key !== 'all' && coffee.reviews[style.key])
			.map((style) => ({
				...coffee.reviews[style.key],
				key: style.key,
				label: style.label,
				scoreDisplay: coffee.reviews[style.key].score.toFixed(1)
			}))
	};
});
if (new Set(coffees.map((coffee) => coffee.slug)).size !== coffees.length)
	throw new Error('Coffee slugs must be unique');
const isSampleOnly = !coffees.some((coffee) => !coffee.placeholder);
const lastUpdated = coffees
	.map((coffee) => coffee.dateTried)
	.sort()
	.at(-1);
const views = model.styles.map((style) => {
	const ranked = model.rank(coffees, style.key).map((coffee, index, list) => ({
		...coffee,
		rank: index + 1,
		last: index === list.length - 1,
		scoreDisplay: model.score(coffee, style.key).toFixed(1),
		fill: model.score(coffee, style.key) * 10,
		verdict: (style.key === 'all' ? coffee.reviewList[0] : coffee.reviews[style.key]).verdict
	}));
	// Non-matching coffees stay in the static document for instant style switching.
	const remaining = coffees
		.filter((coffee) => !ranked.some((item) => item.slug === coffee.slug))
		.map((coffee) => ({
			...coffee,
			unavailable: true,
			scoreDisplay: '—',
			fill: 0,
			verdict: ''
		}));
	const realRankings = ranked.filter((coffee) => !coffee.placeholder);
	const canonical = `https://www.coffeeandfun.com${style.path}`;
	const schema = {
		'@context': 'https://schema.org',
		'@type': 'CollectionPage',
		'name': style.title,
		'url': canonical,
		'description': style.description,
		'inLanguage': 'en',
		'isPartOf': { '@id': 'https://www.coffeeandfun.com/#website' },
		...(realRankings.length
			? {
					mainEntity: {
						'@type': 'ItemList',
						'itemListElement': realRankings.map((coffee, index) => ({
							'@type': 'ListItem',
							'position': index + 1,
							'name': `${coffee.roaster} — ${coffee.name} coffee review`,
							'url': `${canonical}#coffee-${coffee.slug}`
						}))
					}
				}
			: {})
	};
	return {
		...style,
		canonical,
		indexable: realRankings.length > 0,
		count: ranked.length,
		cards: [...ranked, ...remaining],
		podium: ranked.slice(0, 3),
		schema: JSON.stringify(schema).replace(/</g, '\\u003c')
	};
});
module.exports = {
	...source,
	coffees,
	views,
	isSampleOnly,
	hasSamples: coffees.some((coffee) => coffee.placeholder),
	lastUpdated,
	lastUpdatedDisplay: lastUpdated
		? new Intl.DateTimeFormat('en-US', {
				month: 'short',
				day: 'numeric',
				year: 'numeric',
				timeZone: 'UTC'
			}).format(new Date(`${lastUpdated}T12:00:00Z`))
		: 'soon',
	origins: [...new Set(coffees.map((coffee) => coffee.origin))].sort(),
	notes: [...new Set(coffees.flatMap((coffee) => coffee.tastingNotes))].sort(),
	clientJson: JSON.stringify({
		coffees,
		views: views.map(({ cards, podium, ...view }) => view)
	}).replace(/</g, '\\u003c')
};
