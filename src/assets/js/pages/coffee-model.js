/* Shared by Eleventy and the browser: one definition of a ranking. */
(function (root, factory) {
	const model = factory();
	if (typeof module === 'object' && module.exports) module.exports = model;
	else root.CoffeeRankings = model;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
	const medals = ['Gold', 'Silver', 'Bronze'];
	const styles = [
		{
			key: 'all',
			label: 'all brews',
			path: '/coffee/',
			title: 'Best Coffee Brands & Coffee Roaster Reviews',
			heading: 'Coffee rankings',
			description:
				'The best coffee we’ve tried, ranked. Explore our coffee roaster reviews across pour over, flat white, and cold brew, with scores and notes from the Coffee & Fun podcast.'
		},
		{
			key: 'pour-over',
			label: 'pour-over',
			path: '/coffee/pour-over/',
			title: 'Best Pour Over Coffee — Our Coffee Rankings',
			heading: 'Pour-over rankings',
			description:
				'Find our best pour over coffee, tasted black and ranked by the Coffee & Fun team. Read scores, tasting notes, and our coffee roaster reviews.'
		},
		{
			key: 'flat-white',
			label: 'flat white',
			path: '/coffee/flat-white/',
			title: 'Best Coffee for Flat White — Our Coffee Rankings',
			heading: 'Flat white rankings',
			description:
				'Explore our best coffee for flat white, ranked by how it tastes with milk. Coffee roaster reviews, scores, and tasting notes from Coffee & Fun.'
		},
		{
			key: 'cold-brew',
			label: 'cold brew',
			path: '/coffee/cold-brew/',
			title: 'Best Cold Brew Coffee — Our Coffee Rankings',
			heading: 'Cold brew rankings',
			description:
				'Find our best cold brew coffee, with scores and tasting notes from the Coffee & Fun team. Compare coffee brands and read our honest roaster reviews.'
		}
	];
	function score(coffee, style = 'all') {
		if (style !== 'all') return coffee.reviews[style]?.score ?? null;
		if (coffee.overall != null) return coffee.overall;
		const scores = Object.values(coffee.reviews).map((review) => review.score);
		// Normalize floating-point noise so equal averages really do tie.
		return scores.length
			? Number((scores.reduce((sum, value) => sum + value, 0) / scores.length).toFixed(10))
			: null;
	}
	function rank(coffees, style = 'all') {
		return coffees
			.filter((coffee) => score(coffee, style) != null)
			.slice()
			.sort(
				(a, b) =>
					score(b, style) - score(a, style) ||
					b.dateTried.localeCompare(a.dateTried) ||
					a.slug.localeCompare(b.slug)
			);
	}
	function select(coffees, style, filters = {}) {
		const query = (filters.q || '').trim().toLocaleLowerCase();
		const notes = filters.notes || [];
		const selected = rank(coffees, style).filter((coffee) => {
			const price = coffee.price;
			return (
				(!query ||
					[coffee.name, coffee.roaster, ...coffee.tastingNotes]
						.join(' ')
						.toLocaleLowerCase()
						.includes(query)) &&
				(!filters.roast || coffee.roastLevel === filters.roast) &&
				(!filters.origin || coffee.origin === filters.origin) &&
				notes.every((note) => coffee.tastingNotes.includes(note)) &&
				(!filters.podcast || Boolean(coffee.episode)) &&
				(!filters.price ||
					(price != null &&
						((filters.price === 'under-15' && price < 15) ||
							(filters.price === '15-20' && price >= 15 && price <= 20) ||
							(filters.price === 'over-20' && price > 20))))
			);
		});
		if (filters.sort === 'newest') selected.sort((a, b) => b.dateTried.localeCompare(a.dateTried));
		if (filters.sort === 'price')
			selected.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
		if (filters.sort === 'az') selected.sort((a, b) => a.name.localeCompare(b.name));
		return selected;
	}
	return { medals, styles, score, rank, select };
});
