import { test } from 'node:test';
import assert from 'node:assert/strict';
import { socialPath, previewLabel } from '../social-path.mjs';

test('stable URLs for the homepage, 404, and nested or similarly named pages', () => {
  const base = '/assets/images/social/';
  assert.equal(socialPath('/'), base + 'pages/home.png');
  assert.equal(socialPath('/404.html'), base + 'pages/404-tournament.png');
  assert.equal(socialPath('/help/'), base + 'pages/help.png');
  assert.equal(socialPath('/fpl/gameweek-2/'), base + 'pages/fpl-gameweek-2.png');
  assert.equal(socialPath('/help/contrast-checker/'), base + 'help/contrast-checker.png');
  assert.equal(socialPath('/blog/contrast-checker/'), base + 'blog/contrast-checker.png');
  assert.throws(() => socialPath('/../other/'));
});

test('the preview omits decorative emoji without dropping accents or punctuation', () => {
  assert.equal(previewLabel('☕  Café & Fun  🎉'), 'Café & Fun');
});
