/* Shouty Chef Timer. Short, captioned audio clips from this site.
   No video, speech synthesis or third-party player. */
(function () {
    'use strict';

    var SHOUTS = [
        { file: 'lamb-sauce', line: 'Where’s the lamb sauce?!' },
        { file: 'raw', line: 'It’s raw! What’s the matter with you?' },
        { file: 'get-out', line: 'Get out!' },
        { file: 'rotten', line: 'It’s rotten! Look! Look!' },
        { file: 'donkey', line: 'Donkey!' },
        { file: 'smell-it', line: 'Smell it!' }
    ];
    var HEAT = {
        mild: { gap: 6500, volume: 0.5 },
        hot: { gap: 3600, volume: 0.8 },
        inferno: { gap: 1900, volume: 1 }
    };

    /* ---------- small, testable pieces ---------- */
    function clampMinutes(value, fallback) {
        var n = Math.round(Number(value));
        return String(value).trim() === '' || !isFinite(n) ? fallback : Math.min(180, Math.max(1, n));
    }
    function formatTime(seconds) {
        var s = Math.max(0, Math.ceil(seconds)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
        var two = function (n) { return String(n).padStart(2, '0'); };
        return (h ? h + ':' + two(m) : two(m)) + ':' + two(s % 60);
    }
    function minutesText(n) { return n === 60 ? 'An hour' : n + (n === 1 ? ' minute' : ' minutes'); }
    // Deals every clip once before repeating, and never the same one twice running.
    function createBag(random) {
        var piles = {}, last = '';
        return function deal(name, lines) {
            var pile = (piles[name] || []).filter(function (l) { return lines.indexOf(l) > -1; });
            if (!pile.length) {
                pile = lines.slice();
                for (var i = pile.length - 1; i > 0; i--) {
                    var j = Math.floor(random() * (i + 1)), swap = pile[i];
                    pile[i] = pile[j]; pile[j] = swap;
                }
                if (pile.length > 1 && pile[pile.length - 1] === last) pile.unshift(pile.pop());
            }
            last = pile.pop();
            piles[name] = pile;
            return last;
        };
    }

    function clipUrl(clip) { return '/assets/sounds/shouty-chef/' + clip.file + '.mp3'; }

    /* Own shouts: mono, 16-bit, 24 kHz, 15 seconds at most. */
    var RATE = 24000, MAX_SECONDS = 15;
    // Mixes to mono, trims the quiet ends, keeps 15 seconds and evens out the volume.
    // Returns null when there is nothing worth hearing.
    function tidyClip(channels, rate) {
        var length = channels.length ? channels[0].length : 0, step = Math.round(rate * 0.05);
        var mono = new Float32Array(length), loud = [], i, j;
        var max = function (a, b) { return Math.max(a, b); };
        for (i = 0; i < length; i++) {
            for (j = 0; j < channels.length; j++) mono[i] += (channels[j][i] || 0) / channels.length;
        }
        for (i = 0; i < length; i += step) {
            var sum = 0, stop = Math.min(length, i + step);
            for (j = i; j < stop; j++) sum += mono[j] * mono[j];
            loud.push(Math.sqrt(sum / (stop - i)));
        }
        var top = loud.reduce(max, 0), first = 0, last = loud.length - 1;
        if (top < 0.003) return null;
        while (loud[first] < top * 0.05) first++;
        while (loud[last] < top * 0.05) last--;
        if (last - first < 3) return null;
        var start = Math.max(0, first - 1) * step, end = Math.min(length, (last + 5) * step), most = MAX_SECONDS * rate;
        var cut = end - start > most, size = cut ? most : end - start, pcm = new Int16Array(size), fade = rate * 0.01;
        var gain = Math.min(20, 0.3 / loud.slice(first, Math.ceil((start + size) / step)).reduce(max, 0));
        for (i = 0; i < size; i++) pcm[i] = Math.tanh(mono[start + i] * gain) * 32767 * Math.min(1, i / fade, (size - i) / fade);
        return { pcm: pcm, cut: cut };
    }
    function nextNumber(clips) { return clips.reduce(function (n, c) { return Math.max(n, c.n); }, 0) + 1; }
    // The page cannot know what a recording says, so the bubble never pretends to quote it.
    function ownLine(task) { return task ? task.charAt(0).toUpperCase() + task.slice(1) + '! Now!' : 'Back to work!'; }
    function micMessage(name) {
        if (name === 'NotAllowedError' || name === 'SecurityError') return 'The microphone is blocked. Allow it for this site in your browser settings, or add a file.';
        if (name === 'NotFoundError') return 'No microphone found. Connect one, or add a file.';
        return 'The microphone did not start. Another app may be using it. Try again, or add a file.';
    }

    if (typeof module === 'object' && module.exports) {
        module.exports = {
            SHOUTS: SHOUTS, HEAT: HEAT, clampMinutes: clampMinutes, formatTime: formatTime,
            clipUrl: clipUrl, createBag: createBag,
            tidyClip: tidyClip, nextNumber: nextNumber, ownLine: ownLine, micMessage: micMessage
        };
        return;
    }

    /* ---------- state ---------- */
    var KEY = 'cfShoutyChef';
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    var PRESETS = [15, 30, 45, 60];
    var s = {
        state: 'idle',
        minutes: clampMinutes(saved.minutes, 15),
        heat: Object.hasOwn(HEAT, saved.heat) ? saved.heat : 'hot',
        task: typeof saved.task === 'string' ? saved.task.slice(0, 60) : '',
        voice: saved.voice !== false,
        noise: saved.noise !== false,
        own: saved.own === true,
        notify: saved.notify === true && 'Notification' in window && Notification.permission === 'granted',
        remaining: 0, endAt: 0, rounds: 0, worked: 0,
        shouts: 0, nextShout: 0
    };
    s.custom = saved.custom === true || PRESETS.indexOf(s.minutes) < 0;
    s.remaining = s.minutes * 60;

    var $ = function (id) { return document.getElementById(id); };
    var root = $('shouty-chef');
    var deal = createBag(Math.random);
    var dealOwn = createBag(Math.random);
    var title = document.title;

    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify({
                minutes: s.minutes, custom: s.custom, heat: s.heat, task: s.task,
                voice: s.voice, noise: s.noise, notify: s.notify, own: s.own
            }));
        } catch (e) {}
    }
    function announce(text) {
        $('sc-announce').textContent = '';
        setTimeout(function () { $('sc-announce').textContent = text; }, 60);
    }

    /* ---------- the kitchen, synthesized ---------- */
    var audio, out, limiter, noiseBuffer, sizzleNodes;
    function wakeAudio() {
        try {
            if (!audio) {
                audio = new (window.AudioContext || window.webkitAudioContext)();
                limiter = audio.createDynamicsCompressor();
                out = audio.createGain();
                out.gain.value = 0.55;
                out.connect(limiter);
                limiter.connect(audio.destination);
                noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
                var data = noiseBuffer.getChannelData(0);
                for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            }
            // iPhones also have an "interrupted" state, after a call or a trip to another app.
            if (audio.state !== 'running') audio.resume().catch(function () {});
        } catch (e) { audio = null; }
        return audio;
    }
    function envelope(at, peak, attack, length) {
        var g = audio.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(peak, at + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, at + length);
        g.connect(out);
        return g;
    }
    function tone(type, freq, at, length, peak, bend) {
        var o = audio.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(freq, at);
        if (bend) o.frequency.exponentialRampToValueAtTime(bend, at + length);
        o.connect(envelope(at, peak, 0.006, length));
        o.start(at);
        o.stop(at + length + 0.02);
    }
    function hiss(at, length, peak, from, to, kind) {
        var n = audio.createBufferSource(), f = audio.createBiquadFilter();
        n.buffer = noiseBuffer; n.loop = true;
        f.type = kind || 'bandpass'; f.Q.value = 0.8;
        f.frequency.setValueAtTime(from, at);
        f.frequency.exponentialRampToValueAtTime(to, at + length);
        n.connect(f); f.connect(envelope(at, peak, length * 0.35, length));
        n.start(at, Math.random()); n.stop(at + length + 0.02);
    }
    var sounds = {
        whoosh: function (t) { hiss(t, 0.9, 0.9, 180, 2600); hiss(t, 1.3, 0.5, 90, 420, 'lowpass'); },
        // A dropped pan: partials that do not line up, then a wobble as it settles.
        clang: function (t) {
            [311, 743, 1187, 1826, 2711].forEach(function (f, i) { tone('triangle', f * (0.96 + Math.random() * 0.08), t, 0.9 - i * 0.12, 0.3 / (i + 1)); });
            [0.22, 0.36, 0.46, 0.53].forEach(function (d) { tone('triangle', 640, t + d, 0.09, 0.13); });
        },
        bell: function (t) { [0, 0.16].forEach(function (d) { tone('sine', 2093, t + d, 1.1, 0.3); tone('sine', 5274, t + d, 0.5, 0.08); }); },
        slap: function (t) { hiss(t, 0.09, 0.8, 1800, 300); tone('sine', 190, t, 0.12, 0.5, 70); },
        fizzle: function (t) { hiss(t, 1.4, 0.5, 5200, 500); }
    };
    function play(name, delay) {
        if (!s.noise || !wakeAudio()) return;
        try { sounds[name](audio.currentTime + 0.02 + (delay || 0)); } catch (e) {}
    }
    function sizzle(on) {
        if (!on || !s.noise) {
            if (sizzleNodes) { try { sizzleNodes.stop(); } catch (e) {} sizzleNodes = null; }
            return;
        }
        if (sizzleNodes || !wakeAudio()) return;
        var f = audio.createBiquadFilter(), g = audio.createGain();
        sizzleNodes = audio.createBufferSource();
        sizzleNodes.buffer = noiseBuffer; sizzleNodes.loop = true;
        f.type = 'highpass'; f.frequency.value = 4200; g.gain.value = 0.055;
        sizzleNodes.connect(f); f.connect(g); g.connect(out);
        sizzleNodes.start();
    }

    /* ---------- the voice ----------
       Decode on the first Start or preview gesture, never on page load. Cache only
       these six public files. A failed request can be retried on the next round. */
    var soundsByFile = new Map();
    var currentVoice = null;
    var clips = [], job = null, loading; // Own shouts, further down.
    function hasOwnShouts() { return s.own && clips.length > 0; }
    function recordingBuffer(clip) {
        var pcm = new Int16Array(clip.pcm), buffer = audio.createBuffer(1, pcm.length, RATE);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < pcm.length; i++) data[i] = pcm[i] / 32768;
        return buffer;
    }
    function loadClip(clip) {
        if (!soundsByFile.has(clip.file)) {
            var request = fetch(clipUrl(clip), { mode: 'same-origin' })
                .then(function (response) {
                    if (!response.ok) throw new Error('Missing clip');
                    return response.arrayBuffer();
                })
                .then(function (bytes) { return audio.decodeAudioData(bytes); })
                .catch(function () { soundsByFile.delete(clip.file); return null; });
            soundsByFile.set(clip.file, request);
        }
        return soundsByFile.get(clip.file);
    }
    function hush() {
        stopRecording();
        var voice = currentVoice;
        currentVoice = null;
        if (!voice) return;
        clearTimeout(voice.timer);
        if (voice.source) {
            voice.source.onended = null;
            try { voice.source.stop(); } catch (e) {}
            voice.source.disconnect();
        }
    }
    async function playVoice(clip, force) {
        hush();
        $('sc-audio-note').hidden = true;
        if (!s.voice && !force) return;
        var voice = currentVoice = {};
        function unavailable() {
            if (currentVoice !== voice) return;
            hush();
            $('sc-audio-note').hidden = false;
        }
        try {
            if (!wakeAudio()) return unavailable();
            voice.timer = setTimeout(unavailable, 6000);
            var buffer = clip.pcm ? recordingBuffer(clip) : await loadClip(clip);
            // A mute, preview or new round can supersede either wait.
            if (currentVoice !== voice) return;
            if (audio.state !== 'running') await audio.resume();
            if (currentVoice !== voice) return;
            if (!buffer || audio.state !== 'running') return unavailable();
            var gain = audio.createGain(), source = voice.source = audio.createBufferSource();
            gain.gain.value = HEAT[s.heat].volume;
            source.buffer = buffer;
            source.connect(gain);
            gain.connect(limiter);
            source.onended = function () { if (currentVoice === voice) hush(); };
            // Leave a beat for the order bell. Guard against a suspended tab
            // swallowing the ended event and silencing all further alarms.
            var delay = s.noise && s.state === 'shouting' && s.shouts === 1 ? 0.75 : 0;
            source.start(audio.currentTime + delay);
            clearTimeout(voice.timer);
            voice.timer = setTimeout(unavailable, (delay + buffer.duration + 2) * 1000);
        } catch (e) { unavailable(); }
    }
    function showBubble(line, loud) {
        var bubble = $('sc-bubble');
        text('sc-line', line);
        bubble.hidden = false;
        bubble.classList.toggle('is-loud', loud);
        bubble.classList.remove('is-new');
        void bubble.offsetWidth;
        bubble.classList.add('is-new');
    }
    function shout() {
        var clip = hasOwnShouts() ? dealOwn('own', clips) : deal('chef', SHOUTS);
        var line = clip.line || ownLine(s.task.trim());
        showBubble(line, s.heat !== 'mild');
        playVoice(clip);
        return line;
    }

    /* ---------- the loop ---------- */
    function erupt() {
        setState('shouting');
        s.remaining = 0; s.worked += s.minutes * 60;
        play('whoosh'); play('bell', 0.15); play('clang', 0.5);
        sizzle(true);
        s.shouts = 1;
        s.nextShout = 0;
        var line = shout();
        announce('Time is up. ' + line + ' Press Yes, Chef to start the next round.');
        if (s.notify) sendNotification(line);
        render();
    }
    function tick() {
        var now = Date.now();
        if (s.state === 'cooking') {
            s.remaining = Math.max(0, (s.endAt - now) / 1000);
            if (!s.remaining) erupt(); else render();
        } else if (s.state === 'shouting' && !currentVoice) {
            // No limit on purpose. He stops when somebody answers him.
            if (!s.nextShout) s.nextShout = now + HEAT[s.heat].gap;
            else if (now >= s.nextShout) {
                s.nextShout = 0;
                s.shouts++;
                if (!s.voice || !$('sc-audio-note').hidden) play('bell');
                shout();
            }
        }
    }
    function cook(seconds) {
        if (wakeAudio() && s.voice && !hasOwnShouts()) SHOUTS.forEach(loadClip);
        $('sc-audio-note').hidden = true;
        s.remaining = seconds;
        s.endAt = Date.now() + seconds * 1000;
        setState('cooking');
        startHeart();
        render();
    }
    function yesChef() {
        s.rounds++;
        hush(); sizzle(false);
        addSticker(true);
        play('slap');
        $('sc-bubble').hidden = true;
        cook(s.minutes * 60);
        announce('Round ' + (s.rounds + 1) + ' started. ' + minutesText(s.minutes) + ' on the clock.');
    }
    function finish() {
        var wasShouting = s.state === 'shouting';
        if (wasShouting) s.rounds++;
        else s.worked += Math.max(0, s.minutes * 60 - s.remaining);
        hush(); sizzle(false); stopHeart();
        if (wasShouting) addSticker(false);
        setState('done');
        play('fizzle');
        $('sc-audio-note').hidden = true;
        showBubble('Service complete!', false);
        announce('Finished. Kitchen closed.');
        render();
    }
    function reset() {
        hush();
        s.rounds = 0; s.worked = 0; s.remaining = s.minutes * 60;
        $('sc-wall').textContent = '';
        showBubble(SHOUTS[0].line, false);
        setState('idle');
        render();
    }

    // A worker keeps the beat, because browsers slow down page timers in a background tab.
    var heart, fallbackHeart;
    function startHeart() {
        if (heart || fallbackHeart) return;
        try {
            var url = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},250)'], { type: 'text/javascript' }));
            heart = new Worker(url);
            heart.onmessage = tick;
            heart.onerror = function () { stopHeart(); fallbackHeart = setInterval(tick, 250); };
            URL.revokeObjectURL(url);
        } catch (e) { heart = null; fallbackHeart = setInterval(tick, 250); }
    }
    function stopHeart() {
        if (heart) { heart.terminate(); heart = null; }
        if (fallbackHeart) { clearInterval(fallbackHeart); fallbackHeart = null; }
    }

    /* ---------- stickers ---------- */
    // The stylesheet places these around the portrait. There is room for eight.
    var WALL_SPACE = 8;
    function addSticker(fresh) {
        var n = s.rounds - 1;
        if (n >= WALL_SPACE) return;
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#sc-s' + n % 5);
        svg.appendChild(use);
        svg.setAttribute('viewBox', '0 0 80 80');
        svg.style.setProperty('--tilt', (n * 37 % 34 - 17) + 'deg');
        if (fresh) svg.classList.add('is-new');
        $('sc-wall').appendChild(svg);
    }

    /* ---------- drawing the page ---------- */
    function setState(state) { s.state = state; root.dataset.state = state; }
    function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
    function text(id, value) { if ($(id).textContent !== value) $(id).textContent = value; }
    function render() {
        var busy = s.state === 'cooking' || s.state === 'paused' || s.state === 'shouting';
        var minutes = Math.round(s.worked / 60);
        root.dataset.heat = s.heat;
        // Snap the fire to twelve heights, so it climbs in cuts like everything else.
        var heat = busy ? 1 - s.remaining / (s.minutes * 60) : 0;
        root.style.setProperty('--heat', Math.floor(heat * 12) / 12);
        // Once he is done, the ticket shows the time you put in.
        var digits = formatTime(s.state === 'done' ? Math.floor(s.worked) : s.remaining);
        text('sc-digits', digits);
        $('sc-digits').classList.toggle('has-hours', digits.length > 5);
        text('sc-round', s.state === 'done' ? 'Kitchen closed' : 'Round ' + (s.rounds + 1));
        text('sc-tally', s.rounds ? s.rounds + (s.rounds === 1 ? ' round survived' : ' rounds survived') : minutesText(s.minutes) + ' a round');
        var task = s.task.trim();
        $('sc-reminder').hidden = !busy || !task;
        text('sc-reminder', task);
        text('sc-status', {
            idle: 'When time’s up, Gordon shouts.',
            cooking: 'Time’s up at ' + clock(s.endAt) + '.',
            paused: 'Paused. He is watching you.',
            shouting: 'Answer to start the next round.',
            done: minutes < 1 ? 'Less than a minute in the kitchen.' : minutes + (minutes === 1 ? ' minute' : ' minutes') + ' in the kitchen.'
        }[s.state]);
        text('sc-main-label', { idle: 'Start the clock', cooking: 'Pause', paused: 'Resume', shouting: 'Yes, Chef!', done: 'Start again' }[s.state]);
        $('sc-finish').hidden = !busy;
        $('sc-sample').hidden = s.state !== 'idle';
        $('sc-setup').hidden = s.state !== 'idle';
        document.title = s.state === 'shouting' ? 'BACK TO WORK! · Shouty Chef Timer'
            : s.state === 'cooking' || s.state === 'paused' ? formatTime(s.remaining) + ' · Shouty Chef Timer' : title;
    }

    /* ---------- notifications ---------- */
    function sendNotification(body) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        var options = { body: body, icon: '/assets/images/social/192.png', tag: 'cf-shouty-chef' };
        try { new Notification('Back to work!', options); }
        catch (e) {
            // Chrome on Android only allows these through the service worker.
            if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function (r) {
                if (r) r.showNotification('Back to work!', options);
            }).catch(function () {});
        }
    }
    function note(message) { $('sc-note').textContent = message; $('sc-note').hidden = !message; }
    function toggle(id, key, after) {
        var button = $(id);
        function draw() {
            button.setAttribute('aria-pressed', String(s[key]));
            if (key === 'voice') text('sc-sample', s.voice ? 'Play a clip' : 'Show caption');
        }
        button.addEventListener('click', function () { s[key] = !s[key]; draw(); save(); if (after) after(s[key], draw); });
        draw();
        return draw;
    }
    var drawVoice = toggle('sc-voice', 'voice', function (on) { if (!on) { hush(); $('sc-audio-note').hidden = true; } });
    toggle('sc-noise', 'noise', function (on) { sizzle(on && s.state === 'shouting'); if (on) play('bell'); });
    toggle('sc-notify', 'notify', function (on, draw) {
        note('');
        if (!on) return;
        function refuse(message) { s.notify = false; draw(); save(); note(message); }
        if (!('Notification' in window)) return refuse('This browser does not support notifications. He will still shout.');
        if (Notification.permission === 'denied') return refuse('Notifications are blocked for this site. You can allow them in your browser settings.');
        if (Notification.permission === 'granted') return;
        Notification.requestPermission().then(function (answer) {
            if (answer !== 'granted') refuse('Notifications stay off. He will still shout.');
        });
    });

    /* ---------- setup ---------- */
    function setMinutes(n) { s.minutes = n; s.remaining = n * 60; save(); render(); }
    document.querySelectorAll('[name="sc-minutes"]').forEach(function (radio) {
        radio.checked = radio.value === (s.custom ? 'custom' : String(s.minutes));
        radio.addEventListener('change', function () {
            s.custom = radio.value === 'custom';
            $('sc-custom').hidden = !s.custom;
            setMinutes(s.custom ? clampMinutes($('sc-custom-minutes').value, 20) : Number(radio.value));
        });
    });
    $('sc-custom').hidden = !s.custom;
    $('sc-custom-minutes').value = s.custom ? s.minutes : 20;
    $('sc-custom-minutes').addEventListener('input', function (e) { if (e.target.value) setMinutes(clampMinutes(e.target.value, 20)); });
    $('sc-custom-minutes').addEventListener('change', function (e) { e.target.value = clampMinutes(e.target.value, 20); setMinutes(Number(e.target.value)); });
    document.querySelectorAll('[name="sc-heat"]').forEach(function (radio) {
        radio.checked = radio.value === s.heat;
        radio.addEventListener('change', function () { s.heat = radio.value; save(); render(); });
    });
    $('sc-task').value = s.task;
    $('sc-task').addEventListener('input', function (e) { s.task = e.target.value; save(); });

    $('sc-main').addEventListener('click', function () {
        if (s.state === 'shouting') return yesChef();
        if (s.state === 'cooking') { tick(); if (s.state === 'cooking') { setState('paused'); stopHeart(); render(); announce('Paused with ' + formatTime(s.remaining) + ' left.'); } return; }
        if (s.state === 'paused') { cook(s.remaining); return announce('Back on the clock.'); }
        if (s.state === 'done') reset();
        hush();
        $('sc-bubble').hidden = true;
        play('whoosh');
        cook(s.minutes * 60);
        // The setup fields just folded away. Bring him back into view on a small screen.
        if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
        announce('The clock is running. ' + minutesText(s.minutes) + ' until he shouts.');
    });
    $('sc-finish').addEventListener('click', function () { finish(); $('sc-main').focus({ preventScroll: true }); });
    $('sc-sample').addEventListener('click', function () {
        announce(shout());
    });

    /* ---------- own shouts ----------
       Recorded here or added from a file, tidied to plain samples, and kept in
       this browser's IndexedDB. The timer never waits for any of it. */
    var canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    function shelf(mode, work) {
        return new Promise(function (resolve, reject) {
            setTimeout(function () { reject(new Error('slow')); }, 5000);
            var open = indexedDB.open(KEY, 1);
            open.onupgradeneeded = function () { open.result.createObjectStore('shouts', { keyPath: 'id', autoIncrement: true }); };
            open.onerror = function () { reject(open.error); };
            open.onsuccess = function () {
                var db = open.result, t, request;
                try { t = db.transaction('shouts', mode); request = work(t.objectStore('shouts')); }
                catch (e) { db.close(); return reject(e); }
                t.oncomplete = function () { db.close(); resolve(request.result); };
                t.onabort = function () { db.close(); reject(t.error); };
            };
        });
    }
    function ready() {
        return loading = loading || shelf('readonly', function (store) { return store.getAll(); }).then(function (rows) {
            rows.forEach(function (row) {
                if (!(row.pcm instanceof ArrayBuffer) || !row.pcm.byteLength) return;
                clips.push(row);
                addRow(row);
            });
        }).catch(function () {});
    }
    function forget(id) { shelf('readwrite', function (store) { return store.delete(id); }).catch(function () {}); }

    function tell(message) { text('sc-own-say', message); }
    function cue(message) { $('sc-own-cue').textContent = message; $('sc-own-cue').hidden = !message; }
    function release(stream) { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); }
    function drawOwn() {
        $('sc-own').hidden = !s.own;
        $('sc-record').hidden = !canRecord;
        text('sc-record', job ? 'Stop' : 'Record a shout');
        $('sc-record').classList.toggle('is-recording', !!job);
    }
    function endJob() {
        var ended = job;
        job = null;
        clearInterval(ended.timer);
        release(ended.stream);
        cue('');
        drawOwn();
    }
    function stopRecording() {
        if (!job) return;
        var recorder = job.recorder;
        if (recorder && recorder.state !== 'inactive') recorder.stop();
        else tell('Recording cancelled.');
        // The microphone goes off here, not when the recording has been saved.
        endJob();
    }
    function startRecorder(mine) {
        mine.recorder = new MediaRecorder(mine.stream);
        mine.recorder.ondataavailable = function (e) { if (e.data && e.data.size) mine.parts.push(e.data); };
        mine.recorder.onstop = function () {
            if (job === mine) endJob();
            new Blob(mine.parts).arrayBuffer().then(function (bytes) { addClip(bytes, false); });
        };
        mine.recorder.start();
    }
    function record() {
        if (job) return stopRecording();
        hush();
        var mine = job = { parts: [] };
        tell('');
        drawOwn();
        mine.timer = setTimeout(function () { tell('Waiting for the microphone. Your browser may ask you to allow it.'); }, 500);
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
            if (job !== mine) return release(stream); // Cancelled while the browser was asking.
            clearTimeout(mine.timer);
            mine.stream = stream;
            var left = 3;
            tell('Get ready. Shout in 3 seconds.');
            cue('3');
            mine.timer = setInterval(function () {
                left--;
                if (left > 0) return cue(String(left));
                if (!left) {
                    try { startRecorder(mine); } catch (e) { endJob(); return tell(micMessage('')); }
                    tell(''); // Nothing may be read aloud while the microphone is open.
                }
                if (left <= -MAX_SECONDS) return stopRecording();
                cue('Shout now! ' + (MAX_SECONDS + left));
            }, 1000);
        }).catch(function (e) {
            if (job !== mine) return;
            endJob();
            tell(micMessage(e && e.name));
        });
    }
    function addClip(bytes, fromFile) {
        return ready().then(function () {
            return new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes);
        }).then(function (sound) {
            var channels = [], i;
            for (i = 0; i < sound.numberOfChannels; i++) channels.push(sound.getChannelData(i));
            var tidy = tidyClip(channels, sound.sampleRate);
            if (!tidy) return tell('There was nothing to hear in that. Try again, a bit louder.');
            var clip = { n: nextNumber(clips), pcm: tidy.pcm.buffer };
            clips.push(clip);
            addRow(clip);
            return shelf('readwrite', function (store) { return store.add({ n: clip.n, pcm: clip.pcm }); }).then(function (id) {
                if (clips.indexOf(clip) < 0) return forget(id); // Deleted before it was saved.
                clip.id = id;
                tell('Saved as shout ' + clip.n + '.' + (tidy.cut ? ' He uses the first 15 seconds.' : ''));
            }, function () {
                if (clips.indexOf(clip) > -1) tell('Shout ' + clip.n + ' is ready, but this browser would not save it. It lasts until you close this page.');
            });
        }).catch(function () {
            tell(fromFile ? 'This browser cannot play that file. Try an .m4a or .mp3.' : 'That did not record. Try again, or add a file.');
        });
    }
    // Rows are added and removed one at a time, so the keyboard focus is never lost.
    function addRow(clip) {
        var row = document.createElement('li'), listen = document.createElement('button'), bin = document.createElement('button'), which = document.createElement('span');
        listen.type = bin.type = 'button';
        listen.className = 'sc-own-btn sc-clip-play';
        listen.textContent = 'Play shout ' + clip.n;
        listen.addEventListener('click', function () { playVoice(clip, true); });
        bin.className = 'sc-own-btn';
        which.className = 'sc-only';
        which.textContent = ' shout ' + clip.n;
        bin.append('Delete', which);
        bin.addEventListener('click', function () {
            hush();
            if (!window.confirm('Delete shout ' + clip.n + '? You cannot undo this.')) return;
            var near = row.nextElementSibling || row.previousElementSibling;
            clips.splice(clips.indexOf(clip), 1);
            (near ? near.lastElementChild : $(canRecord ? 'sc-record' : 'sc-add')).focus();
            row.remove();
            if (clip.id) forget(clip.id);
            tell('Deleted shout ' + clip.n + '.' + (clips.length ? '' : ' The chef will do it.'));
        });
        row.append(listen, bin);
        $('sc-clips').append(row);
    }
    $('sc-record').addEventListener('click', record);
    $('sc-add').addEventListener('click', function () { hush(); $('sc-file').click(); });
    $('sc-file').addEventListener('change', function (e) {
        var file = e.target.files[0];
        if (!file) return;
        if (file.size > 5 * 1024 * 1024) tell('That file is too big. Keep it under 5 MB.');
        else file.arrayBuffer().then(function (bytes) { return addClip(bytes, true); }, function () { tell('This browser cannot play that file. Try an .m4a or .mp3.'); });
        e.target.value = '';
    });
    document.querySelectorAll('[name="sc-who"]').forEach(function (radio) {
        radio.checked = radio.value === (s.own ? 'own' : 'chef');
        radio.addEventListener('change', function () {
            hush();
            s.own = radio.value === 'own';
            // Picking recordings and hearing nothing would look broken.
            if (s.own && !s.voice) { s.voice = true; drawVoice(); }
            save();
            drawOwn();
            if (s.own) ready().then(function () {
                if (!clips.length && !job) tell(canRecord ? 'No shouts yet, so the chef will do it.' : 'This browser cannot record here. Add a file instead.');
            });
        });
    });
    drawOwn();
    if (s.own) ready();

    /* ---------- lights, shared with the rest of the site ---------- */
    var lights = $('sc-lights');
    function drawLights() {
        var dark = document.documentElement.dataset.scheme === 'dark';
        $('sc-lights-label').textContent = dark ? 'Lights on' : 'Lights off';
        document.querySelector('meta[name="theme-color"]').content = dark ? '#17444a' : '#97d8cc';
    }
    lights.addEventListener('click', function () {
        var next = document.documentElement.dataset.scheme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.scheme = next;
        try { localStorage.setItem('cf-scheme', next); } catch (e) {}
        drawLights();
    });
    lights.hidden = false;
    drawLights();

    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) return tick();
        // Never leave a microphone open in a tab nobody can see. The permission prompt
        // itself can hide the page, so a job without a stream carries on.
        if (job && job.stream) stopRecording();
    });
    window.addEventListener('pagehide', hush);
    $('sc-main').disabled = false;
    render();
})();
