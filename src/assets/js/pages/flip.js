(() => {
    const toss = document.getElementById('coin-toss');
    const coin = toss.querySelector('.coin');
    const label = document.getElementById('flip-label');
    const prompt = toss.querySelector('.coin-prompt');
    const history = document.querySelector('.coin-history');
    const share = document.getElementById('share-result');
    const feedback = document.getElementById('coin-feedback');
    const undo = document.getElementById('undo-reset');
    const status = document.getElementById('flip-status');
    const reset = document.getElementById('reset-stats');
    const key = 'coinFlipStats';
    const nativeShare = typeof navigator.share === 'function';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let heads = 0, tails = 0, result = '', previous;

    function restore() {
        try {
            const saved = JSON.parse(localStorage.getItem(key));
            if (!saved) return;
            const valid = n => Number.isSafeInteger(n) && n >= 0;
            if (valid(saved.headsCount) && valid(saved.tailsCount)) {
                heads = saved.headsCount;
                tails = saved.tailsCount;
            }
        } catch { /* Browser storage is optional. */ }
    }

    function save() {
        try {
            if (!heads && !tails) localStorage.removeItem(key);
            else localStorage.setItem(key, JSON.stringify({
                headsCount: heads, tailsCount: tails, flipCount: heads + tails
            }));
        } catch { /* Keep this session’s tally in memory. */ }
    }

    function count(id, value, total) {
        const cell = document.getElementById(id);
        cell.textContent = value.toLocaleString();
        const percent = document.createElement('small');
        percent.textContent = Math.round(value / total * 100) + '%';
        cell.append(percent);
    }

    function render() {
        const total = heads + tails;
        history.style.setProperty('--heads', (total ? heads / total * 100 : 50) + '%');
        history.hidden = !total;
        share.hidden = !result || (!nativeShare && !navigator.clipboard?.writeText);
        undo.hidden = !previous;
        coin.dataset.side = result === 'Tails' ? 'tails' : 'heads';
        prompt.textContent = result ? result + '!' : 'Heads or tails?';
        label.textContent = result ? 'Flip again' : 'Flip coin';
        if (!total) return;
        count('heads-count', heads, total);
        count('tails-count', tails, total);
        document.getElementById('flip-count').textContent = total.toLocaleString();
    }

    toss.addEventListener('click', async () => {
        if (toss.getAttribute('aria-disabled') === 'true') return;
        toss.setAttribute('aria-disabled', 'true');
        reset.disabled = share.disabled = true;
        feedback.textContent = '';
        previous = null;
        undo.hidden = true;
        const next = Math.random() < .5 ? 'Heads' : 'Tails';
        if (!reduce.matches && coin.animate) {
            const start = result === 'Tails' ? 180 : 0;
            const end = next === 'Tails' ? 900 : 720;
            const motion = coin.animate([
                { transform: 'translateY(0) rotateX(' + start + 'deg)' },
                { transform: 'translateY(-13%) rotateX(' + (start + end) / 2 + 'deg)' },
                { transform: 'translateY(0) rotateX(' + end + 'deg)' }
            ], { duration: 680, easing: 'ease-in-out' });
            try { await motion.finished; } catch { /* Still count an interrupted toss. */ }
        }
        result = next;
        if (result === 'Heads') heads++;
        else tails++;
        save();
        render();
        reset.disabled = share.disabled = false;
        toss.removeAttribute('aria-disabled');
        status.textContent = result + '. Flip ' + (heads + tails) + '.';
    });

    share.querySelector(nativeShare ? 'svg:last-of-type' : 'svg:first-of-type').remove();
    if (!nativeShare) share.querySelector('span').textContent = 'Copy result';
    share.addEventListener('click', async () => {
        const text = `I flipped ${result.toLowerCase()}! ${heads} heads, ${tails} tails. https://www.coffeeandfun.com/flip/`;
        try {
            if (nativeShare) await navigator.share({ title: 'Coin flip', text });
            else {
                await navigator.clipboard.writeText(text);
                feedback.textContent = 'Result copied.';
            }
        } catch (error) {
            if (error.name !== 'AbortError') feedback.textContent = text;
        }
    });

    reset.addEventListener('click', () => {
        if (toss.hasAttribute('aria-disabled')) return;
        previous = { heads, tails, result };
        heads = tails = 0;
        result = '';
        status.textContent = '';
        feedback.textContent = 'Tally cleared.';
        save();
        render();
        undo.focus();
    });
    undo.addEventListener('click', () => {
        ({ heads, tails, result } = previous);
        previous = null;
        feedback.textContent = 'Tally restored. ' + (heads + tails) + ' flips.';
        save();
        render();
        toss.focus();
    });
    restore();
    render();
    toss.disabled = false;
})();
