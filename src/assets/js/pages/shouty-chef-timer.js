/* Shouty Chef Timer.
   Every line, drawing and sound here is original. There are no audio files: the
   kitchen is synthesized with Web Audio, and the lines are read by a voice that
   is already installed on the device. Nothing is sent anywhere. */
(function () {
    'use strict';

    /* ---------- the menu ----------
       {task}  what the person typed. The line is skipped when that is empty.
       {mins}  the interval, for example "15 minutes".
       [bleep] the censor tone. Keep every insult about the work. */
    var LINES = {
        mild: [
            'That tab has nothing to do with work. I can smell it from here.',
            'Still on the first paragraph? I have watched stock reduce faster.',
            'Lovely break. Shame nobody ordered one.',
            'You have been stirring that idea for ages. Serve it.',
            'I asked for progress and you have plated me a shrug.',
            'Your to-do list has gone cold. Reheat it.',
            'That is not a plan. That is a garnish.',
            'Chop chop. That is not a figure of speech, it is a schedule.',
            '{mins}, and the cutting board is still spotless. Interesting.',
            'Table six is still waiting for {task}. They have started eating the menu.',
            'How is {task} coming along? Blink twice if you have started.'
        ],
        hot: [
            '{mins}! And all you have made is eye contact with your phone!',
            'Put the phone down! It is not an ingredient!',
            'You have more tabs open than I have burners!',
            'That deadline is on fire and you are toasting marshmallows on it!',
            'I have met frozen peas with more urgency!',
            'This draft is so thin I can read the table through it!',
            'You call that focus? My sieve holds more!',
            'Stop seasoning the email and send it!',
            'Who is cooking in here? Because it is certainly not you!',
            'That is not multitasking! That is dropping two plates at once!',
            'The only thing rising in this kitchen is my temperature!',
            'Where is {task}? I ordered it {mins} ago!',
            '{task}! On the counter! Now!'
        ],
        inferno: [
            'Get back to [bleep] work before I put you on the dessert menu!',
            'What the [bleep] is that? A spreadsheet or a cry for help?',
            'You absolute [bleep] teaspoon! Move!',
            'I have scraped things off this [bleep] grill with more ambition!',
            'You tidied the desk again? [bleep] the desk!',
            'If dawdling had a star rating, you would have [bleep] five!',
            'Shut that tab! Shut that tab! Shut that [bleep] tab!',
            'You soggy [bleep] breadstick! The deadline is boiling over!',
            'I could grow the [bleep] wheat faster than you write that email!',
            '{mins}! I have hard-boiled a [bleep] ostrich egg in less!',
            'Where the [bleep] is {task}?',
            'One job! {task}! One! [bleep]! Job!'
        ]
    };
    var GREETING = 'Well? Are we cooking or not?';
    var REPLIES = ['Better! Move!', 'That is the spirit. Go!', 'Did I say stop? Go!', 'Finally! Somebody can hear!', 'Good. Now cook!'];
    var GOODBYES = [
        'Fine. That was edible.',
        'Not bad. Do not let it go to your head.',
        'Kitchen is closed. You did all right.',
        'I have seen worse. Today, even.'
    ];
    var HEAT = {
        mild: { gap: 6500, rate: 0.98, pitch: 0.7, loud: false },
        hot: { gap: 3600, rate: 1.12, pitch: 0.75, loud: true },
        inferno: { gap: 1900, rate: 1.22, pitch: 0.8, loud: true }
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
    function fillLine(line, task, minutes) {
        var when = minutesText(minutes);
        var filled = line.replace('{mins}', function (_, at) { return at ? when.replace('An hour', 'an hour') : when; });
        return filled.replace('{task}', function (_, at) {
            return at ? task : task.charAt(0).toUpperCase() + task.slice(1);
        });
    }
    // Deals every line once before repeating, and never the same one twice running.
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
    function splitBleeps(line) {
        return line.split('[bleep]').reduce(function (out, text, i) {
            if (i) out.push({ bleep: true });
            if (/[\p{L}\p{N}]/u.test(text)) out.push({ text: text.trim() });
            return out;
        }, []);
    }
    function usableLines(heat, task) {
        return LINES[heat].filter(function (l) { return task || l.indexOf('{task}') < 0; });
    }

    if (typeof module === 'object' && module.exports) {
        module.exports = {
            LINES: LINES, HEAT: HEAT, clampMinutes: clampMinutes, formatTime: formatTime,
            fillLine: fillLine, createBag: createBag, splitBleeps: splitBleeps, usableLines: usableLines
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
        heat: HEAT[saved.heat] ? saved.heat : 'hot',
        task: typeof saved.task === 'string' ? saved.task.slice(0, 60) : '',
        voice: saved.voice !== false,
        noise: saved.noise !== false,
        notify: saved.notify === true && 'Notification' in window && Notification.permission === 'granted',
        remaining: 0, endAt: 0, rounds: 0, worked: 0,
        shouts: 0, talking: false, talkUntil: 0, nextShout: 0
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
    var audio, out, noiseBuffer, sizzleNodes;
    function wakeAudio() {
        try {
            if (!audio) {
                audio = new (window.AudioContext || window.webkitAudioContext)();
                var limiter = audio.createDynamicsCompressor();
                out = audio.createGain();
                out.gain.value = 0.55;
                out.connect(limiter);
                limiter.connect(audio.destination);
                noiseBuffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
                var data = noiseBuffer.getChannelData(0);
                for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
            }
            if (audio.state === 'suspended') audio.resume();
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
        steam: function (t) { tone('sine', 1500, t, 1.1, 0.12, 2300); hiss(t, 1.1, 0.35, 3000, 6500, 'highpass'); },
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

    /* ---------- the voice ---------- */
    var talkId = 0;
    function pickVoice() {
        if (!('speechSynthesis' in window)) return null;
        // Some browsers offer voices that send the text to a server. Skip those.
        var voices = speechSynthesis.getVoices().filter(function (v) { return v.localService && /^en/i.test(v.lang); });
        var liked = /Daniel|Arthur|Oliver|George|Ryan|Rishi|Lee|Aaron|David|Mark/i;
        return voices.filter(function (v) { return liked.test(v.name); })[0] || voices[0] || null;
    }
    // Furious mumbling, for a device with no voice of its own. One growl per syllable or so.
    function grumble(text, done) {
        var t = audio.currentTime + 0.03, beats = Math.min(26, Math.max(4, Math.round(text.length / 4)));
        for (var i = 0; i < beats; i++) {
            var o = audio.createOscillator(), f = audio.createBiquadFilter(), at = t + i * 0.125;
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(130 + Math.random() * 90, at);
            o.frequency.linearRampToValueAtTime(95 + Math.random() * 60, at + 0.11);
            f.type = 'bandpass'; f.Q.value = 3.5;
            f.frequency.setValueAtTime(450 + Math.random() * 900, at);
            f.frequency.linearRampToValueAtTime(400 + Math.random() * 1200, at + 0.11);
            o.connect(f); f.connect(envelope(at, 0.85, 0.015, 0.118));
            o.start(at); o.stop(at + 0.13);
        }
        setTimeout(done, beats * 125 + 60);
    }
    function bleep(done) {
        if (!wakeAudio()) return done();
        tone('sine', 1000, audio.currentTime + 0.01, 0.42, 0.4);
        setTimeout(done, 430);
    }
    function hush() {
        talkId++;
        s.talking = false;
        root.classList.remove('is-talking', 'sc-sampling');
        if ('speechSynthesis' in window) speechSynthesis.cancel();
    }
    function speak(line) {
        hush();
        var id = talkId, parts = splitBleeps(line), voice = s.voice ? pickVoice() : null, heat = HEAT[s.heat];
        // The bubble stays up long enough to read, even with every sound off.
        s.talkUntil = Date.now() + 1400 + line.length * 45;
        s.talking = true;
        root.classList.add('is-talking');
        function finish() {
            if (id !== talkId) return;
            s.talking = false;
            root.classList.remove('is-talking', 'sc-sampling');
        }
        function next() {
            if (id !== talkId) return;
            var part = parts.shift();
            if (!part) return finish();
            if (part.bleep) return s.voice ? bleep(next) : next();
            if (!voice) return s.voice && wakeAudio() ? grumble(part.text, next) : next();
            var u = new SpeechSynthesisUtterance(part.text), moved = false;
            var on = function () { if (!moved) { moved = true; next(); } };
            u.voice = voice; u.lang = voice.lang; u.rate = heat.rate; u.pitch = heat.pitch;
            u.onend = u.onerror = on;
            speechSynthesis.speak(u);
            // Engines sometimes drop the end event. Do not leave him stuck mid-rant.
            setTimeout(on, 2500 + part.text.length * 110);
        }
        if (s.voice) next();
        else setTimeout(finish, Math.max(0, s.talkUntil - Date.now()));
    }

    /* ---------- what he says ---------- */
    function showBubble(line, loud) {
        var p = $('sc-line'), bubble = $('sc-bubble');
        p.textContent = '';
        line.split('[bleep]').forEach(function (text, i) {
            if (i) {
                var b = document.createElement('span'), sr = document.createElement('span');
                b.className = 'sc-bleep'; b.setAttribute('aria-hidden', 'true');
                b.textContent = ['#@!%', '%&#!', '@#$!'][i % 3];
                sr.className = 'sc-only'; sr.textContent = 'bleep';
                p.append(b, sr);
            }
            p.append(text);
        });
        bubble.hidden = false;
        bubble.classList.toggle('is-loud', loud);
        bubble.classList.remove('is-new');
        void bubble.offsetWidth;
        bubble.classList.add('is-new');
    }
    function nextLine() {
        var task = s.task.trim();
        return fillLine(deal(s.heat + (task ? '+' : ''), usableLines(s.heat, task)), task, s.minutes);
    }
    function shout() {
        var line = nextLine();
        s.shouts++;
        showBubble(line, HEAT[s.heat].loud);
        if (s.shouts > 1) play(s.shouts % 3 ? 'clang' : 'steam');
        speak(line);
        s.nextShout = 0;
        return line;
    }

    /* ---------- the loop ---------- */
    function erupt() {
        setState('shouting');
        s.remaining = 0; s.shouts = 0; s.worked += s.minutes * 60;
        play('whoosh'); play('bell', 0.15); play('clang', 0.5);
        sizzle(true);
        var line = shout(), plain = line.replace(/\[bleep\]/g, 'bleep');
        announce('Time is up. ' + plain + ' Press Yes, Chef to start the next round.');
        if (s.notify) sendNotification(line.replace(/\[bleep\]/g, '#@!%'));
        render();
    }
    function tick() {
        var now = Date.now();
        if (s.state === 'cooking') {
            s.remaining = Math.max(0, (s.endAt - now) / 1000);
            if (!s.remaining) erupt(); else render();
        } else if (s.state === 'shouting' && !s.talking && now >= s.talkUntil) {
            // No limit on purpose. He stops when somebody answers him.
            if (!s.nextShout) s.nextShout = now + HEAT[s.heat].gap;
            else if (now >= s.nextShout) shout();
        }
    }
    function cook(seconds) {
        wakeAudio();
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
        var reply = REPLIES[(s.rounds - 1) % REPLIES.length];
        cook(s.minutes * 60);
        showBubble(reply, false);
        clearTimeout(yesChef.timer);
        yesChef.timer = setTimeout(function () { if (s.state === 'cooking') $('sc-bubble').hidden = true; }, 3200);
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
        var line = deal('bye', GOODBYES);
        showBubble(line, false);
        if (s.voice) speak(line);
        announce('Finished. ' + line);
        render();
    }
    function reset() {
        hush();
        s.rounds = 0; s.worked = 0; s.remaining = s.minutes * 60;
        $('sc-wall').textContent = '';
        showBubble(GREETING, false);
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
    // The stylesheet places these around his hat. There is room for eight.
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
        text('sc-digits', formatTime(s.state === 'done' ? Math.floor(s.worked) : s.remaining));
        text('sc-round', s.state === 'done' ? 'Kitchen closed' : 'Round ' + (s.rounds + 1));
        text('sc-tally', s.rounds ? s.rounds + (s.rounds === 1 ? ' round survived' : ' rounds survived') : minutesText(s.minutes) + ' a round');
        text('sc-status', {
            idle: 'He starts shouting when this hits zero.',
            cooking: 'He goes off at ' + clock(s.endAt) + '.',
            paused: 'Paused. He is watching you.',
            shouting: 'He will not stop until you answer.',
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
        function draw() { button.setAttribute('aria-pressed', String(s[key])); }
        button.addEventListener('click', function () { s[key] = !s[key]; draw(); save(); if (after) after(s[key], draw); });
        draw();
    }
    toggle('sc-voice', 'voice', function (on) { if (!on && 'speechSynthesis' in window) speechSynthesis.cancel(); });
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
        wakeAudio(); play('clang');
        var line = nextLine();
        showBubble(line, HEAT[s.heat].loud);
        speak(line);
        root.classList.add('sc-sampling');
        announce(line.replace(/\[bleep\]/g, 'bleep'));
    });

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
    window.addEventListener('pagehide', function () { if ('speechSynthesis' in window) speechSynthesis.cancel(); });
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
    $('sc-main').disabled = false;
    render();
})();
