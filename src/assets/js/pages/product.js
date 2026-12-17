// Small, self-contained demonstrations. No account, storage, or network requests.
const spoilerToggle = document.querySelector('[data-spoiler-toggle]');
if (spoilerToggle) {
	spoilerToggle.addEventListener('click', () => {
		const revealed = spoilerToggle.getAttribute('aria-pressed') !== 'true';
		spoilerToggle.setAttribute('aria-pressed', String(revealed));
		const sample = document.querySelector('[data-spoiler-text]');
		sample.classList.toggle('is-revealed', revealed);
		sample.setAttribute('aria-hidden', String(!revealed));
		spoilerToggle.innerHTML = revealed
			? 'Blur it again'
			: 'Reveal the sample';
		document.querySelector('[data-spoiler-status]').textContent = revealed
			? 'Sample revealed: It was the cat. It’s always the cat.'
			: 'A pretend spoiler. Safely blurred.';
	});
}

// Screenshot links remain usable with JavaScript disabled. The dialog also
// supports keyboard navigation and restores focus to the originating image.
const viewer = document.querySelector('.cp-viewer');
if (viewer?.showModal) {
	const links = [...document.querySelectorAll('[data-capture]')];
	const image = viewer.querySelector('img');
	const controls = viewer.querySelector('.cp-viewer-tools');
	const status = controls.querySelector('[role="status"]');
	const zoom = viewer.querySelector('[data-zoom]');
	const viewport = viewer.querySelector('.cp-zoom');
	let index = 0;

	function setZoom(enlarged) {
		zoom.setAttribute('aria-pressed', String(enlarged));
		viewport.classList.toggle('is-enlarged', enlarged);
		viewport.tabIndex = enlarged ? 0 : -1;
		viewport.scrollTo(0, 0);
	}
	zoom.addEventListener('click', () => setZoom(zoom.getAttribute('aria-pressed') !== 'true'));
	controls.hidden = links.length < 2;

	function showCapture(n) {
		setZoom(false);
		index = (n + links.length) % links.length;
		const source = links[index].querySelector('img:not([hidden])');
		image.alt = source.alt;
		image.src = source.currentSrc || source.src;
		status.textContent = (index + 1) + ' of ' + links.length;
	}
	links.forEach((link, position) => {
		link.setAttribute('aria-haspopup', 'dialog');
		link.addEventListener('click', event => {
			if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			showCapture(position);
			viewer.showModal();
		});
	});
	controls.querySelector('[data-prev]').addEventListener('click', () => showCapture(index - 1));
	controls.querySelector('[data-next]').addEventListener('click', () => showCapture(index + 1));
	viewer.addEventListener('keydown', event => {
		if (event.target === viewport || controls.hidden) return;
		if (event.key === 'ArrowLeft') showCapture(index - 1);
		if (event.key === 'ArrowRight') showCapture(index + 1);
	});
}
