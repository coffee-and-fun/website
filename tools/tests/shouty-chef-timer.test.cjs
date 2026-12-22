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

/* ---------- own shouts ---------- */
const RATE = 24000;
const tone = (seconds, level = 0.3, before = 0, after = 0) => Float32Array.from(
    { length: Math.round((before + seconds + after) * RATE) },
    (_, i) => (i >= before * RATE && i < (before + seconds) * RATE ? level * Math.sin(i * 0.12) : 0)
);
const rms = pcm => Math.sqrt(pcm.reduce((sum, v) => sum + (v / 32768) ** 2, 0) / pcm.length);

test('silence, a click and an empty file are not shouts', () => {
    for (const channels of [[], [new Float32Array(0)], [new Float32Array(RATE)], [tone(1, 0.002)], [tone(0.1)]]) {
        assert.equal(chef.tidyClip(channels, RATE), null);
    }
});

test('quiet ends are trimmed and the volume is evened out', () => {
    const { pcm, cut } = chef.tidyClip([tone(1, 0.3, 2, 2)], RATE);
    assert.equal(cut, false);
    assert.ok(Math.abs(pcm.length / RATE - 1.25) < 0.06, `${pcm.length / RATE}s`);
    const quiet = rms(chef.tidyClip([tone(3, 0.02)], RATE).pcm), loud = rms(chef.tidyClip([tone(3, 1)], RATE).pcm);
    assert.ok(quiet > 0.1 && quiet < 0.35 && loud > 0.1 && loud < 0.35, `${quiet} ${loud}`);
    assert.ok(Math.abs(quiet - loud) < 0.03, `${quiet} ${loud}`);
});

test('long recordings keep the first 15 seconds', () => {
    const long = chef.tidyClip([tone(40)], RATE), short = chef.tidyClip([tone(3)], RATE);
    assert.deepEqual([long.pcm.length, long.cut, short.cut], [15 * RATE, true, false]);
});

test('sound on one side survives, and a bad sample breaks nothing', () => {
    const right = tone(1);
    right[500] = NaN;
    const { pcm } = chef.tidyClip([new Float32Array(right.length), right], RATE);
    assert.ok(rms(pcm) > 0.1);
});

test('shout numbers never repeat while a later one exists', () => {
    assert.deepEqual([chef.nextNumber([]), chef.nextNumber([{ n: 1 }, { n: 3 }])], [1, 4]);
});

test('the bubble does not pretend to know what a recording says', () => {
    assert.deepEqual([chef.ownLine('the invoice', 15), chef.ownLine('', 15)], ['The invoice! Now!', 'Back to work!']);
});

test('microphone problems say what to do next', () => {
    assert.match(chef.micMessage('NotAllowedError'), /blocked.*add a file/);
    assert.match(chef.micMessage('NotFoundError'), /No microphone.*add a file/);
    assert.match(chef.micMessage('AbortError'), /did not start.*add a file/);
});

test('recordings are dealt without repeats, and a deleted one is never dealt', () => {
    const deal = chef.createBag(Math.random), clips = [{ n: 1 }, { n: 2 }, { n: 3 }];
    let last = null;
    for (let round = 0; round < 30; round++) {
        const seen = new Set();
        for (let i = 0; i < 3; i++) {
            const clip = deal('own', clips);
            assert.notEqual(clip, last);
            last = clip;
            seen.add(clip);
        }
        assert.equal(seen.size, 3);
    }
    deal('own', clips);
    const gone = clips.pop();
    for (let i = 0; i < 20; i++) assert.notEqual(deal('own', clips), gone);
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
