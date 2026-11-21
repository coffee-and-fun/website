(() => {
	// The episode HTML is built by Eleventy. These controls only enhance it.
	document.querySelectorAll('[data-video]').forEach((container) => {
		const link = container.querySelector('a');
		const button = document.createElement('button');
		button.type = 'button';
		button.className = link.className;
		button.setAttribute('aria-label', `Play ${container.dataset.title} on YouTube`);
		button.append(...link.childNodes);
		link.replaceWith(button);
		button.addEventListener(
			'click',
			() => {
				const iframe = document.createElement('iframe');
				iframe.src = `https://www.youtube-nocookie.com/embed/${container.dataset.video}?autoplay=1&rel=0`;
				iframe.title = `${container.dataset.title} — YouTube video player`;
				iframe.allow =
					'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
				iframe.allowFullscreen = true;
				iframe.referrerPolicy = 'strict-origin-when-cross-origin';
				container.replaceChildren(iframe);
				iframe.focus();
			},
			{ once: true }
		);
	});

	const filters = document.querySelector('[data-filters]');
	if (filters) {
		const cards = [...document.querySelectorAll('[data-episode]')];
		filters.hidden = false;
		filters.addEventListener('click', (event) => {
			const button = event.target.closest('button[data-filter]');
			if (!button) return;
			filters
				.querySelectorAll('button')
				.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
			let count = 0;
			cards.forEach((card) => {
				card.hidden =
					button.dataset.filter !== 'all' &&
					!card.dataset.segments.split(' ').includes(button.dataset.filter);
				if (!card.hidden) count += 1;
			});
			document.querySelector('[data-filter-status]').textContent =
				`${count} ${count === 1 ? 'episode' : 'episodes'} shown for ${button.textContent}.`;
			document.querySelector('[data-no-results]').hidden = count !== 0;
		});
	}

	const copy = document.querySelector('[data-copy-rss]');
	if (copy && navigator.clipboard?.writeText) {
		copy.hidden = false;
		copy.addEventListener('click', async () => {
			const status = document.querySelector('[data-copy-status]');
			try {
				await navigator.clipboard.writeText(new URL(copy.dataset.copyRss, location.origin).href);
				status.textContent = 'RSS link copied.';
			} catch {
				status.textContent = 'Couldn’t copy. Use the RSS button above to open the feed.';
			}
		});
	}
})();
