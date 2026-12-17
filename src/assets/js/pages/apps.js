const archive = document.querySelector('.ca-archive-notebook');
if (location.hash === '#archive') archive.open = true;
let archiveWasOpen = archive.open;
let wasFiltering = false;
const sections = ['appGrid', 'toolsGrid', 'opensourceGrid', 'graveyardGrid'].map((id) => {
	const grid = document.getElementById(id);
	return { grid, section: grid.closest('section'), cards: grid.querySelectorAll('.app-card') };
});

setUpCollection(({ query, filter, filtering }) => {
	if (filtering && !wasFiltering) archiveWasOpen = archive.open;
	let total = 0;
	for (const { grid, section, cards } of sections) {
		const retired = grid.id === 'graveyardGrid';
		let count = 0;
		for (const card of cards) {
			const { title, description, platforms } = card.dataset;
			const text = [title, description, platforms, card.textContent]
				.join(' ')
				.toLowerCase()
				.replace(/\s+/g, ' ');
			const allowed = filter === 'all' || (!retired && platforms.includes(filter.toLowerCase()));
			card.hidden = !allowed || !text.includes(query);
			if (!card.hidden) count++;
		}
		section.hidden = !count;
		grid.classList.toggle('is-filtered', filtering);
		if (grid.id === 'toolsGrid') {
			section.previousElementSibling.hidden = section.nextElementSibling.hidden = !count;
		}
		if (retired) {
			archive.querySelector('h2 span').textContent =
				count + (count === 1 ? ' retired project' : ' retired projects');
			if (query) archive.open = count > 0;
		}
		total += count;
	}
	if (!filtering && wasFiltering) archive.open = archiveWasOpen;
	wasFiltering = filtering;
	return {
		count: total,
		message: total + (total === 1 ? ' matching project' : ' matching projects')
	};
});
