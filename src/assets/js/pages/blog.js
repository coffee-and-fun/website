const grid = document.getElementById('blogGrid');
const cards = [...grid.querySelectorAll('.blog-card-item')];
const pagination = document.getElementById('blogPagination');
const progress = document.getElementById('blogProgress');
const loadMore = document.getElementById('loadMoreStories');
const pageSize = 12;
let matches = cards;
let shown = 0;

function showPage(limit) {
	shown = Math.min(limit, matches.length);
	const count = matches.length;
	matches.forEach((card, index) => {
		card.hidden = index >= shown;
	});
	pagination.hidden = !count;
	loadMore.hidden = shown >= count;
	progress.textContent = shown + ' of ' + count + (count === 1 ? ' story' : ' stories');
}

setUpCollection(({ query, filter, filtering }) => {
	grid.classList.toggle('is-filtered', filtering);
	matches = cards.filter((card) => {
		const { title, description, platforms } = card.dataset;
		const topic = filter === 'all' || platforms.split(' ').includes(filter);
		const text = [
			title,
			description,
			platforms,
			card.querySelector('.bl-card-category').textContent
		].join(' ');
		return topic && text.includes(query);
	});
	cards.forEach((card) => {
		card.hidden = true;
	});
	showPage(pageSize);
	return {
		count: matches.length,
		message: matches.length + (matches.length === 1 ? ' story' : ' stories')
	};
});

loadMore.addEventListener('click', () => {
	const firstNew = matches[shown];
	showPage(shown + pageSize);
	firstNew?.focus();
});
