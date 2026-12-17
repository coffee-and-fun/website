const { createApp } = Vue;

createApp({
    data() {
        return {
            rotation: 0,
            result: '',
            flipCount: 0,
            headsCount: 0,
            tailsCount: 0,
            isFlipping: false
        };
    },

    computed: {
        canShare() {
            return navigator.share !== undefined || navigator.clipboard;
        },

        headsPercentage() {
            if (this.flipCount === 0) return 0;
            return Math.round((this.headsCount / this.flipCount) * 100);
        },

        tailsPercentage() {
            if (this.flipCount === 0) return 0;
            return Math.round((this.tailsCount / this.flipCount) * 100);
        }
    },

    methods: {
        flip() {
            if (this.isFlipping) return;

            this.isFlipping = true;
            this.result = '';

            // Add haptic feedback on mobile
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }

            // Random number of rotations (3-6 half turns)
            const flips = Math.floor(Math.random() * 4) + 3;
            this.rotation += flips * 180;
            if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.finishFlip();
        },

        onTransitionEnd(event) {
            if (event.propertyName === 'transform') this.finishFlip();
        },

        finishFlip() {
            if (this.isFlipping) {
                const isHeads = (this.rotation / 180) % 2 === 0;
                this.result = isHeads ? 'Heads!' : 'Tails!';

                // Update statistics
                this.flipCount++;
                if (isHeads) {
                    this.headsCount++;
                } else {
                    this.tailsCount++;
                }

                this.isFlipping = false;

                // Save stats to localStorage
                this.saveStats();

                // Optional: trigger confetti if available
                if (typeof launchConfetti === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    launchConfetti();
                }
            }
        },

        async shareResult() {
            const text = `I flipped a coin and got ${this.result}\n\n` +
                        `Stats: ${this.headsCount} heads, ${this.tailsCount} tails (${this.flipCount} total)\n\n` +
                        `Try it yourself at https://www.coffeeandfun.com/flip/`;

            try {
                if (navigator.share) {
                    await navigator.share({
                        title: 'Coin Flip Result',
                        text: text
                    });
                } else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(text);
                    alert('Result copied to clipboard!');
                }
            } catch (err) {
                console.error('Share failed:', err);
            }
        },

        resetStats() {
            this.flipCount = 0;
            this.headsCount = 0;
            this.tailsCount = 0;
            this.result = '';
            try { localStorage.removeItem('coinFlipStats'); } catch { /* Storage disabled. */ }
        },

        saveStats() {
            const stats = {
                flipCount: this.flipCount,
                headsCount: this.headsCount,
                tailsCount: this.tailsCount
            };
            try { localStorage.setItem('coinFlipStats', JSON.stringify(stats)); } catch { /* Keep this session’s counts. */ }
        },

        loadStats() {
            try {
                const saved = localStorage.getItem('coinFlipStats');
                if (saved) {
                    const stats = JSON.parse(saved);
                    this.flipCount = stats.flipCount || 0;
                    this.headsCount = stats.headsCount || 0;
                    this.tailsCount = stats.tailsCount || 0;
                }
            } catch (err) {
                console.error('Failed to load stats:', err);
            }
        }
    },

    mounted() {
        // Load saved statistics
        this.loadStats();
    }
}).mount('#main-content');
