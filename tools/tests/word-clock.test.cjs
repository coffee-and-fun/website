const test = require('node:test');
const assert = require('node:assert/strict');
const { rows, wordsFor, readSettings, clockTime } = require('../../src/assets/js/pages/word-clock.js');

test('the face reads in order, with the right corner lights for all 1,440 minutes', () => {
  assert.equal(rows.length, 10);
  assert.ok(rows.every(row => /^[A-Z]{11}$/.test(row)));
  const face = rows.join('');
  const hourNames = 'twelve one two three four five six seven eight nine ten eleven'.split(' ');
  const wording = [
    '', 'five past ', 'ten past ', 'a quarter past ', 'twenty past ', 'twenty five past ',
    'half past ', 'twenty five to ', 'twenty to ', 'a quarter to ', 'ten to ', 'five to '
  ];
  for (let minute = 0; minute < 1440; minute++) {
    const result = wordsFor(Math.floor(minute / 60), minute % 60);
    const block = Math.floor(minute / 5) % 12;
    const hour = Math.floor((minute + 25) / 60) % 12;
    const phrase = 'It is ' + wording[block] + hourNames[hour] + (block ? '' : ' o’clock');
    assert.equal(result.phrase, phrase);
    const visible = [...face].filter((_, index) => result.lit.has(index)).join('');
    assert.equal(visible, phrase.toUpperCase().replace(/[^A-Z]/g, ''), 'Minute ' + minute);
    assert.equal(result.dots, minute % 5);
  }
});

test('five and ten have distinct minute and hour positions', () => {
  assert.equal(wordsFor(5, 5).lit.size, 'ITISFIVEPASTFIVE'.length);
  assert.equal(wordsFor(9, 54).lit.size, 'ITISTENTOTEN'.length);
  assert.equal(wordsFor(23, 59).phrase, 'It is five to twelve');
  assert.equal(wordsFor(0, 0).phrase, 'It is twelve o’clock');
});

test('settings preserve the old switches and ignore malformed or obsolete choices', () => {
  const defaults = readSettings(null);
  assert.deepEqual(readSettings({ use24Hour: true, smoothTransitions: false }),
    { ...defaults, use24Hour: true, smoothTransitions: false });
  assert.deepEqual(readSettings({ light: 'constructor', finish: 'toString', font: 2,
    use24Hour: 'false', zone: 'not/a_zone', showDate: 0, dots: null }), defaults);
  const saved = { ...defaults, finish: 'midnight', light: 'sky', font: 'serif', zone: 'UTC', dots: false };
  assert.deepEqual(readSettings(saved), saved);
});

test('midnight and noon agree on the dial and in the optional digital readout', () => {
  const day = new Date('2026-12-24T00:00:00Z');
  const options = { ...readSettings(), zone: 'UTC' };
  const twelveHour = clockTime(options);
  const twentyFour = clockTime({ ...options, use24Hour: true, seconds: false });
  assert.equal(twelveHour(day).digital, '12:00:00 AM');
  assert.equal(twentyFour(day).digital, '00:00');
  day.setUTCHours(12, 32, 19);
  assert.equal(twelveHour(day).digital, '12:32:19 PM');
  assert.equal(twentyFour(day).digital, '12:32');
  assert.equal(twelveHour(day).exact, '12:32 PM');
});

test('the chosen zone controls the date, digits and words across DST and day boundaries', () => {
  const central = clockTime({ ...readSettings(), zone: 'America/Chicago' });
  const late = central(new Date('2026-12-24T01:32:00Z'));
  assert.equal(late.date, 'Wednesday, December 23, 2026');
  assert.equal(late.digital, '7:32:00 PM');
  assert.equal(wordsFor(late.hour, late.minute).phrase, 'It is half past seven');
  assert.equal(central(new Date('2026-03-08T07:59:59Z')).digital, '1:59:59 AM');
  assert.equal(central(new Date('2026-03-08T08:00:00Z')).digital, '3:00:00 AM');
});
