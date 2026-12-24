(function () {
    'use strict';

    var input = document.getElementById('code-search');
    var countEl = document.getElementById('result-count');
    var clearBtn = document.getElementById('clear-search');
    var clearBtn2 = document.getElementById('clear-search-2');
    var chipbar = document.getElementById('chipbar');
    var lettersNav = document.getElementById('letters');
    var noResults = document.getElementById('no-results');
    var noResultsQ = document.getElementById('no-results-q');
    var announceEl = document.getElementById('announce');
    var catalog = document.getElementById('catalog');

    // Only create controls for the current batch, including when searching.
    const groups = JSON.parse(document.getElementById('genres').textContent);
    const entries = groups.flatMap(group => group.items.map(item => ({
        ...item, letter: group.slug, search: (item.name + ' ' + item.id).toLowerCase()
    })));
    // Start with a mix of genres. Letter browsing and search still use the full alphabetical catalog.
    const featured = ['1365', '869', '3903', '1492', '2477', '2653', '3890', '4366', '83', '3488'];
    const picks = featured.map(id => entries.find(item => item.id === id)).filter(Boolean);
    const opening = picks.concat(entries.filter(item => !featured.includes(item.id)));
    const list = document.getElementById('results');
    const quickPick = document.getElementById('quick-pick');
    const title = document.getElementById('list-title');
    const more = document.getElementById('more');
    const surprise = document.getElementById('surprise');
    let selectionPool;
    let debounceTimer = null;
    const batchSize = 20;
    let matches = entries;

    function showBatch(moveFocus) {
        const start = list.childElementCount;
        const batch = document.createDocumentFragment();
        for (const item of matches.slice(start, start + batchSize)) {
            const row = document.createElement('li');
            const link = document.createElement('a');
            link.href = 'https://www.netflix.com/browse/genre/' + item.id;
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = item.name;
            link.setAttribute('aria-label', item.name + ' (opens Netflix in a new tab)');
            const code = document.createElement('code');
            code.textContent = item.id;
            const copy = document.createElement('button');
            copy.type = 'button';
            copy.className = 'copy';
            copy.textContent = 'Copy link';
            copy.setAttribute('aria-label', 'Copy link for ' + item.name);
            row.append(link, code, copy);
            batch.append(row);
        }
        list.append(batch);
        const left = matches.length - list.childElementCount;
        more.hidden = left === 0;
        more.textContent = 'Show ' + Math.min(left, batchSize) + ' more';
        countEl.textContent = matches.length ? 'Showing ' + list.childElementCount + ' of ' +
            matches.length.toLocaleString('en-US') + (matches.length === 1 ? ' category' : ' categories') : 'No matching categories';
        if (moveFocus) list.children[start]?.querySelector('a').focus();
    }

    function applyFilter(rawQuery, letter = '') {
        const query = rawQuery.trim().toLowerCase();
        const words = query.split(/\s+/);
        matches = !query && !letter ? opening : entries.filter(item => (!letter || item.letter === letter) &&
            words.every(word => item.search.includes(word)));
        if (/^\d+$/.test(query)) {
            matches.sort((a, b) => Number(String(b.id) === query) - Number(String(a.id) === query));
        }
        selectionPool = matches;
        surprise.hidden = matches.length < 2;
        const filtering = Boolean(query || letter);
        catalog.classList.remove('picked');
        chipbar.hidden = false;
        quickPick.value = [...quickPick.options].some(option => option.value === query) ? query : '';
        lettersNav.querySelectorAll('a').forEach(a => {
            if (a.hash === '#sec-' + letter) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
        clearBtn.hidden = !filtering;
        clearBtn.textContent = letter ? 'Show all' : 'Clear search';
        noResults.hidden = matches.length !== 0;
        noResultsQ.textContent = rawQuery.trim();
        title.textContent = letter ? 'Starting with ' + letter : query ? 'Search results' : 'All categories';
        catalog.hidden = !matches.length;
        list.replaceChildren();
        showBatch(false);
    }

    function readLetter() {
        const slug = location.hash.slice(5);
        const group = groups.find(entry => '#sec-' + entry.slug === location.hash);
        clearTimeout(debounceTimer);
        debounceTimer = null;
        input.value = '';
        applyFilter('', group ? slug : '');
        if (group) title.focus();
    }

    function resetLetter() {
        if (location.hash.startsWith('#sec-')) history.replaceState(null, '', location.pathname + location.search);
    }

    more.addEventListener('click', () => showBatch(true));
    // Keep the original results available for another pick, even after replacing the list.
    surprise.addEventListener('click', () => {
        if (debounceTimer) {
            clearTimeout(debounceTimer);
            applyFilter(input.value);
            debounceTimer = null;
        }
        if (selectionPool.length < 2) return;
        const pick = selectionPool[Math.floor(Math.random() * selectionPool.length)];
        matches = [pick];
        catalog.classList.add('picked');
        clearBtn.hidden = false;
        clearBtn.textContent = 'Show all results';
        title.textContent = 'Tonight’s pick';
        list.replaceChildren();
        showBatch(false);
        countEl.textContent = 'One pick from ' + selectionPool.length.toLocaleString('en-US') + ' categories';
        announce('Try ' + pick.name + '.');
        list.querySelector('a').focus();
    });
    window.addEventListener('hashchange', (event) => {
        if (location.hash.startsWith('#sec-') || new URL(event.oldURL).hash.startsWith('#sec-')) readLetter();
    });
    readLetter();

    input.addEventListener('input', function () {
        resetLetter();
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () { debounceTimer = null; applyFilter(input.value); }, 120);
    });

    /* Escape clears the search from inside the field. */
    input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
            if (debounceTimer) {
                clearTimeout(debounceTimer);
                debounceTimer = null;
                applyFilter(input.value);
            }
            list.querySelector('a')?.focus();
        }
        if (e.key === 'Escape' && input.value) {
            input.value = '';
            applyFilter('');
        }
    });

    function clearSearch() {
        resetLetter();
        clearTimeout(debounceTimer);
        debounceTimer = null;
        input.value = '';
        applyFilter('');
        input.focus();
    }
    clearBtn.addEventListener('click', () => {
        if (matches === selectionPool) return clearSearch();
        if (location.hash.startsWith('#sec-')) return readLetter();
        applyFilter(input.value);
        input.focus();
    });
    clearBtn2.addEventListener('click', clearSearch);

    quickPick.addEventListener('change', () => {
        resetLetter();
        clearTimeout(debounceTimer);
        debounceTimer = null;
        input.value = quickPick.value;
        applyFilter(input.value);
    });

    /* Ctrl+K / Cmd+K focuses the search from anywhere. */
    document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
            e.preventDefault();
            input.focus();
            input.select();
        }
    });

    /* Copy links, one delegated handler for all 1,900+ buttons. */
    function announce(msg) {
        announceEl.textContent = '';
        setTimeout(function () { announceEl.textContent = msg; }, 30);
    }

    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        const previous = document.activeElement;
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        previous?.focus({ preventScroll: true });
        return ok;
    }

    function flashButton(btn, label, cls, message) {
        btn.textContent = label;
        btn.classList.add(cls);
        announce(message);
        clearTimeout(btn._copyTimer);
        btn._copyTimer = setTimeout(function () {
            btn.textContent = 'Copy link';
            btn.classList.remove('done', 'failed');
        }, 1800);
    }

    catalog.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button.copy') : null;
        if (!btn) return;
        var li = btn.closest('li');
        var link = li && li.querySelector('a');
        if (!link) return;
        var url = link.href;
        var name = link.textContent;

        function done(ok) {
            if (ok) {
                flashButton(btn, 'Copied ✓', 'done', 'Link for ' + name + ' copied to your clipboard.');
            } else {
                flashButton(btn, 'Copy failed', 'failed', 'Copying didn’t work, you can open the link and copy the address instead.');
            }
        }

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(
                function () { done(true); },
                function () { done(fallbackCopy(url)); }
            );
        } else {
            done(fallbackCopy(url));
        }
    });

})();
