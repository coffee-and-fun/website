// The builder only assembles text. The user reviews it and runs it separately on X.
const { createApp } = Vue;

function defaults() {
	return {
		targets: { retweets: true, likes: false, tweets: false },
		maxCycles: 20,
		requestCap: 50,
		pauseMinutes: 15
	};
}

createApp({
	data() {
		return {
			...defaults(),
			dark: document.documentElement.dataset.scheme === 'dark',
			copied: false,
			announcement: ''
		};
	},

	mounted() {
		this.applyTheme();
		this.openLinkedGuide();
		window.addEventListener('hashchange', this.openLinkedGuide);
	},

	beforeUnmount() {
		window.removeEventListener('hashchange', this.openLinkedGuide);
		clearTimeout(this.feedbackTimer);
	},

	computed: {
		invalidSettings() {
			const outside = (n, min, max) => !Number.isInteger(n) || n < min || n > max;
			return outside(this.maxCycles, 1, 200) || outside(this.requestCap, 5, 200) || outside(this.pauseMinutes, 1, 60);
		},

		mixed() {
			return this.targets.likes && (this.targets.retweets || this.targets.tweets);
		},

		destination() {
			if (this.mixed) return 'your X profile and then your Likes tab';
			return this.targets.likes ? 'your Likes tab on X' : 'your X profile';
		},

		estimate() {
			const actions = this.maxCycles * 8;
			const pauses = Math.floor((actions - 1) / this.requestCap);
			const minutes = Math.ceil((actions * 0.9 + this.maxCycles) / 60) + pauses * this.pauseMinutes;
			return { actions, pauses, minutes };
		},

		// Color the preview using plain text nodes. Copy always uses the original source.
		preview() {
			return this.script.split(/(^[ \t]*\/\/[^\n]*|\b(?:true|false|\d+|const|let|async|function|return|await|if|for|while)\b)/m).map((text, i) => {
				let type = '';
				if (i % 2) {
					if (text.trimStart().startsWith('//')) type = 'comment';
					else if (/^(true|false|\d+)$/.test(text)) type = 'value';
					else type = 'keyword';
				}
				return { type, text };
			});
		},

		script() {
			const t = this.targets;
			if (this.invalidSettings || !(t.retweets || t.likes || t.tweets)) return '';
			const labels = [t.retweets && 'reposts', t.likes && 'likes', t.tweets && 'your tweets'].filter(Boolean);
			return `// Tweet Cleanup by Coffee & Fun
// Remove: ${labels.join(', ')}
// Run on ${this.destination}.

(async function cleanUpTwitter() {
	const DO_RETWEETS = ${t.retweets};
	const DO_LIKES = ${t.likes};
	const DO_TWEETS = ${t.tweets};

	const maxCycles = ${this.maxCycles};
	const requestCap = ${this.requestCap};
	const pauseMinutes = ${this.pauseMinutes};

	// Only act on your own profile or Likes tab.
	const start = location.href;
	const profile = document.querySelector('[data-testid="AppTabBar_Profile_Link"]')?.pathname;
	const path = location.pathname.replace(/\\/$/, '');
	const onLikes = path === profile + '/likes';
	if (location.origin !== 'https://x.com' || !profile ||
		!(onLikes ? DO_LIKES : path === profile && (DO_RETWEETS || DO_TWEETS))) {
		console.warn('Open ${this.destination} first.');
		return;
	}

	const actions = onLikes ? 'Remove likes' : [
		DO_RETWEETS && 'Undo reposts',
		DO_TWEETS && 'Permanently delete your tweets'
	].filter(Boolean).join(' and ');
	if (!window.confirm(actions + ' on ' + path + '? Refresh to stop.')) return;

	const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
	let count = 0;
	let batch = 0;

	async function waitForElement(selector) {
		for (let i = 0; i < 50 && location.href === start; i++) {
			const element = document.querySelector(selector);
			if (element) return element;
			await delay(100);
		}
		throw new Error('Stopped. Could not verify the next step on X.');
	}

	async function sweep(selector, action) {
		for (const button of document.querySelectorAll(selector)) {
			if (location.href !== start) return;
			if (!button.isConnected) continue;
			if (batch >= requestCap) {
				console.log('Pausing for ' + pauseMinutes + ' minutes.');
				await delay(pauseMinutes * 60000);
				batch = 0;
				if (location.href !== start) return;
				if (!button.isConnected) continue;
			}
			button.click();
			if (action === 'repost') {
				const undo = await waitForElement('[data-testid="unretweetConfirm"]');
				undo.click();
			}
			if (action === 'tweet') {
				const item = await waitForElement('[data-testid="Dropdown"] [role="menuitem"]');
				if (!/^delete$/i.test(item.textContent.trim())) {
					document.body.click();
					continue;
				}
				item.click();
				const confirm = await waitForElement('[data-testid="confirmationSheetConfirm"]');
				if (!/^delete$/i.test(confirm.textContent.trim())) {
					throw new Error('Stopped. Unexpected confirmation on X.');
				}
				confirm.click();
			}
			count++;
			batch++;
			await delay(900);
		}
	}

	console.log('Refresh the page to stop.');
	for (let i = 0; i < maxCycles && location.href === start; i++) {
		if (onLikes) {
			await sweep('[data-testid="unlike"]', 'like');
		} else {
			if (DO_RETWEETS) await sweep('[data-testid="unretweet"]', 'repost');
			if (DO_TWEETS) await sweep('[data-testid="caret"]', 'tweet');
		}
		if (location.href !== start) return;
		console.log('Pass ' + (i + 1) + ' of ' + maxCycles + '. Actions attempted: ' + count);
		window.scrollBy(0, 2000);
		await delay(1000);
	}
	console.log('Finished. Check your profile to verify the changes.');
})();`;
		}
	},

	watch: {
		script() {
			this.clearFeedback();
			if (this.$refs.scriptPre) this.$refs.scriptPre.scrollTop = 0;
		}
	},

	methods: {
		openLinkedGuide() {
			// Older links pointed directly to the inline guide or its warning.
			if (['#steps-heading', '#warn-heading'].includes(window.location.hash)) this.$refs.guide.showModal();
		},

		applyTheme() {
			document.documentElement.dataset.scheme = this.dark ? 'dark' : 'light';
			document.querySelector('meta[name="theme-color"]').content = this.dark ? '#132c35' : '#b5ead5';
		},

		toggleDark() {
			this.dark = !this.dark;
			this.applyTheme();
			try { localStorage.setItem('cf-scheme', document.documentElement.dataset.scheme); } catch { /* session only */ }
		},

		clearFeedback() {
			clearTimeout(this.feedbackTimer);
			this.copied = false;
			this.announcement = '';
		},

		async copyScript() {
			const source = this.script;
			if (!source) return;
			this.clearFeedback();
			try {
				await navigator.clipboard.writeText(source);
				if (source !== this.script) return;
				this.copied = true;
				this.announcement = 'Copied. Choose “How to run” for the next steps.';
				this.feedbackTimer = setTimeout(() => this.clearFeedback(), 4000);
			} catch {
				if (source !== this.script) return;
				const pre = this.$refs.scriptPre;
				pre.focus();
				window.getSelection()?.selectAllChildren(pre);
				this.announcement = 'Copy failed. Use Ctrl+C or ⌘+C to copy the selected script.';
			}
		},

		async reset() {
			Object.assign(this, defaults());
			await this.$nextTick();
			this.clearFeedback();
			this.announcement = 'Reset to reposts only and the default settings.';
			this.feedbackTimer = setTimeout(() => this.clearFeedback(), 3000);
		}
	}
}).mount('#cleanup');
