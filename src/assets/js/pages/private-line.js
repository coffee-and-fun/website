const enc = new TextEncoder();
const dec = new TextDecoder();

/* Read-aloud-friendly word list for the safety phrase (64 words). Modulo
   mapping, so exact count isn't load-bearing, it's just entropy per word. */
const WORDS = [
    'anchor','bishop','cactus','dragon','ember','falcon','garden','harbor',
    'island','jungle','kettle','lantern','meadow','needle','orchard','pebble',
    'quartz','ribbon','saddle','temple','umbra','velvet','walnut','yonder',
    'acorn','basil','cobalt','dapple','echo','fable','glacier','hazel',
    'indigo','jasper','kelp','lilac','marble','nectar','opal','pepper',
    'quill','raven','sable','thistle','ultra','violet','willow','zephyr',
    'amber','birch','cedar','dune','elm','fern','grove','heron',
    'ivy','juniper','koala','lotus','maple','onyx','palm','reed'
];

function bufToB64(buf) {
    const a = new Uint8Array(buf); let s = '';
    for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
    return btoa(s);
}
function b64ToBuf(str) {
    const bin = atob(str); const a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a.buffer;
}
function cmpBytes(a, b) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) { if (a[i] !== b[i]) return a[i] - b[i]; }
    return a.length - b.length;
}

// Keep the original size buckets and four-byte length header for existing rooms.
const PAD_BUCKETS = [1024, 4096, 16384];
function padFrame(bytes) {
    const need = 4 + bytes.length;
    let size = PAD_BUCKETS.find(b => b >= need);
    if (!size) size = Math.ceil(need / 16384) * 16384;
    const out = new Uint8Array(size);
    new DataView(out.buffer).setUint32(0, bytes.length, false);
    out.set(bytes, 4);
    if (need < size) crypto.getRandomValues(out.subarray(need)); // random filler
    return out;
}
function unpadFrame(bytes) {
    if (bytes.length < 4) throw new Error('short frame');
    const len = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, false);
    if (len > bytes.length - 4) throw new Error('bad frame length');
    return bytes.slice(4, 4 + len);
}

function roomCode(value) {
    const input = value.trim();
    const valid = /^[a-zA-Z0-9]+(?:[_-][a-zA-Z0-9]+)*$/;
    if (valid.test(input)) return input;
    try {
        const url = new URL(input, location.origin);
        if (url.origin !== location.origin && url.origin !== 'https://www.coffeeandfun.com' && url.origin !== 'https://coffeeandfun.com') return '';
        if (!/^\/private-line\/?$/.test(url.pathname)) return '';
        const id = url.searchParams.get('chat') || '';
        return valid.test(id) ? id : '';
    } catch {
        return '';
    }
}

function setRoomURL(code) {
    const url = new URL(location.href);
    if (code) url.searchParams.set('chat', code);
    else url.searchParams.delete('chat');
    try { history.replaceState({}, document.title, url); } catch {}
}

const privateLine = {
    data() {
        return {
            screen: 'start', dark: document.documentElement.dataset.scheme === 'dark',
            modal: '', exiting: false, announcement: '',
            isHost: true, myName: '', theirName: '',
            peer: null, conn: null, peerId: '', joinId: '', invalidInvite: false,
            connecting: false, connected: false, netError: '', guestArrived: false,
            attempt: 0, deadline: null, copied: false, copyError: false, copyTimer: null,
            keyPair: null, myPubB64: '', theirPubBuf: null, dataChain: null,
            aesKey: null, secured: false, safetyWords: [], verified: false,
            messages: [], draft: '', msgId: 1, sending: false, unread: false,
            theirTyping: false, theirTypingTimer: null, lastTypingSent: 0, sendTyping: true
        };
    },
    computed: {
        inviteLink() {
            const url = new URL(location.pathname, location.origin);
            url.searchParams.set('chat', this.peerId);
            return url.href;
        },
        canShowQR() { return typeof qrcode === 'function'; },
        qrImage() {
            const code = qrcode(0, 'M');
            code.addData(this.inviteLink);
            code.make();
            return code.createDataURL(6);
        },
        tooLong() { return this.draft.length > 4000; },
        dialogTitle() {
            return { help: 'How it works', phrase: 'Check your safety words', qr: 'Scan to join', leave: this.screen === 'lobby' ? 'Cancel this room?' : 'Leave this chat?' }[this.modal];
        }
    },
    watch: {
        sendTyping(enabled) {
            this.announce(enabled ? 'Your guest can see when you’re typing.' : 'Your guest can no longer see when you’re typing.');
        },
        screen(next, previous) {
            this.$nextTick(() => {
                if (next === 'start') this.$refs[previous === 'join' ? 'join' : 'host']?.focus();
                else this.$refs.screenTitle?.focus();
            });
        }
    },
    mounted() {
        if (this.dark) document.querySelector('meta[name="theme-color"]').content = '#172723';
        const code = new URLSearchParams(location.search).get('chat');
        if (code) {
            this.joinId = code;
            this.screen = 'join';
        }
        window.addEventListener('pagehide', this.onPageHide);
    },
    beforeUnmount() {
        window.removeEventListener('pagehide', this.onPageHide);
        this.cleanup();
    },
    methods: {
        announce(m) { this.announcement = ''; this.$nextTick(() => { this.announcement = m; }); },
        toggleTheme() {
            this.dark = !this.dark;
            const scheme = this.dark ? 'dark' : 'light';
            document.documentElement.dataset.scheme = scheme;
            document.querySelector('meta[name="theme-color"]').content = this.dark ? '#172723' : '#fff5df';
            try { localStorage.setItem('cf-scheme', scheme); } catch {}
        },
        openDialog(name) {
            this.modal = name;
            this.$nextTick(() => this.$refs.dialog.showModal());
        },
        markVerified() {
            this.verified = true;
            this.$refs.dialog.close();
            this.announce('You confirmed the safety words match.');
        },
        checkExit(event) {
            if (this.screen !== 'chat' && this.screen !== 'lobby') return;
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            this.requestLeave(true);
        },
        requestLeave(toTools = false) {
            this.exiting = toTools === true;
            if (!this.connected && this.screen === 'chat') this.leaveChat();
            else this.openDialog('leave');
        },

        /* ---------- crypto ---------- */
        async deriveSharedKey(connection) {
            const peerPub = await crypto.subtle.importKey('raw', this.theirPubBuf, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
            const bits = await crypto.subtle.deriveBits({ name: 'ECDH', public: peerPub }, this.keyPair.privateKey, 256);
            const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
            const key = await crypto.subtle.deriveKey(
                { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode('coffeeandfun/private-line/v1') },
                hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
            if (connection !== this.conn) return;
            const words = await this.computeSafety(new Uint8Array(bits));
            if (connection !== this.conn) return;
            clearTimeout(this.deadline);
            this.aesKey = key;
            this.safetyWords = words;
            this.secured = true;
            this.announce('The line is encrypted. Compare all ten safety words with the other person.');
        },
        async computeSafety(sharedBits) {
            // Keep the shared phrase compatible with already-open rooms.
            const mine = new Uint8Array(b64ToBuf(this.myPubB64));
            const theirs = new Uint8Array(this.theirPubBuf);
            const [x, y] = cmpBytes(mine, theirs) <= 0 ? [mine, theirs] : [theirs, mine];
            const cat = new Uint8Array(x.length + y.length + sharedBits.length);
            cat.set(x, 0); cat.set(y, x.length); cat.set(sharedBits, x.length + y.length);
            const h = new Uint8Array(await crypto.subtle.digest('SHA-256', cat));
            const w = [];
            for (let i = 0; i < 10; i++) w.push(WORDS[h[i] % WORDS.length]);
            return w;
        },
        async encryptText(text) {
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const framed = padFrame(enc.encode(text));
            const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.aesKey, framed);
            return { iv: bufToB64(iv.buffer), ct: bufToB64(ct) };
        },
        async decryptText(ivB64, ctB64) {
            const iv = new Uint8Array(b64ToBuf(ivB64));
            const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, this.aesKey, b64ToBuf(ctB64));
            return dec.decode(unpadFrame(new Uint8Array(buf)));
        },

        /* ---------- PeerJS ---------- */
        peerConfig() {
            return { config: { iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:global.stun.twilio.com:3478' }
            ] } };
        },
        clearError() {
            this.invalidInvite = false;
            this.netError = '';
        },
        startHost() {
            if (this.connecting) return;
            this.screen = 'lobby';
            return this.openRoom();
        },
        connectToHost() {
            if (this.connecting) return;
            const id = roomCode(this.joinId);
            if (!id) {
                this.invalidInvite = true;
                this.netError = 'Enter the room code or paste the full Private Line invite link.';
                this.$refs.code.focus();
                return;
            }
            return this.openRoom(id);
        },
        async openRoom(id) {
            this.cleanup();
            this.clearError();
            this.isHost = !id;
            this.connecting = true;
            const attempt = this.attempt;
            this.announce(id ? 'Connecting to the room.' : 'Opening your room.');
            // Cancel and retry can happen before either the keys or the peer are ready.
            this.deadline = setTimeout(() => this.netFail({ type: 'timeout' }), 25000);
            try {
                const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
                const raw = await crypto.subtle.exportKey('raw', pair.publicKey);
                if (this.attempt !== attempt) return;
                this.keyPair = pair;
                this.myPubB64 = bufToB64(raw);
            } catch {
                if (this.attempt === attempt) this.netFail({ type: 'crypto' });
                return;
            }
            try {
                // Keep native PeerJS objects outside Vue's proxy system.
                const peer = Vue.markRaw(new Peer(this.peerConfig()));
                this.peer = peer;
                peer.on('error', error => {
                    if (peer === this.peer && !this.connected) this.netFail(error);
                });
                peer.on('disconnected', () => {
                    if (peer === this.peer && !this.connected) this.netFail({ type: 'network' });
                });
                peer.on('open', peerId => {
                    if (peer !== this.peer) return;
                    if (!id) {
                        clearTimeout(this.deadline);
                        this.connecting = false;
                        this.peerId = peerId;
                        setRoomURL(peerId);
                        this.announce('Your room is open. Copy the link to invite one person.');
                        return;
                    }
                    let outgoing;
                    try {
                        outgoing = peer.connect(id, { reliable: true });
                    } catch {
                        return this.netFail({ type: 'network' });
                    }
                    if (!outgoing) return this.netFail({ type: 'network' });
                    this.conn = Vue.markRaw(outgoing);
                    outgoing.on('open', () => {
                        if (this.conn === outgoing) this.onConnected();
                    });
                    outgoing.on('close', () => {
                        if (this.conn === outgoing && !this.connected) this.netFail({ type: 'peer-unavailable' });
                    });
                    outgoing.on('error', err => {
                        if (this.conn === outgoing && !this.connected) this.netFail(err);
                    });
                });
                peer.on('connection', incoming => {
                    const unavailable = () => id || peer !== this.peer || this.guestArrived || this.conn;
                    if (unavailable()) return incoming.close();
                    incoming.on('open', () => {
                        // Two invitations may be opened before either channel is ready.
                        if (unavailable()) return incoming.close();
                        this.guestArrived = true;
                        this.conn = Vue.markRaw(incoming);
                        this.onConnected();
                    });
                });
            } catch {
                if (this.attempt === attempt) this.netFail({ type: 'network' });
            }
        },
        onConnected() {
            this.connecting = false;
            this.connected = true;
            setRoomURL('');
            this.$refs.dialog.close();
            this.screen = 'chat';
            const connection = this.conn;
            const ended = () => {
                if (this.conn === connection) this.onPeerLeft();
            };
            clearTimeout(this.deadline);
            this.deadline = setTimeout(() => {
                if (connection === this.conn && !this.secured) this.onPeerLeft('Encryption could not be set up. Start a new room.');
            }, 25000);
            connection.on('close', ended);
            connection.on('error', ended);
            connection.on('data', frame => {
                if (this.conn !== connection) return;
                // Finish the handshake before handling messages that arrived behind it.
                this.dataChain = (this.dataChain || Promise.resolve()).then(() => {
                    if (this.conn === connection) return this.handleFrame(frame, connection);
                }).catch(ended);
            });
            try {
                connection.send({ t: 'hello', pub: this.myPubB64, name: this.myName.trim().slice(0, 24) || 'Anonymous' });
            } catch { ended(); }
        },
        async handleFrame(d, connection) {
            if (!d || typeof d.t !== 'string') return;
            if (d.t === 'hello') {
                if (this.secured || this.theirPubBuf) return;
                this.theirName = String(d.name || 'Anonymous').slice(0, 24);
                try {
                    this.theirPubBuf = b64ToBuf(String(d.pub));
                    await this.deriveSharedKey(connection);
                } catch {
                    if (connection === this.conn) this.onPeerLeft('Could not set up encryption. Start a new room.');
                }
            } else if (d.t === 'msg' && this.secured) {
                try {
                    const text = await this.decryptText(String(d.iv), String(d.ct));
                    if (connection !== this.conn) return;
                    this.pushMessage('theirs', text);
                    this.theirTyping = false;
                } catch {
                    if (connection === this.conn) this.pushMessage('system', 'A message could not be decrypted.');
                }
            } else if (d.t === 'typing' && this.secured) {
                this.theirTyping = true;
                clearTimeout(this.theirTypingTimer);
                this.theirTypingTimer = setTimeout(() => { this.theirTyping = false; }, 2600);
            }
        },
        onPeerLeft(reason) {
            if (!this.connected) return;
            if (this.modal === 'phrase') this.$refs.dialog.close();
            this.cleanup();
            this.pushMessage('system', reason || (this.theirName || 'Your guest') + ' left. This line is closed.');
        },

        /* ---------- messages ---------- */
        pushMessage(kind, text) {
            const now = new Date();
            const time = kind === 'system' ? '' : now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
            const log = this.$refs.log;
            const reading = log && log.scrollHeight - log.scrollTop - log.clientHeight > 36;
            this.messages.push({ id: this.msgId++, kind, text, time, sentAt: now.toISOString() });
            if (reading && kind !== 'mine') this.unread = true;
            else this.$nextTick(() => this.jumpToLatest());
        },
        trackScroll() {
            const log = this.$refs.log;
            if (log && log.scrollHeight - log.scrollTop - log.clientHeight < 8) this.unread = false;
        },
        jumpToLatest(focusLog = false) {
            const log = this.$refs.log;
            if (!log) return;
            log.scrollTop = log.scrollHeight;
            if (focusLog) log.focus();
            this.unread = false;
        },
        async sendMessage() {
            const text = this.draft.trim();
            if (!text || !this.connected || !this.secured || this.tooLong || this.sending) return;
            const connection = this.conn;
            const draft = this.draft;
            this.sending = true;
            try {
                const packet = await this.encryptText(text);
                if (connection !== this.conn) return;
                connection.send({ t: 'msg', iv: packet.iv, ct: packet.ct });
                if (connection !== this.conn) return;
                if (draft === this.draft) this.draft = '';
                this.pushMessage('mine', text);
                this.autoGrow();
                this.$refs.composer?.focus();
            } catch {
                if (connection === this.conn) this.pushMessage('system', 'Couldn’t send that message. Try again.');
            } finally {
                if (connection === this.conn) this.sending = false;
            }
        },
        onComposerKey(e) {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                this.sendMessage();
            }
        },
        onType() {
            this.autoGrow();
            if (!this.sendTyping || !this.secured || !this.conn?.open) return;
            const now = Date.now();
            if (now - this.lastTypingSent > 1500) {
                this.lastTypingSent = now;
                try { this.conn.send({ t: 'typing' }); } catch {}
            }
        },
        autoGrow() {
            this.$nextTick(() => {
                const el = this.$refs.composer;
                if (!el) return;
                el.style.height = 'auto';
                el.style.height = Math.min(el.scrollHeight + 4, 140) + 'px';
            });
        },

        /* ---------- lifecycle ---------- */
        async copyInvite() {
            const id = this.peerId;
            try {
                await navigator.clipboard.writeText(this.inviteLink);
                if (id !== this.peerId || this.screen !== 'lobby') return;
                this.copyError = false;
                this.copied = true;
                this.announce('Invite link copied.');
                clearTimeout(this.copyTimer);
                this.copyTimer = setTimeout(() => { this.copied = false; }, 2200);
            } catch {
                if (id !== this.peerId || this.screen !== 'lobby') return;
                this.copied = false;
                this.copyError = true;
                this.$refs.invite.focus();
                this.$refs.invite.select();
            }
        },
        netFail(err) {
            if (this.modal === 'qr') this.$refs.dialog.close();
            this.cleanup();
            setRoomURL('');
            this.netError = ({
                'peer-unavailable': 'This room may have closed or already been used. Ask for a fresh link.',
                timeout: this.isHost ? 'The connection timed out. Check your network and try again.'
                    : 'The connection timed out. Check that the host still has this room open.',
                network: 'Couldn’t connect. Check your network and try again.',
                crypto: 'Your browser couldn’t start encryption. Try a current browser over HTTPS.'
            })[err?.type] || 'Couldn’t open this room. Please try again.';
        },
        cleanup() {
            this.attempt++;
            clearTimeout(this.deadline);
            clearTimeout(this.copyTimer);
            clearTimeout(this.theirTypingTimer);
            // Detach first. Closing a channel can synchronously fire its close event.
            const { conn, peer } = this;
            this.conn = null;
            this.peer = null;
            this.peerId = '';
            this.connected = this.connecting = this.guestArrived = false;
            this.theirTyping = this.sending = this.copied = this.copyError = false;
            this.dataChain = this.keyPair = this.aesKey = this.theirPubBuf = null;
            this.myPubB64 = '';
            this.secured = this.verified = false;
            this.safetyWords = [];
            this.lastTypingSent = 0;
            try { conn?.close(); } catch {}
            try { peer?.destroy(); } catch {}
        },
        leaveChat() {
            const toTools = this.exiting;
            this.backToStart();
            if (toTools) location.assign('/apps/');
            else this.announce('You left. The chat was cleared from this tab.');
        },
        onPageHide() {
            if (this.screen !== 'start') this.backToStart();
        },
        backToStart() {
            this.$refs.dialog.close();
            this.cleanup();
            setRoomURL('');
            this.screen = 'start';
            this.theirName = this.myName = this.joinId = this.draft = '';
            this.messages = [];
            this.unread = false;
            this.clearError();
        }
    }
};

if (window.crypto?.subtle && typeof Vue !== 'undefined' && typeof Peer !== 'undefined') {
    Vue.createApp(privateLine).mount('#line');
} else {
    document.getElementById('load-fallback').hidden = false;
}
