/* Progressive enhancement: all reviews and all four rankings are rendered by Eleventy. */
(() => {
	const dataElement = document.getElementById('coffee-data');
	if (!dataElement || !window.CoffeeRankings) return;
	const { coffees, views } = JSON.parse(dataElement.textContent);
	const model = window.CoffeeRankings;
	const byId = (id) => document.getElementById(id);
	const cards = new Map(
		[...document.querySelectorAll('[data-coffee]')].map((card) => [card.dataset.coffee, card])
	);
	const controls = {
		q: byId('coffee-search'),
		roast: byId('coffee-filter-roast'),
		origin: byId('coffee-filter-origin'),
		price: byId('coffee-filter-price'),
		podcast: byId('coffee-filter-podcast'),
		sort: byId('coffee-sort')
	};
	const notes = [...document.querySelectorAll('[name="tasting-note"]')];
	const filterKeys = ['q', 'roast', 'origin', 'price', 'podcast', 'sort', 'note'];
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
	let visible = [];
	let style = views.find((view) => view.path === location.pathname) || views[0];
	let searchTimer;
	let highlightTimer;
	const selectedFilters = () => ({
		q: controls.q.value,
		roast: controls.roast.value,
		origin: controls.origin.value,
		price: controls.price.value,
		podcast: controls.podcast.checked,
		sort: controls.sort.value,
		notes: notes.filter((input) => input.checked).map((input) => input.value)
	});
	function readUrl() {
		const params = new URLSearchParams(location.search);
		controls.q.value = params.get('q') || '';
		for (const key of ['roast', 'origin', 'price', 'sort']) {
			const fallback = key === 'sort' ? 'rating' : '';
			const value = params.get(key) || fallback;
			controls[key].value = [...controls[key].options].some((option) => option.value === value)
				? value
				: fallback;
		}
		controls.podcast.checked = params.get('podcast') === '1';
		notes.forEach((input) => {
			input.checked = params.getAll('note').includes(input.value);
		});
		style = views.find((view) => view.path === location.pathname) || views[0];
	}
	function writeUrl(mode = 'push', path = style.path) {
		const url = new URL(location.href);
		const filters = selectedFilters();
		url.pathname = path;
		url.hash = '';
		filterKeys.forEach((key) => url.searchParams.delete(key));
		for (const key of ['q', 'roast', 'origin', 'price']) {
			if (filters[key].trim()) url.searchParams.set(key, filters[key].trim());
		}
		if (filters.sort !== 'rating') url.searchParams.set('sort', filters.sort);
		if (filters.podcast) url.searchParams.set('podcast', '1');
		filters.notes.forEach((note) => url.searchParams.append('note', note));
		if (url.href !== location.href)
			history[mode === 'replace' ? 'replaceState' : 'pushState']({}, '', url);
	}
	const verdict = (coffee) =>
		(style.key === 'all' ? coffee.reviewList[0] : coffee.reviews[style.key])?.verdict || '';
	function updateMetadata() {
		document.title = `${style.title} | Coffee & Fun`;
		byId('coffee-title').textContent = style.heading;
		document.querySelector('link[rel="canonical"]').href = style.canonical;
		const meta = {
			'robots': style.indexable ? 'index, follow' : 'noindex, follow',
			'description': style.description,
			'og:title': style.title,
			'og:description': style.description,
			'og:url': style.canonical,
			'twitter:title': style.title,
			'twitter:description': style.description
		};
		for (const [name, value] of Object.entries(meta)) {
			document
				.querySelector(`meta[name="${name}"], meta[property="${name}"]`)
				?.setAttribute('content', value);
		}
		byId('coffee-schema').textContent = style.schema;
		document.querySelector('[data-current-style]').textContent = style.label;
	}
	function render({ styleChanged = false } = {}) {
		const filters = selectedFilters();
		const ranked = model.rank(coffees, style.key);
		visible = model.select(coffees, style.key, filters);
		// Searches and alternate sorts use uniform rows, with medals tied to the brew ranking.
		const showPodium = !filterKeys.some((key) =>
			key === 'note'
				? filters.notes.length
				: key === 'sort'
					? filters.sort !== 'rating'
					: Boolean(filters[key])
		);
		const ranks = new Map(ranked.map((coffee, index) => [coffee.slug, index + 1]));
		cards.forEach((card) => {
			card.hidden = true;
		});
		visible.forEach((coffee) => {
			const card = cards.get(coffee.slug);
			card.hidden = false;
			const place = ranks.get(coffee.slug);
			const medal = model.medals[place - 1];
			const featured = showPodium && Boolean(medal);
			card.dataset.place = place;
			card.querySelector('[data-rank]').textContent = place;
			card.querySelector('[data-medal]').textContent = medal ? medal + ' medal, ' : '';
			card.classList.toggle('cr-podium-card', featured);
			card.querySelector('summary').classList.toggle('home-tile', featured);
			const review = card.querySelector('details');
			if (featured) review.setAttribute('name', 'coffee-medals');
			else review.removeAttribute('name');
			const score = model.score(coffee, style.key);
			card.querySelector('[data-score]').textContent = score.toFixed(1);
			card.querySelector('.cr-coffee-fill').style.setProperty('--fill', `${score * 10}%`);
			card.querySelector('[data-verdict]').textContent = verdict(coffee);
			byId('coffee-list').append(card);
		});
		byId('coffee-count').textContent =
			`Showing ${visible.length} of ${ranked.length} ${ranked.length === 1 ? 'coffee' : 'coffees'} · ${style.label}`;
		byId('apply-coffee-filters').textContent =
			`Show ${visible.length} ${visible.length === 1 ? 'coffee' : 'coffees'}`;
		byId('coffee-podium-empty').hidden = ranked.length > 0;
		byId('coffee-empty').hidden = visible.length > 0 || !ranked.length;
		byId('coffee-surprise').disabled = visible.length === 0;
		byId('coffee-clear').hidden = showPodium;
		document.querySelectorAll('[data-brew]').forEach((link) => {
			const view = views.find((item) => item.key === link.dataset.brew);
			link.href = `${view.path}${location.search}`;
			if (view.key === style.key) link.setAttribute('aria-current', 'page');
			else link.removeAttribute('aria-current');
		});
		if (styleChanged) updateMetadata();
	}
	function reset() {
		clearTimeout(searchTimer);
		controls.q.value = '';
		['roast', 'origin', 'price'].forEach((key) => {
			controls[key].value = '';
		});
		controls.podcast.checked = false;
		controls.sort.value = 'rating';
		notes.forEach((input) => {
			input.checked = false;
		});
		writeUrl();
		render();
	}
	byId('coffee-controls').hidden = false;
	byId('coffee-surprise').hidden = false;
	controls.q.addEventListener('input', () => {
		clearTimeout(searchTimer);
		render();
		searchTimer = setTimeout(() => {
			writeUrl('replace');
			render();
		}, 200);
	});
	[...Object.values(controls).filter((control) => control !== controls.q), ...notes].forEach(
		(control) => {
			control.addEventListener('change', () => {
				clearTimeout(searchTimer);
				writeUrl();
				render();
			});
		}
	);
	document.querySelectorAll('[data-brew]').forEach((link) =>
		link.addEventListener('click', (event) => {
			if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
				return;
			event.preventDefault();
			clearTimeout(searchTimer);
			style = views.find((view) => view.key === link.dataset.brew);
			writeUrl('push', style.path);
			render({ styleChanged: true });
		})
	);
	window.addEventListener('popstate', () => {
		clearTimeout(searchTimer);
		readUrl();
		render({ styleChanged: true });
	});
	byId('coffee-clear').addEventListener('click', () => {
		reset();
		controls.q.focus();
	});
	document.querySelectorAll('[data-clear-coffee]').forEach((button) =>
		button.addEventListener('click', () => {
			reset();
			controls.q.focus();
		})
	);
	function reveal(coffee) {
		if (!coffee) return;
		clearTimeout(highlightTimer);
		cards.forEach((card) => card.classList.remove('cr-picked'));
		const card = cards.get(coffee.slug);
		card.classList.add('cr-picked');
		card.querySelector('details').open = true;
		card
			.querySelector('summary')
			.scrollIntoView({ behavior: reduceMotion.matches ? 'instant' : 'smooth', block: 'start' });
		card.querySelector('summary').focus({ preventScroll: true });
		highlightTimer = setTimeout(() => card.classList.remove('cr-picked'), 2800);
	}
	byId('coffee-surprise').addEventListener('click', () =>
		reveal(visible[Math.floor(Math.random() * visible.length)])
	);
	// Native dialog supplies modality. The keyboard guard also supports the filter sheet.
	const focusable = (container) =>
		[
			...container.querySelectorAll(
				'a[href], button, input, select, textarea, summary, [tabindex="0"]'
			)
		].filter((node) => !node.disabled && !node.closest('[hidden]') && node.getClientRects().length);
	function trap(event, container) {
		if (event.key !== 'Tab') return;
		const elements = focusable(container);
		const first = elements[0];
		const last = elements.at(-1);
		if (!first) {
			event.preventDefault();
			container.focus();
			return;
		}
		if (
			event.shiftKey &&
			(document.activeElement === first || !elements.includes(document.activeElement))
		) {
			event.preventDefault();
			last.focus();
		} else if (
			!event.shiftKey &&
			(document.activeElement === last || !elements.includes(document.activeElement))
		) {
			event.preventDefault();
			first.focus();
		}
	}
	const sheet = byId('coffee-filter-panel');
	const filterButton = byId('open-coffee-filters');
	const scrim = byId('coffee-filter-scrim');
	const mobile = window.matchMedia('(max-width: 640px)');
	let inertElements = [];
	let previousOverflow = '';
	function closeSheet() {
		if (!sheet.hasAttribute('data-open')) return;
		sheet.removeAttribute('data-open');
		filterButton.setAttribute('aria-expanded', 'false');
		if (!sheet.hasAttribute('aria-modal')) return;
		sheet.setAttribute('role', 'group');
		sheet.removeAttribute('aria-modal');
		scrim.hidden = true;
		inertElements.forEach(([element, value]) => {
			element.inert = value;
		});
		inertElements = [];
		document.body.style.overflow = previousOverflow;
		filterButton.focus();
	}
	filterButton.addEventListener('click', () => {
		if (sheet.hasAttribute('data-open')) return closeSheet();
		sheet.dataset.open = '';
		filterButton.setAttribute('aria-expanded', 'true');
		if (!mobile.matches) return;
		sheet.setAttribute('role', 'dialog');
		sheet.setAttribute('aria-modal', 'true');
		scrim.hidden = false;
		previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		let current = sheet;
		while (current.parentElement && current !== document.body) {
			[...current.parentElement.children]
				.filter((sibling) => sibling !== current && sibling !== scrim)
				.forEach((sibling) => {
					inertElements.push([sibling, sibling.inert]);
					sibling.inert = true;
				});
			current = current.parentElement;
		}
		byId('close-coffee-filters').focus();
	});
	[byId('close-coffee-filters'), byId('apply-coffee-filters'), scrim].forEach((button) =>
		button.addEventListener('click', closeSheet)
	);
	sheet.addEventListener('keydown', (event) => {
		if (!sheet.hasAttribute('data-open')) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			closeSheet();
			filterButton.focus();
		} else if (mobile.matches) trap(event, sheet);
	});
	function syncFilterLayout() {
		closeSheet();
		if (mobile.matches) filterButton.setAttribute('aria-haspopup', 'dialog');
		else filterButton.removeAttribute('aria-haspopup');
	}
	syncFilterLayout();
	mobile.addEventListener('change', syncFilterLayout);
	const dialog = byId('send-coffee-dialog');
	const form = byId('send-coffee-form');
	const status = byId('coffee-form-status');
	let opener;
	let dialogOverflow;
	document.querySelectorAll('[data-open-coffee]').forEach((trigger) => {
		if (typeof dialog.showModal === 'function') trigger.setAttribute('aria-haspopup', 'dialog');
		trigger.addEventListener('click', (event) => {
			if (typeof dialog.showModal !== 'function') return; // The mailto link is the fallback.
			event.preventDefault();
			opener = trigger;
			dialogOverflow = document.body.style.overflow;
			document.body.style.overflow = 'hidden';
			dialog.showModal();
			dialog
				.querySelector(
					'#coffee-form-success:not([hidden]) h2, #coffee-form-content:not([hidden]) h2'
				)
				?.focus();
		});
	});
	dialog
		.querySelectorAll('[data-close-dialog]')
		.forEach((button) => button.addEventListener('click', () => dialog.close()));
	dialog.addEventListener('close', () => {
		document.body.style.overflow = dialogOverflow;
		opener?.focus();
	});
	dialog.addEventListener('keydown', (event) => trap(event, dialog));
	let backdropStart = false;
	dialog.addEventListener('pointerdown', (event) => {
		backdropStart = event.target === dialog;
	});
	dialog.addEventListener('click', (event) => {
		const rect = dialog.getBoundingClientRect();
		if (
			backdropStart &&
			event.target === dialog &&
			(event.clientX < rect.left ||
				event.clientX > rect.right ||
				event.clientY < rect.top ||
				event.clientY > rect.bottom)
		)
			dialog.close();
		backdropStart = false;
	});
	function validate(field) {
		if (!field.id || !field.willValidate) return true;
		if (field.required && field.type !== 'checkbox' && !field.value.trim())
			field.setCustomValidity('Please fill this in.');
		else field.setCustomValidity('');
		const error = byId(`${field.id}-error`);
		let message = '';
		if (!field.validity.valid) {
			if (field.type === 'checkbox') message = 'Please agree to an honest review before sending.';
			else if (field.validity.typeMismatch)
				message =
					field.type === 'email'
						? 'Add a valid email, like you@roaster.com.'
						: 'Add a full website address, starting with https://.';
			else message = 'Please fill this in.';
		}
		if (error) error.textContent = message;
		if (message) field.setAttribute('aria-invalid', 'true');
		else field.removeAttribute('aria-invalid');
		return !message;
	}
	form.addEventListener('input', (event) => {
		if (event.target.hasAttribute('aria-invalid')) validate(event.target);
	});
	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		status.textContent = '';
		const invalid = [...form.elements].filter((field) => !validate(field));
		if (invalid.length) {
			status.textContent = 'Please check the highlighted fields.';
			invalid[0].focus();
			return;
		}
		if (form.dataset.configured !== 'true') {
			// Until the handler is ready, let the sender review the draft in their email app.
			const details = new FormData(form);
			const lines = [
				`Coffee: ${details.get('coffees')}`,
				`Roaster: ${details.get('roaster')}`,
				details.get('website'),
				`Roast: ${details.get('roastLevel')}`,
				`Best brew: ${details.get('brewStyle')}`,
				`Ships from: ${details.get('country')}`,
				details.get('message'),
				'I agree to an honest review.',
				details.get('name'),
				details.get('email')
			];
			status.textContent =
				'Review and send the draft in your email app. If it didn’t open, email hello@coffeeandfun.com directly.';
			const contact = byId('coffee-contact');
			location.href =
				contact.href + '&body=' + encodeURIComponent(lines.filter(Boolean).join('\r\n'));
			return;
		}
		const submit = form.querySelector('[type="submit"]');
		if (submit.disabled) return;
		submit.disabled = true;
		status.textContent = 'sending your note…';
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), 15000);
		try {
			// Placeholder endpoint is configured in _data/coffees.json. Contract: JSON POST,
			// only a successful HTTP response AND { ok: true } confirm receipt. Never no-cors.
			const response = await fetch(form.action, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
				body: JSON.stringify(Object.fromEntries(new FormData(form))),
				signal: controller.signal
			});
			const result = await response.json();
			if (!response.ok || result.ok !== true) throw new Error('Submission not confirmed');
			byId('coffee-form-content').hidden = true;
			byId('coffee-form-success').hidden = false;
			dialog.setAttribute('aria-labelledby', 'coffee-success-title');
			dialog.removeAttribute('aria-describedby');
			const successHeading = byId('coffee-form-success').querySelector('h2');
			successHeading.id = 'coffee-success-title';
			successHeading.focus();
			form.reset();
		} catch {
			status.textContent =
				'We couldn’t confirm delivery. Your note is still here. Try again, or email hello@coffeeandfun.com.';
		} finally {
			clearTimeout(timeout);
			submit.disabled = false;
		}
	});
	if ('IntersectionObserver' in window && !reduceMotion.matches) {
		const observer = new IntersectionObserver(
			(entries) =>
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						entry.target.classList.add('cr-filled');
						observer.unobserve(entry.target);
					}
				}),
			{ threshold: 0.25 }
		);
		cards.forEach((card) => observer.observe(card));
	}
	readUrl();
	render();
})();
