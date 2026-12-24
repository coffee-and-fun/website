const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../../src/assets/js/pages/tweet-cleanup.js'), 'utf8');

function builder(writeText) {
  let options;
  vm.runInNewContext(source, {
    Vue: { createApp: config => ({ mount() { options = config; } }) },
    document: { documentElement: { dataset: {} } },
    navigator: { clipboard: { writeText } },
    setTimeout() {}, clearTimeout() {}
  });
  const app = { ...options.data(), ...options.methods, $nextTick() {} };
  for (const [name, get] of Object.entries(options.computed)) Object.defineProperty(app, name, { get });
  return app;
}

// Run the exact text a visitor would copy, with only simulated buttons and timers.
async function simulate(app, { url = 'https://x.com/me', profile = '/me', accept = true, menu = 'Delete',
  confirmation = 'Delete', buttons = 1, navigate = false } = {}) {
  const clicks = [], prompts = [], delays = [];
  const location = new URL(url);
  const button = (name, textContent) => ({
    isConnected: true, textContent,
    click() { clicks.push(name); }
  });
  await vm.runInNewContext(app.script, {
    location,
    window: { confirm(message) { prompts.push(message); return accept; }, scrollBy() {} },
    setTimeout(callback, ms) {
      delays.push(ms);
      if (navigate) location.pathname = '/someone-else';
      callback();
    },
    document: {
      body: button('dismiss'),
      querySelector(selector) {
        switch (selector) {
          case '[data-testid="AppTabBar_Profile_Link"]': return profile && { pathname: profile };
          case '[data-testid="unretweetConfirm"]': return button('undo');
          case '[data-testid="Dropdown"] [role="menuitem"]': return button('delete', menu);
          case '[data-testid="confirmationSheetConfirm"]': return button('confirm', confirmation);
          default: throw new Error(selector);
        }
      },
      querySelectorAll(selector) {
        const name = selector.match(/^\[data-testid="(unlike|unretweet|caret)"\]$/)[1];
        return Array.from({ length: buttons }, () => button(name));
      }
    }
  });
  return { clicks, prompts, delays };
}

test('all selections preview and copy the exact same script, with no output for an empty selection', async () => {
  let copied;
  const app = builder(source => { copied = source; });
  for (let flags = 0; flags < 8; flags++) {
    app.targets = { retweets: !!(flags & 1), likes: !!(flags & 2), tweets: !!(flags & 4) };
    await app.copyScript();
    if (!flags) {
      assert.equal(app.script, '');
      assert.equal(copied, undefined);
    } else {
      assert.equal(copied, app.script);
      assert.equal(app.preview.map(part => part.text).join(''), copied);
      assert.doesNotThrow(() => new vm.Script(copied));
    }
  }
  await app.reset();
  assert.equal(app.targets.retweets, true);
  assert.equal(app.targets.likes || app.targets.tweets || app.copied, false);
});

test('advanced settings reject blanks, fractions and out-of-range values and reset to defaults', async () => {
  const app = builder();
  for (const [key, min, max] of [['maxCycles', 1, 200], ['requestCap', 5, 200], ['pauseMinutes', 1, 60]]) {
    for (const bad of ['', null, NaN, Infinity, min - 1, min + 0.5, max + 1]) {
      app[key] = bad;
      assert.equal(app.script, '');
    }
    for (const valid of [min, max]) {
      app[key] = valid;
      assert.ok(app.script.includes('const ' + key + ' = ' + valid + ';'));
    }
  }
  await app.reset();
  assert.deepEqual([app.maxCycles, app.requestCap, app.pauseMinutes], [20, 50, 15]);
  app.requestCap = 8;
  app.maxCycles = 1;
  assert.equal(app.estimate.pauses, 0);
});

test('default script undoes reposts only and stops before clicks outside the right profile or on cancellation', async () => {
  const app = builder();
  app.maxCycles = 1;
  assert.deepEqual((await simulate(app)).clicks, ['unretweet', 'undo']);
  for (const url of ['https://x.com/me/likes', 'https://x.com/other', 'https://example.org/me', 'https://x.com/home']) {
    const result = await simulate(app, { url });
    assert.deepEqual(result.clicks, []);
    assert.equal(result.prompts.length, 0);
  }
  assert.deepEqual((await simulate(app, { profile: null })).clicks, []);
  assert.deepEqual((await simulate(app, { accept: false })).clicks, []);
});

test('mixed selections run likes only on Likes and tweet actions only on the profile', async () => {
  const app = builder();
  app.targets.likes = app.targets.tweets = true;
  app.maxCycles = 1;
  const profile = await simulate(app);
  assert.match(profile.prompts[0], /Permanently delete/);
  assert.deepEqual(profile.clicks, ['unretweet', 'undo', 'caret', 'delete', 'confirm']);
  const likes = await simulate(app, { url: 'https://x.com/me/likes/' });
  assert.deepEqual(likes.clicks, ['unlike']);
  assert.doesNotMatch(likes.prompts[0], /delete/);
  app.targets.retweets = app.targets.tweets = false;
  assert.deepEqual((await simulate(app)).clicks, []);
});

test('the script leaves unexpected menu items and confirmations alone', async () => {
  const app = builder();
  app.targets = { tweets: true, likes: false, retweets: false };
  app.maxCycles = 1;
  assert.deepEqual((await simulate(app, { menu: 'Delete bookmark' })).clicks, ['caret', 'dismiss']);
  await assert.rejects(simulate(app, { confirmation: 'Block' }), /Unexpected confirmation/);
});

test('respects pause length, pass count and navigation away from the profile', async () => {
  const app = builder();
  app.maxCycles = 2;
  app.requestCap = 5;
  app.pauseMinutes = 3;
  const result = await simulate(app, { buttons: 5 });
  assert.equal(result.clicks.length, 20);
  assert.equal(result.delays.filter(ms => ms === 180000).length, 1);
  const stopped = await simulate(app, { buttons: 5, navigate: true });
  assert.deepEqual(stopped.clicks, ['unretweet', 'undo']);
});
