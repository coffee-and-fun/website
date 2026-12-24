const test = require('node:test');
const assert = require('node:assert/strict');
const chef = require('../../src/assets/js/pages/gordon-ramsay-pomodoro-timer.js');

const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '../..');

test('each caption has a distinct, local MP3', () => {
    assert.deepEqual(chef.SHOUTS.map(c => c.file).sort(), [
        'burnt-duck', 'donkey', 'get-out', 'lamb-sauce', 'leave-it', 'look-at-this',
        'making-me-mad', 'raw', 'rotten', 'rubber', 'smell-it', 'teamwork'
    ]);
    assert.equal(new Set(chef.SHOUTS.map(c => c.file)).size, chef.SHOUTS.length);
    assert.equal(new Set(chef.SHOUTS.map(c => c.line)).size, chef.SHOUTS.length);
    for (const clip of chef.SHOUTS) {
        assert.ok(clip.line.trim() && clip.line.length < 50);
        const url = chef.clipUrl(clip);
        assert.match(url, /^\/assets\/sounds\/shouty-chef\/[a-z-]+\.mp3$/);
        assert.ok(fs.statSync(path.join(root, 'src', url)).size > 1000, url);
    }
});

test('the timer keeps its still portrait and appears once in Free web tools with its flame sticker', () => {
    const url = '/gordon-ramsay-pomodoro-timer/';
    const card = require('../../src/_data/projectCards.js')[url];
    const { apps, tools } = require('../../src/_data/apps.json');
    const tool = tools.find(entry => entry.link === url);
    assert.equal(apps.concat(tools).filter(entry => entry.link === url).length, 1);
    const page = fs.readFileSync(path.join(root, 'src/pages/gordon-ramsay-pomodoro-timer.liquid'), 'utf8');
    assert.equal(tool.name, 'Gordon Ramsay Pomodoro Timer');
    assert.equal(card.displayName + ' ' + card.coverLines[0], tool.name);
    assert.equal(card.coverLines[1], 'Unofficial fan project');
    assert.ok(page.includes(card.portrait));
    assert.ok(page.includes('/assets/images/apps/gordon-ramsay-timer.png'));
    assert.equal(tool.catalogIcon, '/assets/images/apps/gordon-ramsay-sticker.webp');
    assert.equal(tool.image, tool.catalogIcon);
    assert.ok(fs.existsSync(path.join(root, 'src', tool.catalogIcon)));
});

test('the announcement links to the timer and includes the cover and heat artwork', () => {
    const post = require('../../src/_data/blog.json').posts.find(entry => entry.link === '/blog/gordon-ramsay-focus-timer/');
    const story = fs.readFileSync(path.join(root, 'src/pages', post.link.slice(0, -1) + '.md'), 'utf8');
    assert.ok(story.includes('](/gordon-ramsay-pomodoro-timer/)'));
    assert.ok(story.includes(chef.SHOUTS.length + ' clips'));
    for (const image of [post.image, '/assets/images/blog/gordon-ramsay-heat-settings.webp']) {
        assert.ok(story.includes('](' + image + ')') || story.includes('src="' + image + '"'));
        assert.ok(fs.existsSync(path.join(root, 'src', image)));
    }
});

test('the app and announcement describe a Pomodoro timer across search and sharing', () => {
    const url = '/gordon-ramsay-pomodoro-timer/';
    const info = require('../../src/_data/toolInfo.json')[url];
    const tool = require('../../src/_data/apps.json').tools.find(entry => entry.link === url);
    const post = require('../../src/_data/blog.json').posts.find(entry => entry.link === '/blog/gordon-ramsay-focus-timer/');
    const story = fs.readFileSync(path.join(root, 'src/pages', post.link.slice(0, -1) + '.md'), 'utf8');
    assert.equal(info.title, tool.name);
    assert.ok(post.name.includes(info.title));
    assert.ok(story.includes('title: "' + post.name + '"'));
    for (const text of [info.title, info.subtitle, info.meta, tool.shortDescription, post.description]) {
        assert.match(text, /\bPomodoro timer\b/i);
    }
    for (const field of ['subtitle', 'description', 'socialImageAlt']) {
        assert.match(story, new RegExp('^' + field + ': .*Pomodoro timer', 'im'));
    }
});

test('hotter settings shorten the pause and increase the volume', () => {
    const { mild, hot, inferno } = chef.HEAT;
    assert.ok(mild.gap > hot.gap && hot.gap > inferno.gap && inferno.gap > 0);
    assert.ok(0 < mild.volume && mild.volume < hot.volume && hot.volume < inferno.volume && inferno.volume <= 1);
});

test('the portrait stays still and the clip credit is visible outside help', () => {
    const page = fs.readFileSync(path.join(root, 'src/pages/gordon-ramsay-pomodoro-timer.liquid'), 'utf8');
    const css = fs.readFileSync(path.join(root, 'src/assets/css/pages/gordon-ramsay-pomodoro-timer.css'), 'utf8');
    const script = fs.readFileSync(path.join(root, 'src/assets/js/pages/gordon-ramsay-pomodoro-timer.js'), 'utf8');
    assert.match(page, /class="sc-chef" src="\/assets\/images\/apps\/gordon-ramsay.webp"/);
    assert.doesNotMatch(css, /\.sc-chef\s*\{[^}]*animation/);
    assert.doesNotMatch(page, /<(video|iframe|audio)\b|type="file"|Me or a friend/);
    assert.doesNotMatch(script, /getUserMedia|MediaRecorder|indexedDB|saved\.own|recordingBuffer/);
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
function timer(settings = {}) {
    const elements = new Map(), requests = [], played = [];
    let beat, now = 0;
    function element(id) {
        if (!elements.has(id)) elements.set(id, {
            dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} },
            getBoundingClientRect: () => ({ top: 0 }), appendChild() {}, focus() { this.focused = true; },
            setAttribute(key, value) { this[key] = value; }, select() { this.selected = true; },
            addEventListener(type, listener) { this[type] = listener; }
        });
        return elements.get(id);
    }
    class AudioContext {
        state = 'running';
        currentTime = 0;
        sampleRate = 24000;
        createDynamicsCompressor() { return { connect() {} }; }
        createGain() {
            return { connect() {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } };
        }
        createBiquadFilter() { return { connect() {}, Q: {}, frequency: this.createGain().gain }; }
        createOscillator() { return { connect() {}, start() {}, stop() {}, frequency: this.createGain().gain }; }
        createBuffer() { return { getChannelData: () => new Float32Array(1) }; }
        async decodeAudioData(bytes) { return { bytes, duration: 2 }; }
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
        localStorage: { getItem: () => JSON.stringify({ minutes: 1, noise: false, task: 'my draft', ...settings }), setItem() {} },
        setInterval(fn) { beat = fn; return 1; }, clearInterval() { beat = null; },
        setTimeout() {}, clearTimeout() {},
        fetch(url, options) {
            assert.equal(options.mode, 'same-origin');
            requests.push(url);
            return Promise.resolve({ ok: true, arrayBuffer: () => fs.readFileSync(path.join(root, 'src', url)) });
        }
    };
    element('h1').textContent = 'Gordon Ramsay Pomodoro Timer';
    element('sc-share-options').hidden = true;
    element('sc-share-url').value = 'https://www.coffeeandfun.com/gordon-ramsay-pomodoro-timer/';
    require('node:vm').runInNewContext(fs.readFileSync(path.join(root, 'src/assets/js/pages/gordon-ramsay-pomodoro-timer.js'), 'utf8'), context);
    return { element, requests, played, context, click: id => element('sc-' + id).click(), advance(ms) { now += ms; if (beat) beat(); } };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('the tab keeps the Pomodoro timer name while running, paused and ringing', () => {
    const { click, context, advance } = timer({ voice: false });
    click('main');
    advance(1000);
    assert.equal(context.document.title, '00:59 · Gordon Ramsay Pomodoro Timer');
    click('main');
    assert.equal(context.document.title, '00:59 · Gordon Ramsay Pomodoro Timer');
    click('main');
    advance(59000);
    assert.equal(context.document.title, 'Yes, Chef! · Gordon Ramsay Pomodoro Timer');
});

test('heat spaces the right number of clips across every round and keeps zero separate', async () => {
    for (const [heat, interval, count] of [['mild', 30000, 1], ['hot', 20000, 2], ['inferno', 12000, 4]]) {
        const { click, advance, element, played } = timer({ heat });
        click('main');
        for (let i = 0; i < count; i++) {
            advance(interval - 250);
            await settle();
            assert.equal(played.length, i);
            assert.equal(element('sc-bubble').hidden, true);
            advance(250);
            await settle();
            assert.equal(played.length, i + 1);
            assert.equal(element('sc-bubble').hidden, false);
            assert.equal(element('sc-main-label').textContent, 'Pause');
            played[i].onended();
        }
        advance(interval);
        await settle();
        assert.equal(element('sc-main-label').textContent, 'Yes, Chef!');
        assert.equal(played.length, count + 1);
        click('main');
        advance(interval);
        await settle();
        assert.equal(played.length, count + 2);
        assert.equal(element('sc-round').textContent, 'Round 2');
    }
});

test('pausing cancels a shout and resuming preserves the remaining cues', async () => {
    const { click, advance, element, played } = timer();
    click('main');
    advance(20000);
    await settle();
    click('main');
    assert.equal(played[0].stopped, true);
    advance(90000);
    assert.equal(element('sc-digits').textContent, '00:40');
    click('main');
    advance(20000);
    await settle();
    assert.equal(played.length, 2);
    assert.equal(element('sc-digits').textContent, '00:20');
    click('finish');
    advance(60000);
    assert.equal(played[1].stopped, true);
    assert.equal(played.length, 2);
});

test('portrait plays one clip at a time without resetting the clock or delaying the alarm', async () => {
    const { click, advance, played, element } = timer({ heat: 'inferno' });
    click('main');
    advance(11000);
    click('gordon');
    await settle();
    advance(1000);
    await settle();
    assert.equal(played.length, 1);
    assert.equal(element('sc-digits').textContent, '00:48');
    click('gordon');
    await settle();
    assert.equal(played[0].stopped, true);
    assert.equal(played.length, 2);
    played[1].onended();
    advance(47000);
    await settle();
    assert.equal(played.length, 2, 'no backlog when a tab wakes up');
    click('gordon');
    await settle();
    advance(1000);
    await settle();
    assert.equal(played[2].stopped, true);
    assert.equal(played.length, 4);
    assert.equal(element('sc-digits').textContent, '00:00');
    click('gordon');
    await settle();
    assert.equal(played[3].stopped, true);
    assert.equal(element('sc-main-label').textContent, 'Yes, Chef!');
    assert.equal(played.length, 5);
});

test('muted portrait and scheduled shouts still show captions and request no MP3s', () => {
    const { click, advance, element, requests } = timer({ voice: false });
    click('gordon');
    const preview = element('sc-line').textContent;
    assert.ok(preview);
    click('main');
    advance(20000);
    assert.notEqual(element('sc-line').textContent, preview);
    assert.equal(element('sc-bubble').hidden, false);
    advance(6000);
    assert.equal(element('sc-bubble').hidden, true);
    assert.deepEqual(requests, []);
});

test('sharing uses only the public URL and title, and Escape closes the choices', async () => {
    const { click, context, element } = timer();
    const url = 'https://www.coffeeandfun.com/gordon-ramsay-pomodoro-timer/';
    let copied, shared;
    context.navigator.share = async payload => { shared = payload; };
    context.navigator.clipboard = { writeText: async value => { copied = value; } };
    click('main');
    click('share');
    assert.equal(element('sc-share')['aria-expanded'], 'true');
    await click('copy');
    assert.equal(copied, url);
    assert.equal(element('sc-share-status').textContent, 'Link copied!');
    element('sc-share-wrap').keydown({ key: 'Escape' });
    assert.equal(element('sc-share-options').hidden, true);
    assert.equal(element('sc-share').focused, true);
    click('share');
    await click('more');
    assert.deepEqual({ ...shared }, { title: 'Gordon Ramsay Pomodoro Timer', url });
    assert.equal(element('sc-share-options').hidden, true);
    assert.equal(element('sc-main-label').textContent, 'Pause');
});

test('a cancelled share stays private and a blocked clipboard exposes a selectable URL', async () => {
    const { click, context, element } = timer();
    context.navigator.share = async () => { throw { name: 'AbortError' }; };
    click('share');
    await click('more');
    assert.equal(element('sc-share-status').textContent, '');
    await click('copy');
    assert.equal(element('sc-share-url').hidden, false);
    assert.equal(element('sc-share-url').selected, true);
});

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

test('legacy recording settings cannot replace Gordon on preview or at zero', async () => {
    const { click, advance, requests, played, element } = timer({ own: true });
    assert.equal(element('sc-sample').textContent, 'Hear Gordon');
    click('sample');
    await settle();
    click('main');
    advance(60000);
    await settle();
    assert.equal(played.length, 2);
    assert.equal(played[0].stopped, true);
    assert.deepEqual(requests.sort(), chef.SHOUTS.map(chef.clipUrl).sort());
    assert.notDeepEqual(played[0].buffer.bytes, played[1].buffer.bytes);
});

test('a WebKit audio interruption resumes the same captioned MP3', async () => {
    const { context, click, advance, played, element } = timer();
    let audio;
    context.window.webkitAudioContext = class extends context.window.AudioContext {
        constructor() { super(); audio = this; }
        decodeAudioData(bytes, resolve) { resolve({ bytes, duration: 2 }); }
        async resume() { this.state = 'running'; }
    };
    delete context.window.AudioContext;
    click('main');
    await settle();
    audio.state = 'interrupted';
    advance(60000);
    await settle();
    assert.equal(audio.state, 'running');
    assert.equal(played.length, 1);
    assert.equal(element('sc-audio-note').hidden, true);
    click('voice');
    assert.equal(played[0].stopped, true);
});

test('kitchen-only mode plays no voices, silences the sizzle and requests silent alerts', async () => {
    const { context, click, advance, played, requests, element } = timer({ voice: false, noise: true });
    let alert;
    context.Notification = context.window.Notification = class {
        static permission = 'granted';
        constructor(title, options) { alert = { title, options }; }
    };
    click('notify');
    assert.equal(element('sc-sample').textContent, 'Show caption');
    click('sample');
    assert.equal(played.length, 0);
    click('main');
    advance(60000);
    await settle();
    assert.deepEqual(requests, []);
    assert.equal(played.some(source => source.buffer.bytes), false);
    const sizzle = played.find(source => source.loop && !source.stopped);
    assert.ok(sizzle);
    click('noise');
    assert.equal(sizzle.stopped, true);
    assert.equal(alert.title, 'Gordon Ramsay Pomodoro Timer');
    assert.equal(alert.options.silent, true);
    assert.equal(alert.options.body, element('sc-line').textContent);
});

test('a blocked audio context leaves the captions, clock and next round available', async () => {
    const { context, click, advance, element, played } = timer({ noise: true });
    delete context.window.AudioContext;
    click('main');
    advance(60000);
    await settle();
    assert.equal(element('sc-audio-note').hidden, false);
    assert.ok(chef.SHOUTS.some(c => c.line === element('sc-line').textContent));
    assert.equal(played.length, 0);
    click('main');
    assert.equal(element('sc-round').textContent, 'Round 2');
});
