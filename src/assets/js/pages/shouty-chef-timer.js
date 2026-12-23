/* Gordon Ramsay Focus Timer. Short, captioned audio clips from this site.
   No video, speech synthesis or third-party player. */
(function () {
    'use strict';

    var SHOUTS = [
        { file: 'lamb-sauce', line: 'Where’s the lamb sauce?!' },
        { file: 'raw', line: 'It’s raw! What’s the matter with you?' },
        { file: 'get-out', line: 'Get out!' },
        { file: 'rotten', line: 'It’s rotten! Look! Look!' },
        { file: 'donkey', line: 'Donkey!' },
        { file: 'smell-it', line: 'Smell it!' },
        { file: 'making-me-mad', line: 'You’re making me mad!' },
        { file: 'teamwork', line: 'None of you are working as a team!' },
        { file: 'rubber', line: 'Rubber! Rubber! Rubber!' },
        { file: 'burnt-duck', line: 'The duck’s burnt!' },
        { file: 'leave-it', line: 'Oh my God! Leave it! Leave it! Leave it!' },
        { file: 'look-at-this', line: 'Look at this!' }
    ];
    var HEAT = {
        mild: { gap: 6500, volume: 0.5, interruptions: 1 },
        hot: { gap: 3600, volume: 0.8, interruptions: 2 },
        inferno: { gap: 1900, volume: 1, interruptions: 4 }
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

    if (typeof module === 'object' && module.exports) {
        module.exports = {
            SHOUTS: SHOUTS, HEAT: HEAT, clampMinutes: clampMinutes, formatTime: formatTime,
            clipUrl: clipUrl, createBag: createBag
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
        heat: Object.prototype.hasOwnProperty.call(HEAT, saved.heat) ? saved.heat : 'hot',
        task: typeof saved.task === 'string' ? saved.task.slice(0, 60) : '',
        voice: saved.voice !== false,
        noise: saved.noise !== false,
        notify: saved.notify === true && 'Notification' in window && Notification.permission === 'granted',
        remaining: 0, endAt: 0, rounds: 0, worked: 0,
        shouts: 0, nextShout: 0, interruptions: [], hideCaptionAt: 0
    };
    s.custom = saved.custom === true || PRESETS.indexOf(s.minutes) < 0;
    s.remaining = s.minutes * 60;

    var $ = function (id) { return document.getElementById(id); };
    var root = $('shouty-chef');
    var deal = createBag(Math.random);
    var title = document.title;

    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify({
                minutes: s.minutes, custom: s.custom, heat: s.heat, task: s.task,
                voice: s.voice, noise: s.noise, notify: s.notify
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
            if (!audio || audio.state === 'closed') {
                audio = new (window.AudioContext || window.webkitAudioContext)();
                limiter = audio.createDynamicsCompressor();
                out = audio.createGain();
                out.gain.value = s.noise ? 0.55 : 0;
                out.connect(limiter);
                limiter.connect(audio.destination);
                noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
                var data = noiseBuffer.getChannelData(0);
                for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            }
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
        burner: function (t) { hiss(t, 0.9, 0.9, 180, 2600); hiss(t, 1.3, 0.5, 90, 420, 'lowpass'); },
        // A dropped pan: partials that do not line up, then a wobble as it settles.
        clang: function (t) {
            [311, 743, 1187, 1826, 2711].forEach(function (f, i) { tone('triangle', f * (0.96 + Math.random() * 0.08), t, 0.9 - i * 0.12, 0.3 / (i + 1)); });
            [0.22, 0.36, 0.46, 0.53].forEach(function (d) { tone('triangle', 640, t + d, 0.09, 0.13); });
        },
        bell: function (t) { [0, 0.16].forEach(function (d) { tone('sine', 2093, t + d, 1.1, 0.3); tone('sine', 5274, t + d, 0.5, 0.08); }); },
        chop: function (t) { hiss(t, 0.045, 0.55, 2800, 450); tone('triangle', 260, t, 0.085, 0.45, 110); },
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
       these public files. A failed request can be retried on the next round. */
    var soundsByFile = new Map();
    var currentVoice = null;
    function loadClip(clip) {
        if (!soundsByFile.has(clip.file)) {
            var request = fetch(clipUrl(clip), { mode: 'same-origin' })
                .then(function (response) {
                    if (!response.ok) throw new Error('Missing clip');
                    return response.arrayBuffer();
                })
                .then(function (bytes) {
                    if (window.AudioContext) return audio.decodeAudioData(bytes);
                    // Support callback-only decoding in older WebKit.
                    return new Promise(function (resolve, reject) { audio.decodeAudioData(bytes, resolve, reject); });
                })
                .catch(function () { soundsByFile.delete(clip.file); return null; });
            soundsByFile.set(clip.file, request);
        }
        return soundsByFile.get(clip.file);
    }
    function hush() {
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
    async function playVoice(clip) {
        hush();
        $('sc-audio-note').hidden = true;
        if (!s.voice) return;
        var voice = currentVoice = {};
        function unavailable() {
            if (currentVoice !== voice) return;
            hush();
            $('sc-audio-note').hidden = false;
        }
        try {
            if (!wakeAudio()) return unavailable();
            voice.timer = setTimeout(unavailable, 6000);
            var buffer = await loadClip(clip);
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
        var clip = deal('chef', SHOUTS);
        var line = clip.line;
        showBubble(line, s.heat !== 'mild');
        if (s.state === 'cooking') s.hideCaptionAt = Date.now() + 5500;
        playVoice(clip);
        return line;
    }

    /* ---------- the loop ---------- */
    function checkIn(now) {
        if (s.hideCaptionAt && now >= s.hideCaptionAt && !currentVoice) {
            $('sc-bubble').hidden = true;
            s.hideCaptionAt = 0;
        }
        // Discard missed cues after a sleeping tab. Never talk over a tap on Gordon.
        while (s.interruptions.length && s.remaining <= s.interruptions[0]) {
            var due = s.interruptions.shift();
            if (due - s.remaining <= 3 && !currentVoice && !s.hideCaptionAt) announce(shout());
        }
    }
    function erupt() {
        setState('shouting');
        s.remaining = 0; s.worked += s.minutes * 60;
        play('burner'); play('bell', 0.15); play('clang', 0.5);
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
            if (!s.remaining) return erupt();
            checkIn(now);
            render();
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
        // Store time remaining at each cue so pausing never moves or repeats it.
        if (s.state !== 'paused') {
            var count = HEAT[s.heat].interruptions;
            s.interruptions = [];
            for (var i = count; i > 0; i--) s.interruptions.push(seconds * i / (count + 1));
        }
        hush();
        s.hideCaptionAt = 0;
        $('sc-bubble').hidden = true;
        if (wakeAudio() && s.voice) SHOUTS.forEach(loadClip);
        $('sc-audio-note').hidden = true;
        s.remaining = seconds;
        s.endAt = Date.now() + seconds * 1000;
        setState('cooking');
        startHeart();
        render();
    }
    function yesChef() {
        s.rounds++;
        sizzle(false);
        addSticker(true);
        play('chop');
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
            idle: 'Gordon interrupts ' + { mild: 'once', hot: 'twice', inferno: 'four times' }[s.heat] + ' before zero.',
            cooking: 'Time’s up at ' + clock(s.endAt) + '.',
            paused: 'Paused. He is watching you.',
            shouting: 'Answer to start the next round.',
            done: minutes < 1 ? 'Less than a minute in the kitchen.' : minutes + (minutes === 1 ? ' minute' : ' minutes') + ' in the kitchen.'
        }[s.state]);
        text('sc-main-label', { idle: 'Start the clock', cooking: 'Pause', paused: 'Resume', shouting: 'Yes, Chef!', done: 'Start again' }[s.state]);
        $('sc-finish').hidden = !busy;
        $('sc-sample').hidden = s.state !== 'idle';
        $('sc-setup').hidden = s.state !== 'idle';
        document.title = s.state === 'shouting' ? 'Yes, Chef! · Gordon Ramsay Focus Timer'
            : s.state === 'cooking' || s.state === 'paused' ? formatTime(s.remaining) + ' · Gordon Ramsay Focus Timer' : title;
    }

    /* ---------- notifications ---------- */
    function sendNotification(body) {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;
        var options = { body: body, icon: '/assets/images/apps/gordon-ramsay-timer.png', tag: 'cf-shouty-chef', silent: true };
        try { new Notification('Gordon Ramsay Focus Timer', options); }
        catch (e) {
            // Chrome on Android only allows these through the service worker.
            if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function (r) {
                if (r) r.showNotification('Gordon Ramsay Focus Timer', options);
            }).catch(function () {});
        }
    }
    function note(message) { $('sc-note').textContent = message; $('sc-note').hidden = !message; }
    function toggle(id, key, after) {
        var button = $(id);
        function draw() {
            button.setAttribute('aria-pressed', String(s[key]));
            if (key === 'voice') {
                text('sc-sample', s.voice ? 'Hear Gordon' : 'Show caption');
                $('sc-gordon').setAttribute('aria-label', s.voice ? 'Play a Gordon Ramsay clip' : 'Show a Gordon Ramsay caption');
            }
        }
        button.addEventListener('click', function () { s[key] = !s[key]; draw(); save(); if (after) after(s[key], draw); });
        draw();
    }
    toggle('sc-voice', 'voice', function (on) { if (!on) { hush(); $('sc-audio-note').hidden = true; } });
    toggle('sc-noise', 'noise', function (on) {
        if (out) out.gain.value = on ? 0.55 : 0;
        sizzle(on && s.state === 'shouting');
        if (on) play('bell');
    });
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
        if (s.state === 'cooking') {
            tick();
            if (s.state !== 'cooking') return;
            setState('paused');
            stopHeart();
            hush();
            $('sc-bubble').hidden = true;
            render();
            return announce('Paused with ' + formatTime(s.remaining) + ' left.');
        }
        if (s.state === 'paused') { cook(s.remaining); return announce('Back on the clock.'); }
        if (s.state === 'done') reset();
        play('burner');
        cook(s.minutes * 60);
        // The setup fields just folded away. Bring him back into view on a small screen.
        if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
        announce('The clock is running. ' + minutesText(s.minutes) + ' on the clock.');
    });
    $('sc-finish').addEventListener('click', function () { finish(); $('sc-main').focus({ preventScroll: true }); });
    function previewClip() {
        if (s.state === 'shouting') {
            s.shouts++;
            s.nextShout = 0;
        }
        announce(shout());
    }
    $('sc-sample').addEventListener('click', previewClip);
    $('sc-gordon').addEventListener('click', previewClip);

    /* Share only the public page. The task and running clock stay on this device. */
    var share = $('sc-share'), shareWrap = $('sc-share-wrap'), shareOptions = $('sc-share-options');
    var shareUrl = $('sc-share-url');
    function showShareOptions(open) {
        shareOptions.hidden = !open;
        share.setAttribute('aria-expanded', String(open));
        text('sc-share-status', '');
        shareUrl.hidden = true;
    }
    share.addEventListener('click', function () { showShareOptions(shareOptions.hidden); });
    $('sc-more').hidden = typeof navigator.share !== 'function';
    $('sc-more').addEventListener('click', async function () {
        try {
            await navigator.share({ title: 'Gordon Ramsay Focus Timer', url: shareUrl.value });
            showShareOptions(false);
            share.focus();
        } catch (error) {
            if (error.name !== 'AbortError') text('sc-share-status', 'Try Copy link or choose a service above.');
        }
    });
    $('sc-copy').addEventListener('click', async function () {
        try {
            await navigator.clipboard.writeText(shareUrl.value);
            text('sc-share-status', 'Link copied!');
            shareUrl.hidden = true;
        } catch (error) {
            if (shareOptions.hidden) return;
            text('sc-share-status', 'Copy the link below.');
            shareUrl.hidden = false;
            shareUrl.focus();
            shareUrl.select();
        }
    });
    shareWrap.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || shareOptions.hidden) return;
        showShareOptions(false);
        share.focus();
    });
    function dismissShare(event) {
        if (!shareOptions.hidden && !shareWrap.contains(event.target)) showShareOptions(false);
    }
    document.addEventListener('click', dismissShare);
    document.addEventListener('focusin', dismissShare);
    shareWrap.hidden = false;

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

    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    window.addEventListener('pagehide', function () { hush(); sizzle(false); });
    $('sc-main').disabled = false;
    render();
})();
