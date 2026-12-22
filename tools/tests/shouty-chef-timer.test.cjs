const test = require('node:test');
const assert = require('node:assert/strict');
const chef = require('../../src/assets/js/pages/shouty-chef-timer.js');

const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../..');

test('each caption has a distinct, local MP3', () => {
    assert.equal(chef.SHOUTS.length, 6);
    assert.equal(new Set(chef.SHOUTS.map(c => c.file)).size, chef.SHOUTS.length);
    assert.equal(new Set(chef.SHOUTS.map(c => c.line)).size, chef.SHOUTS.length);
    for (const clip of chef.SHOUTS) {
        assert.ok(clip.line.trim() && clip.line.length < 50);
        const url = chef.clipUrl(clip);
        assert.match(url, /^\/assets\/sounds\/shouty-chef\/[a-z-]+\.mp3$/);
        assert.ok(fs.statSync(path.join(root, 'src', url)).size > 1000, url);
    }
});

test('hotter settings shorten the pause and increase the volume', () => {
    const { mild, hot, inferno } = chef.HEAT;
    assert.ok(mild.gap > hot.gap && hot.gap > inferno.gap && inferno.gap > 0);
    assert.ok(0 < mild.volume && mild.volume < hot.volume && hot.volume < inferno.volume && inferno.volume <= 1);
});

test('the portrait stays still and the clip credit is visible outside help', () => {
    const page = fs.readFileSync(path.join(root, 'src/pages/shouty-chef-timer.liquid'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'src/assets/css/pages/shouty-chef-timer.css'), 'utf8');
    const script = fs.readFileSync(path.join(root, 'src/assets/js/pages/shouty-chef-timer.js'), 'utf8');
    assert.match(page, /class="sc-chef" src="\/assets\/images\/apps\/gordon-ramsay.webp"/);
    assert.doesNotMatch(css, /\.sc-chef\s*\{[^}]*animation/);
    assert.doesNotMatch(page, /<(video|iframe)\b/);
    assert.match(page, /<footer>[\s\S]*Unofficial fan project[\s\S]*Hell’s Kitchen[\s\S]*Kitchen Nightmares/);
    assert.doesNotMatch(script, /speechSynthesis|SpeechSynthesisUtterance|XMLHttpRequest|sendBeacon|WebSocket|EventSource/);
});

test('no clip repeats until the whole pile is used, even across a reshuffle', () => {
    let seed = 3;
    const deal = chef.createBag(() => (seed = seed * 16807 % 2147483647) / 2147483647);
    const lines = chef.SHOUTS;
    let last = '';
    for (let round = 0; round < 40; round++) {
        const seen = new Set();
        for (let i = 0; i < lines.length; i++) {
            const line = deal('chef', lines);
            assert.notEqual(line, last);
            last = line;
            seen.add(line);
        }
        assert.equal(seen.size, lines.length);
    }
});

test('custom minutes stay in range and long rounds show hours', () => {
    assert.deepEqual([chef.clampMinutes('', 20), chef.clampMinutes('0', 20), chef.clampMinutes('999', 20), chef.clampMinutes('7.4', 20)], [20, 1, 180, 7]);
    assert.deepEqual([chef.formatTime(900), chef.formatTime(0.2), chef.formatTime(3661), chef.formatTime(-4)], ['15:00', '00:01', '1:01:01', '00:00']);
});

// Exercise the browser entry point with a controllable clock and Web Audio sources.
function timer() {
    const elements = new Map(), requests = [], played = [];
    let beat, now = 0;
    function element(id) {
        if (!elements.has(id)) elements.set(id, {
            dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} },
            getBoundingClientRect: () => ({ top: 0 }), appendChild() {}, focus() {}, setAttribute() {},
            addEventListener(type, listener) { this[type] = listener; }
        });
        return elements.get(id);
    }
    class AudioContext {
        state = 'running';
        currentTime = 0;
        sampleRate = 24000;
        createDynamicsCompressor() { return { connect() {} }; }
        createGain() { return { connect() {}, gain: {} }; }
        createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
        decodeAudioData(bytes) { return { bytes, duration: 2 }; }
        createBufferSource() {
            return {
                connect() {}, disconnect() {},
                start() { played.push(this); },
                stop() { this.stopped = true; }
            };
        }
    }
    class Clock extends Date { static now() { return now; } }
    const context = {
        document: {
            getElementById: element, documentElement: element('html'), querySelectorAll: () => [],
            createElementNS: () => element(Symbol()), querySelector: element, addEventListener() {}
        },
        window: { AudioContext, addEventListener() {} }, navigator: {}, Date: Clock,
        localStorage: { getItem: () => JSON.stringify({ minutes: 1, noise: false, task: 'my draft' }), setItem() {} },
        setInterval(fn) { beat = fn; return 1; }, clearInterval() { beat = null; },
        setTimeout() {}, clearTimeout() {},
        fetch(url, options) {
            assert.equal(options.mode, 'same-origin');
            requests.push(url);
            return Promise.resolve({ ok: true, arrayBuffer: () => fs.readFileSync(path.join(root, 'src', url)) });
        }
    };
    require('node:vm').runInNewContext(fs.readFileSync(path.join(root, 'src/assets/js/pages/shouty-chef-timer.js'), 'utf8'), context);
    return { element, requests, played, context, click: id => element('sc-' + id).click(), advance(ms) { now += ms; beat(); } };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('only local audio loads, the captions follow playback and answering stops the clip', async () => {
    const { element, requests, played, click, advance } = timer();
    assert.equal(requests.length, 0);
    click('main');
    await settle();
    assert.deepEqual(requests, chef.SHOUTS.map(chef.clipUrl));
    assert.equal(played.length, 0);
    assert.equal(element('sc-reminder').textContent, 'my draft');
    advance(60000);
    await settle();
    assert.equal(element('sc-main-label').textContent, 'Yes, Chef!');
    for (let i = 0; i < 3; i++) {
        const clip = chef.SHOUTS.find(c => c.line === element('sc-line').textContent);
        assert.deepEqual(played[i].buffer.bytes, fs.readFileSync(path.join(root, 'src', chef.clipUrl(clip))));
        advance(10000);
        assert.equal(played.length, i + 1);
        if (i === 2) break;
        played[i].onended();
        advance(250);
        advance(chef.HEAT.hot.gap);
        await settle();
    }
    click('main');
    assert.equal(played[2].stopped, true);
    assert.equal(element('sc-round').textContent, 'Round 2');
    advance(60000);
    await settle();
    click('finish');
    assert.equal(played[3].stopped, true);
    assert.equal(element('shouty-chef').dataset.state, 'done');
});

test('a mute or timer start cancels pending previews, and a failed clip leaves the timer usable', async () => {
    const { played, click } = timer();
    click('sample');
    click('voice');
    await settle();
    assert.equal(played.length, 0);
    click('voice');
    click('sample');
    click('main');
    await settle();
    assert.equal(played.length, 0);
    click('finish');
    const offline = timer();
    offline.context.fetch = () => Promise.reject(new Error('offline'));
    offline.click('main');
    offline.advance(60000);
    await settle();
    assert.equal(offline.element('sc-audio-note').hidden, false);
    assert.ok(offline.element('sc-line').textContent);
    offline.click('main');
    assert.equal(offline.element('sc-audio-note').hidden, true);
    assert.equal(offline.element('sc-round').textContent, 'Round 2');
});
