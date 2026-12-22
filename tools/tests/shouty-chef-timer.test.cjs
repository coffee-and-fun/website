const test = require('node:test');
const assert = require('node:assert/strict');
const chef = require('../../src/assets/js/pages/shouty-chef-timer.js');

test('every heat has plenty to say with or without a task', () => {
    for (const heat of Object.keys(chef.HEAT)) {
        const without = chef.usableLines(heat, ''), all = chef.usableLines(heat, 'the invoice');
        assert.ok(without.length >= 8, heat);
        assert.ok(all.length > without.length, heat);
        assert.ok(without.every(line => !line.includes('{task}')), heat);
    }
});

test('lines fit the bubble, and only Inferno is bleeped', () => {
    for (const [heat, lines] of Object.entries(chef.LINES)) {
        assert.equal(new Set(lines).size, lines.length, heat);
        for (const line of lines) {
            assert.ok(line.length <= 85, line);
            assert.equal(line.replace(/\{task\}|\{mins\}|\[bleep\]/g, '').match(/[{}[\]]/), null, line);
            if (heat !== 'inferno') assert.ok(!line.includes('[bleep]'), line);
        }
    }
});

test('the task and interval read naturally anywhere in a line', () => {
    assert.equal(chef.fillLine('{task}! Now!', 'the invoice', 15), 'The invoice! Now!');
    assert.equal(chef.fillLine('{mins}! And nothing!', '', 60), 'An hour! And nothing!');
    assert.equal(chef.fillLine('Where is {task}? I ordered it {mins} ago!', 'my $& essay', 1), 'Where is my $& essay? I ordered it 1 minute ago!');
});

test('no line repeats until the whole pile is used, even across a reshuffle', () => {
    let seed = 3;
    const deal = chef.createBag(() => (seed = seed * 16807 % 2147483647) / 2147483647);
    const lines = chef.usableLines('hot', '');
    let last = '';
    for (let round = 0; round < 40; round++) {
        const seen = new Set();
        for (let i = 0; i < lines.length; i++) {
            const line = deal('hot', lines);
            assert.notEqual(line, last);
            last = line;
            seen.add(line);
        }
        assert.equal(seen.size, lines.length);
    }
});

test('bleeps are spoken as tones, in order', () => {
    assert.deepEqual(chef.splitBleeps('Back to [bleep] work!'), [{ text: 'Back to' }, { bleep: true }, { text: 'work!' }]);
    assert.deepEqual(chef.splitBleeps('Still not cooking! [bleep]!'), [{ text: 'Still not cooking!' }, { bleep: true }]);
});

test('custom minutes stay in range and long rounds show hours', () => {
    assert.deepEqual([chef.clampMinutes('', 20), chef.clampMinutes('0', 20), chef.clampMinutes('999', 20), chef.clampMinutes('7.4', 20)], [20, 1, 180, 7]);
    assert.deepEqual([chef.formatTime(900), chef.formatTime(0.2), chef.formatTime(3661), chef.formatTime(-4)], ['15:00', '00:01', '1:01:01', '00:00']);
});
