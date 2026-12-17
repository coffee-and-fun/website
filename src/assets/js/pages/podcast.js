(() => {
	const player = document.querySelector('[data-player]');
	const audio = player?.querySelector('audio');
	const video = document.querySelector('[data-video]');
	const film = document.querySelector('video.pc-video');
	film?.addEventListener('play', () => audio?.pause());
	let videoButton;

	// Keep a working link until the listener chooses to load YouTube.
	if (video) {
		const link = video.querySelector('a');
		videoButton = document.createElement('button');
		videoButton.type = 'button';
		videoButton.className = link.className;
		videoButton.setAttribute('aria-label', `Play ${video.dataset.title} on YouTube`);
		videoButton.append(...link.childNodes);
		link.replaceWith(videoButton);
		videoButton.addEventListener('click', () => {
			audio?.pause();
			const iframe = document.createElement('iframe');
			iframe.src = `https://www.youtube-nocookie.com/embed/${video.dataset.video}?autoplay=1&rel=0`;
			iframe.title = `${video.dataset.title} — YouTube video player`;
			iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
			iframe.allowFullscreen = true;
			iframe.referrerPolicy = 'strict-origin-when-cross-origin';
			video.replaceChildren(iframe);
			iframe.focus();
		});
	}

	if (audio) {
		const ui = player.querySelector('.pc-transport');
		const toggle = player.querySelector('.pc-toggle');
		const seek = player.querySelector('.pc-scrub');
		const speed = player.querySelector('.pc-speed');
		const mute = player.querySelector('.pc-mute');
		const clock = player.querySelector('.pc-time');
		const status = player.querySelector('.pc-player-status');
		const rates = [1, 1.25, 1.5, 1.75, 2, 0.75];
		const pad = (value) => String(Math.floor(value)).padStart(2, '0');
		const format = (time) => {
			const minutes = Math.floor(time / 60);
			const prefix = minutes < 60 ? minutes : Math.floor(minutes / 60) + ':' + pad(minutes % 60);
			return prefix + ':' + pad(time % 60);
		};
		function sync() {
			const duration = Number.isFinite(audio.duration)
				? audio.duration
				: Number(player.dataset.seconds);
			const current = audio.currentTime;
			seek.disabled = !duration;
			seek.max = Math.ceil(duration);
			seek.value = Math.floor(current);
			player.style.setProperty(
				'--played',
				(duration ? Math.min(current / duration, 1) * 100 : 0) + '%'
			);
			clock.textContent = format(current) + (duration ? ' / ' + format(duration) : '');
			seek.setAttribute('aria-valuetext', clock.textContent.replace(' / ', ' of '));
		}
		function reflectPlayback() {
			const playing = !audio.paused && !audio.ended;
			player.closest('.pc-stage').classList.toggle('is-playing', playing);
			toggle.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + toggle.dataset.title);
			toggle.children[0].toggleAttribute('hidden', playing);
			toggle.children[1].toggleAttribute('hidden', !playing);
		}
		function play() {
			status.textContent = '';
			audio.play().catch((error) => {
				if (error.name !== 'AbortError')
					status.textContent = 'Audio couldn’t play. Try opening the audio file directly.';
			});
		}
		audio.addEventListener('play', () => {
			film?.pause();
			if (video?.querySelector('iframe')) video.replaceChildren(videoButton);
			reflectPlayback();
		});
		for (const event of ['pause', 'ended']) audio.addEventListener(event, reflectPlayback);
		for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked'])
			audio.addEventListener(event, sync);
		toggle.addEventListener('click', () => (audio.paused ? play() : audio.pause()));
		seek.addEventListener('input', () => {
			audio.currentTime = Number(seek.value);
			sync();
		});
		player.querySelectorAll('[data-jump]').forEach((button) => {
			button.addEventListener('click', () => {
				const target = Math.max(0, audio.currentTime + Number(button.dataset.jump));
				audio.currentTime = seek.disabled ? target : Math.min(target, Number(seek.max));
				sync();
			});
		});
		speed.addEventListener('click', () => {
			audio.playbackRate = rates[(rates.indexOf(audio.playbackRate) + 1) % rates.length];
			speed.textContent = audio.playbackRate + '×';
			speed.setAttribute('aria-label', 'Playback speed, ' + audio.playbackRate + ' times');
		});
		mute.addEventListener('click', () => {
			audio.muted = !audio.muted;
			mute.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
		});
		audio.addEventListener('error', () => {
			audio.controls = true;
			ui.hidden = true;
			status.textContent = 'Audio couldn’t load. Please try again later.';
		});
		sync();
		audio.controls = false;
		ui.hidden = false;
	}

	if (film || audio) {
		document.querySelectorAll('[data-chapter]').forEach((link) => {
			link.addEventListener('click', (event) => {
				if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
				event.preventDefault();
				const media = film && (!audio || !film.paused) ? film : audio;
				media.currentTime = Number(link.dataset.chapter);
				media.play().catch(() => {});
				const target =
					media === audio && !audio.controls ? player.querySelector('.pc-toggle') : media;
				target.focus();
			});
		});
	}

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
