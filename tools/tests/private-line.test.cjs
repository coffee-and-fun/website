const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { readFileSync } = require('node:fs');
const { webcrypto } = require('node:crypto');
const vm = require('node:vm');

const source = readFileSync(require.resolve('../../src/assets/js/pages/private-line.js'), 'utf8');
const base = 'https://www.coffeeandfun.com/private-line/';

// Replace PeerJS signaling and transport only. Use the page's real message handlers.
class Channel extends EventEmitter {
    packets = [];
    open = true;
    send(frame) { this.packets.push(frame); }
    close() { this.open = false; this.emit('close'); }
}
class Peer extends EventEmitter {
    connect(id) { this.target = id; return new Channel(); }
    destroy() { this.destroyed = true; }
}

function tab(t, search = '') {
    let options;
    const location = new URL(base + search);
    const context = {
        Vue: { createApp: config => ({ mount() { options = config; } }), markRaw: value => value },
        window: { crypto: webcrypto, addEventListener() {} },
        crypto: webcrypto, document: { documentElement: { dataset: {} } },
        history: { replaceState(state, title, url) { location.href = url.href; } },
        location, Peer, URL, URLSearchParams, TextEncoder, TextDecoder, btoa, atob,
        navigator: {}, setTimeout, clearTimeout
    };
    vm.runInNewContext(source, context);
    const app = {
        ...options.data(), ...options.methods, $nextTick: fn => fn(),
        $refs: { dialog: { close() {} }, code: { focus() {} } }
    };
    for (const [name, get] of Object.entries(options.computed)) Object.defineProperty(app, name, { get });
    options.mounted.call(app);
    t.after(() => app.cleanup());
    return { app, location };
}

test('accepts invite URLs and codes, but never dials an unrelated URL or invalid code', async t => {
    const { app } = tab(t, '?chat=room-42');
    assert.equal(app.screen, 'join');
    assert.equal(app.joinId, 'room-42');
    assert.equal(app.peer, null);
    for (const bad of ['', 'room 42', 'https://example.org/private-line/?chat=room-42', base + '?chat=a%2Fb']) {
        app.joinId = bad;
        await app.connectToHost();
        assert.ok(app.invalidInvite);
        assert.equal(app.peer, null);
    }
    for (const code of ['room-42', '  ' + base + '?chat=room-42  ']) {
        app.joinId = code;
        await app.connectToHost();
        app.peer.emit('open', 'guest');
        assert.equal(app.peer.target, 'room-42');
        app.conn.close();
        assert.match(app.netError, /fresh link/);
        assert.equal(app.connecting, false);
    }
});

test('cancel and retry ignore delayed room callbacks and clear a spent link', async t => {
    const { app, location } = tab(t);
    const pending = app.startHost();
    app.backToStart();
    await pending;
    assert.equal(app.peer, null);
    await app.startHost();
    const stale = app.peer;
    stale.emit('error', { type: 'network' });
    assert.ok(stale.destroyed);
    assert.match(app.netError, /network/);
    await app.startHost();
    stale.emit('open', 'old');
    assert.equal(app.peerId, '');
    app.peer.emit('open', 'fresh');
    assert.equal(location.href, base + '?chat=fresh');
    assert.equal(app.inviteLink, location.href);
    let selected = false;
    app.$refs.invite = { focus() {}, select() { selected = true; } };
    await app.copyInvite();
    assert.ok(selected && app.copyError);
    app.backToStart();
    assert.equal(location.href, base);
    assert.equal(app.peerId, '');
});

test('only one guest can join, even when two channels open almost together', async t => {
    const { app } = tab(t);
    await app.startHost();
    app.peer.emit('open', 'host');
    const first = new Channel(), second = new Channel();
    app.peer.emit('connection', first);
    app.peer.emit('connection', second);
    first.emit('open');
    second.emit('open');
    assert.equal(app.conn, first);
    assert.equal(second.open, false);
    assert.equal(second.packets.length, 0);
    first.close();
    assert.equal(app.peer, null);
    assert.equal(app.connected, false);
    assert.match(app.messages.at(-1).text, /line is closed/);
});

test('two tabs agree on the safety words, exchange text and clear the room on leave', async t => {
    const host = tab(t);
    const a = host.app;
    await a.startHost();
    a.peer.emit('open', 'example');
    const guest = tab(t, host.location.search);
    const b = guest.app;
    b.myName = 'Robin';
    await b.connectToHost();
    b.peer.emit('open', 'guest');
    const incoming = new Channel();
    a.peer.emit('connection', incoming);
    incoming.emit('open');
    b.conn.emit('open');
    function transfer(sender, receiver) {
        receiver.conn.emit('data', sender.conn.packets.shift());
        return receiver.dataChain;
    }
    await Promise.all([transfer(a, b), transfer(b, a)]);
    assert.ok(a.secured && b.secured);
    assert.equal(a.safetyWords.length, 10);
    assert.deepEqual([...a.safetyWords], [...b.safetyWords]);
    assert.equal(a.theirName, 'Robin');
    assert.equal(host.location.href, base);
    assert.equal(guest.location.href, base);
    for (const [sender, receiver, text] of [[a, b, 'Line one\nLine two ☕'], [b, a, 'Heard you!']]) {
        sender.draft = text;
        await sender.sendMessage();
        assert.equal(sender.draft, '');
        assert.deepEqual(Object.keys(sender.conn.packets[0]).sort(), ['ct', 'iv', 't']);
        await transfer(sender, receiver);
        assert.equal(receiver.messages.at(-1).text, text);
        assert.equal(receiver.messages.at(-1).kind, 'theirs');
    }
    a.draft = 'Keep my draft';
    a.conn.send = () => { throw new Error('offline'); };
    await a.sendMessage();
    assert.equal(a.draft, 'Keep my draft');
    a.leaveChat();
    assert.equal(a.messages.length, 0);
    assert.equal(a.draft, '');
    assert.equal(a.aesKey, null);
    assert.equal(a.safetyWords.length, 0);
});

test('Shift+Enter and input method composition do not send messages', t => {
    const { app } = tab(t);
    let sent = 0;
    app.sendMessage = () => sent++;
    const enter = { key: 'Enter', preventDefault() {} };
    app.onComposerKey({ ...enter, shiftKey: true });
    app.onComposerKey({ ...enter, isComposing: true });
    app.onComposerKey({ ...enter, keyCode: 229 });
    assert.equal(sent, 0);
    app.onComposerKey(enter);
    assert.equal(sent, 1);
});
