const { createApp } = Vue;

const EMOJI_DATA = JSON.parse(document.getElementById('emoji-data').textContent)
    .map(([codes, char, name, group, subgroup]) => ({codes, char, name, group, subgroup}));
// Precompute the search haystack once, then freeze, frozen objects are
// skipped by Vue's reactivity, which keeps a 5,000-item list snappy.
for (let i = 0; i < EMOJI_DATA.length; i++) {
    const e = EMOJI_DATA[i];
    e.q = (e.name + ' ' + e.char + ' ' + e.group + ' ' + (e.subgroup || '')).toLowerCase();
    Object.freeze(e);
}
Object.freeze(EMOJI_DATA);

// Most-copied emoji, by Unicode code point.
const TRENDING = ['1F602', '2764', '1F60D', '1F923', '1F44D', '1F618',
                  '1F970', '1F525', '1F4AF', '1F389', '1F440', '2728'];

const GROUP_META = {
    all: { icon: '\u{1F31F}', label: 'All' },
    'Smileys & Emotion': { icon: '\u{1F600}', label: 'Smileys' },
    'People & Body': { icon: '\u{1F44B}', label: 'People' },
    'Animals & Nature': { icon: '\u{1F43B}', label: 'Animals & nature' },
    'Food & Drink': { icon: '\u{1F355}', label: 'Food & drink' },
    'Travel & Places': { icon: '✈️', label: 'Travel & places' },
    Activities: { icon: '⚽', label: 'Activities' },
    Objects: { icon: '\u{1F4A1}', label: 'Objects' },
    Symbols: { icon: '❤️', label: 'Symbols' },
    Flags: { icon: '\u{1F3C1}', label: 'Flags' },
    Component: { icon: '\u{1F590}️', label: 'Skin tones & hair' }
};

const RECENT_KEY = 'recentEmojis';
const PAGE_SIZE = 120;

// Visible toast wording rotates for fun; the aria-live announcement
// stays consistent ("Copied {name} to clipboard.") so screen-reader
// users always get the same reliable feedback.
const COPY_PHRASES = ['Copied ✓', 'Snagged ✓', 'Yours ✓', 'In the clipboard ✓'];

createApp({
    data() {
        return {
            allEmojis: EMOJI_DATA,
            prize: EMOJI_DATA.find(e => e.codes === '1F60E') || EMOJI_DATA[0],
            searchQuery: '',
            appliedQuery: '',
            selectedGroup: 'all',
            showNames: false,
            displayLimit: PAGE_SIZE,
            gridIndex: 0,
            recentEmojis: [],
            showRecent: false,
            announcement: '',
            toastVisible: false,
            toastChar: '',
            toastPhrase: '',
            phraseIndex: 0,
            toastTimer: null,
            searchTimer: null,
            kbdHint: /Mac|iPhone|iPad|iPod/.test(navigator.platform || '') ? '⌘K' : 'Ctrl K'
        };
    },
    watch: {
        searchQuery() {
            if (this.searchTimer) clearTimeout(this.searchTimer);
            this.searchTimer = setTimeout(() => this.applySearch(), 250);
        }
    },
    computed: {
        availableGroups() {
            // Data order is Unicode's standard category order; the
            // building-block "Component" group goes last.
            const seen = [];
            for (const e of this.allEmojis) {
                if (e.group && !seen.includes(e.group)) seen.push(e.group);
            }
            const rest = seen.filter(g => g !== 'Component');
            if (seen.includes('Component')) rest.push('Component');
            return ['all'].concat(rest);
        },
        filteredEmojis() {
            const q = this.appliedQuery.toLowerCase();
            if (q) {
                const words = q.split(/\s+/).filter(Boolean);
                const list = this.allEmojis.filter(e => words.every(w => {
                    const code = /^(?:u\+)?([0-9a-f]{4,6})$/.exec(w);
                    return e.q.includes(w) || (code && e.codes.split(' ').includes(code[1].toUpperCase()));
                }));
                // Best name matches first: exact, then starts-with, then contains.
                list.sort((a, b) => {
                    if ((a.char === q) !== (b.char === q)) return a.char === q ? -1 : 1;
                    const an = a.name.toLowerCase();
                    const bn = b.name.toLowerCase();
                    if ((an === q) !== (bn === q)) return an === q ? -1 : 1;
                    if (an.startsWith(q) !== bn.startsWith(q)) return an.startsWith(q) ? -1 : 1;
                    if (an.includes(q) !== bn.includes(q)) return an.includes(q) ? -1 : 1;
                    return 0;
                });
                return list;
            }
            if (this.selectedGroup !== 'all') {
                return this.allEmojis.filter(e => e.group === this.selectedGroup);
            }
            return this.allEmojis;
        },
        displayedEmojis() {
            return this.filteredEmojis.slice(0, this.displayLimit);
        },
        trendingEmojis() {
            return this.allEmojis.filter(e => TRENDING.includes(e.codes)).slice(0, 12);
        },
        remainingCount() {
            return Math.max(0, this.filteredEmojis.length - this.displayedEmojis.length);
        },
        browseHeading() {
            if (this.appliedQuery) return 'Search results';
            if (this.selectedGroup === 'all') return 'All emoji';
            return this.catLabel(this.selectedGroup);
        },
        countLine() {
            const total = this.filteredEmojis.length;
            if (total === 0) return '';
            const shown = this.displayedEmojis.length;
            let line = shown < total
                ? 'Showing ' + shown.toLocaleString() + ' of ' + total.toLocaleString() + ' emoji'
                : total.toLocaleString() + ' emoji';
            if (this.appliedQuery) line += ' for “' + this.appliedQuery + '”';
            return line;
        }
    },
    mounted() {
        this.loadRecent();

        // Restore a shared/bookmarked search from the address bar.
        const params = new URLSearchParams(window.location.search);
        const q = (params.get('q') || '').trim();
        if (q) {
            this.searchQuery = q;
            if (this.searchTimer) clearTimeout(this.searchTimer);
            this.appliedQuery = q;
        }

        this.keyHandler = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                this.$refs.searchInput.focus();
            }
        };
        document.addEventListener('keydown', this.keyHandler);
    },
    beforeUnmount() {
        document.removeEventListener('keydown', this.keyHandler);
    },
    methods: {
        catLabel(g) {
            return GROUP_META[g] ? GROUP_META[g].label : g;
        },
        catIcon(g) {
            return GROUP_META[g] ? GROUP_META[g].icon : '\u{1F4C1}';
        },
        announce(msg) {
            this.announcement = '';
            this.$nextTick(() => { this.announcement = msg; });
        },
        applySearch() {
            const q = this.searchQuery.trim();
            if (q === this.appliedQuery) return;
            this.appliedQuery = q;
            this.gridIndex = 0;
            this.displayLimit = PAGE_SIZE;
            this.syncUrl();
            if (q) {
                const n = this.filteredEmojis.length;
                this.announce(n === 0
                    ? 'No emoji match ' + q + '.'
                    : n.toLocaleString() + ' emoji found for ' + q + '.');
            } else {
                this.announce('Search cleared. Showing ' + this.browseHeading + '.');
            }
        },
        syncUrl() {
            const url = new URL(window.location);
            if (this.appliedQuery) {
                url.searchParams.set('q', this.appliedQuery);
            } else {
                url.searchParams.delete('q');
            }
            window.history.replaceState({}, '', url);
        },
        clearSearch() {
            if (this.searchTimer) clearTimeout(this.searchTimer);
            this.searchQuery = '';
            this.applySearch();
            this.$refs.searchInput.focus();
        },
        setGroup(g) {
            this.selectedGroup = g;
            this.gridIndex = 0;
            this.displayLimit = PAGE_SIZE;
            this.announce(this.catLabel(g) + ', ' + this.filteredEmojis.length.toLocaleString() + ' emoji.');
        },
        navigateGrid(event) {
            if (event.altKey || event.metaKey || event.ctrlKey) return;
            const grid = this.$refs.grid;
            const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
            const i = this.gridIndex;
            const last = grid.children.length - 1;
            const position = {
                ArrowLeft: i - 1, ArrowRight: i + 1,
                ArrowUp: i - columns, ArrowDown: i + columns,
                Home: 0, End: last
            }[event.key];
            if (position == null) return;
            event.preventDefault();
            grid.children[Math.min(last, Math.max(0, position))].focus();
        },
        loadMore() {
            const firstNew = this.displayedEmojis.length;
            this.displayLimit += PAGE_SIZE;
            this.announce('Now showing ' + this.displayedEmojis.length.toLocaleString()
                + ' of ' + this.filteredEmojis.length.toLocaleString() + ' emoji.');
            this.$nextTick(() => this.$refs.grid.children[firstNew]?.focus());
        },
        inspect(emoji) {
            if (!this.toastVisible) this.prize = emoji;
        },
        copyFirst() {
            if (this.searchTimer) clearTimeout(this.searchTimer);
            this.applySearch();
            const first = this.filteredEmojis[0];
            if (this.appliedQuery && first) this.copyEmoji(first);
        },
        async copyEmoji(emoji) {
            let ok = false;
            try {
                await Promise.race([
                    navigator.clipboard.writeText(emoji.char),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500))
                ]);
                ok = true;
            } catch {
                ok = this.fallbackCopy(emoji.char);
            }
            if (ok) {
                this.showToast(emoji);
                this.addToRecent(emoji);
                this.announce('Copied ' + emoji.name + ' to clipboard.');
            } else {
                this.showToast(emoji, 'Copy failed');
                this.announce('Sorry, copying didn’t work in this browser.');
            }
        },
        fallbackCopy(text) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            const previous = document.activeElement;
            ta.focus();
            ta.select();
            let ok = false;
            try { ok = document.execCommand('copy'); } catch { ok = false; }
            document.body.removeChild(ta);
            previous?.focus({ preventScroll: true });
            return ok;
        },
        showToast(emoji, error) {
            this.prize = emoji;
            this.toastChar = emoji.char;
            this.toastPhrase = error || COPY_PHRASES[this.phraseIndex % COPY_PHRASES.length];
            this.phraseIndex++;
            this.toastVisible = true;
            if (this.toastTimer) clearTimeout(this.toastTimer);
            this.toastTimer = setTimeout(() => { this.toastVisible = false; }, 1800);
        },
        surpriseMe() {
            // Random pick from the full set; copyEmoji handles the toast,
            // the recents list, and the live-region announcement.
            const pick = this.allEmojis[Math.floor(Math.random() * this.allEmojis.length)];
            this.copyEmoji(pick);
        },
        addToRecent(emoji) {
            const entry = {
                codes: emoji.codes, char: emoji.char, name: emoji.name,
                group: emoji.group, subgroup: emoji.subgroup
            };
            this.recentEmojis = [entry]
                .concat(this.recentEmojis.filter(e => e.codes !== emoji.codes))
                .slice(0, 12);
            this.saveRecent();
        },
        loadRecent() {
            try {
                const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
                if (Array.isArray(saved)) {
                    this.recentEmojis = saved
                        .filter(e => e && e.codes && e.char && e.name)
                        .slice(0, 12);
                }
            } catch {
                this.recentEmojis = [];
            }
        },
        saveRecent() {
            try {
                localStorage.setItem(RECENT_KEY, JSON.stringify(this.recentEmojis));
            } catch { /* private mode, recents just won't persist */ }
        },
        clearRecent() {
            this.recentEmojis = [];
            this.saveRecent();
            this.$refs.recentButton.focus();
            this.announce('Recently used list cleared.');
        }
    }
}).mount('#main-content');
