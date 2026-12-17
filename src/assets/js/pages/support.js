const loadButton = document.getElementById('load-support-form');
const formSlot = document.getElementById('support-form-slot');
const formStatus = document.getElementById('support-form-status');
const formOptions = document.querySelector('.sp-form-options');

if (loadButton && formSlot) {
	loadButton.hidden = false;
	loadButton.addEventListener(
		'click',
		() => {
			const frame = document.createElement('iframe');
			const formUrl = new URL(formOptions.querySelector('.sp-form-external').href);
			formUrl.searchParams.set('embedded', 'true');
			frame.src = formUrl.href;
			frame.width = '100%';
			frame.height = '1700';
			frame.className = 'sp-form-frame';
			frame.title = 'Coffee & Fun Support Contact Form';
			frame.addEventListener(
				'load',
				() => {
					formStatus.textContent = '';
				},
				{ once: true }
			);
			formStatus.textContent = 'Loading Google Forms…';
			// Keep both alternatives within reach, even if the embed is blocked.
			formOptions.querySelector('[href="#support-email"]').hidden = false;
			formSlot.before(formOptions);
			formSlot.replaceChildren(frame);
			frame.focus({ preventScroll: true });
			formSlot.closest('#contact').scrollIntoView({ block: 'start', behavior: 'instant' });
		},
		{ once: true }
	);
}
