// The three indexes share the keyboard controls. Each page owns its result layout.
function setUpCollection(renderResults) {
	const controls = document.querySelector('.collection-controls');
	const field = controls.querySelector('input');
	const tabs = controls.querySelectorAll('[data-filter]');
	const reset = controls.querySelector('.collection-results-line button');
	const status = controls.querySelector('[role="status"]');
	const empty = document.getElementById('noResults');
	let filter = 'all';

	function update() {
		const query = field.value.toLowerCase().trim();
		const filtering = Boolean(query || filter !== 'all');
		const { count, message } = renderResults({ query, filter, filtering });
		empty.hidden = count > 0;
		reset.hidden = !filtering;
		status.classList.toggle('cf-sr-only', !filtering);
		status.textContent = message;
	}

	function choose(value) {
		filter = value;
		tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.filter === value)));
		update();
	}
	tabs.forEach((tab) => tab.addEventListener('click', () => choose(tab.dataset.filter)));
	field.addEventListener('input', update);
	field.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			field.value = '';
			update();
		}
	});
	reset.addEventListener('click', () => {
		field.value = '';
		choose('all');
		field.focus();
	});
	update();
	controls.hidden = false;
}
