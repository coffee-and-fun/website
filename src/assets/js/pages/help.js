const groups = [...document.querySelectorAll('.guide-group')].map((group) => {
	const name = group.querySelector('.guide-name').textContent;
	const links = [...group.querySelectorAll('.guide-link')].map((link) => ({
		link,
		text: normalize([name, link.textContent, link.dataset.keywords].join(' '))
	}));
	return { group, links, count: group.querySelector('.guide-count'), wasOpen: false };
});
const guideHeading = document.getElementById('guides-title');
const shortcuts = document.querySelector('.help-shortcuts');
const field = document.getElementById('helpSearchInput');
let searching = false;

function normalize(text) {
	return text
		.toLowerCase()
		.replace(/[’']/g, '')
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

function openLinkedApp() {
	const target = document.getElementById(location.hash.slice(1));
	if (target?.matches('.guide-group')) target.open = true;
}
openLinkedApp();
window.addEventListener('hashchange', openLinkedApp);

// The same guide links work with or without scripts. Remember which apps the
// reader had open so clearing a query returns them to their place.
setUpCollection(({ query, filtering }) => {
	const tokens = normalize(query).split(' ');
	const meaningful = tokens.filter(
		(word) => !/^(how|to|do|i|a|an|the|my|can|in|on|from|is|why|wont|cant)$/.test(word)
	);
	const words = meaningful.length ? meaningful : tokens;
	let total = 0;
	for (const entry of groups) {
		const { group, links, count } = entry;
		if (!searching && filtering) entry.wasOpen = group.open;
		let matches = 0;
		for (const { link, text } of links) {
			link.hidden = !words.every((word) => text.includes(word));
			if (!link.hidden) matches++;
		}
		count.textContent = matches + (matches === 1 ? ' guide' : ' guides');
		group.hidden = !matches;
		if (filtering) group.open = matches > 0;
		else if (searching) group.open = entry.wasOpen;
		total += matches;
	}
	searching = filtering;
	shortcuts.hidden = filtering;
	guideHeading.textContent = filtering
		? total
			? 'Matching guides.'
			: 'No matching guides.'
		: 'Browse by app.';
	return { count: total, message: total + (total === 1 ? ' guide' : ' guides') };
});

// Enter moves to the first match without opening a guide unexpectedly.
field.addEventListener('keydown', (event) => {
	if (event.key !== 'Enter' || event.isComposing || !searching) return;
	event.preventDefault();
	const first = document.querySelector('.guide-group:not([hidden]) .guide-link:not([hidden])');
	if (first) {
		first.closest('details').open = true;
		first.focus();
	}
});
