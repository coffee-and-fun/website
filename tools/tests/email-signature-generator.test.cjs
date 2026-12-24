const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { load } = require('cheerio');

const source = fs.readFileSync(path.join(__dirname, '../../src/assets/js/pages/email-signature-generator.js'), 'utf8');

// Use the page's own Vue options with an isolated draft for each test.
function editor(storage = new Map()) {
  let options;
  vm.runInNewContext(source, {
    Vue: { createApp: config => ({ mount() { options = config; } }) },
    URL, URLSearchParams,
    window: { location: new URL('https://www.coffeeandfun.com/email-signature-generator/') },
    document: { documentElement: { dataset: {} }, querySelector: () => ({}) },
    localStorage: {
      setItem: (key, value) => storage.set(key, value),
      getItem: key => storage.get(key),
      removeItem: key => storage.delete(key)
    },
    navigator: {}, setTimeout() {}, clearTimeout() {}, confirm: () => true
  });
  const app = { ...options.data(), $nextTick() {} };
  for (const [key, method] of Object.entries(options.methods)) app[key] = method.bind(app);
  for (const [key, get] of Object.entries(options.computed)) Object.defineProperty(app, key, { get });
  options.mounted.call(app);
  return app;
}

test('editing any field replaces the sample, even before the draft is complete', () => {
  const app = editor();
  assert.match(app.previewSignature, /Alex Parker/);
  assert.equal(app.generatedSignature, '');
  app.formData.title = 'Founder';
  assert.match(app.previewSignature, /Founder/);
  assert.doesNotMatch(app.previewSignature, /Alex Parker|example.com|signature-avatar/);
  app.formData.name = '  ';
  app.formData.email = 'sam@example.org';
  assert.equal(app.validationError.field, 'sig-name');
  app.formData.name = 'Sam';
  app.formData.email = 'incomplete@';
  assert.equal(app.generatedSignature, '');
  assert.equal(app.validationError.field, 'sig-email');
  app.formData.email = 'sam@example.org';
  app.formData.secondaryEmail = 'invalid';
  assert.equal(app.validationError.field, 'sig-email2');
  app.formData.secondaryEmail = '';
  assert.equal(app.isSignatureValid, true);
  assert.equal(app.generatedSignature, app.previewSignature);
});

test('all six emails preserve optional details, escape pasted text and contain only the signature', () => {
  const app = editor();
  Object.assign(app.formData, {
    name: 'Jo & Lee <Team>', title: 'Writer', company: 'Example Studio', department: 'Editorial',
    email: 'team@example.com', secondaryEmail: 'office@example.com', pronouns: 'they/them',
    photoUrl: 'example.com/portrait.png', website: 'example.com', calendarLink: 'example.com/book',
    address: '12 Garden St', officeHours: 'Weekdays', timezone: 'Central'
  });
  app.formData.social.linkedin = 'linkedin.com/in/jo';
  assert.equal(app.templates.length, 6);
  for (const template of app.templates) {
    app.selectedTemplate = template;
    const html = app.generatedSignature;
    assert.equal(app.previewSignature, html);
    const $ = load(html);
    assert.equal($('body > table').length, 1, template.name);
    assert.equal($('img').attr('src'), 'https://example.com/portrait.png');
    for (const field of ['name', 'title', 'company', 'department', 'email', 'secondaryEmail', 'pronouns', 'address', 'officeHours', 'timezone']) {
      assert.ok($('body').text().includes(app.formData[field]), template.name + ' ' + field);
    }
    for (const url of ['https://example.com/book', 'https://linkedin.com/in/jo', 'mailto:team@example.com']) {
      assert.equal($('a[href="' + url + '"]').length, 1);
    }
    assert.doesNotMatch(html, /Hi there|Alex Parker|<Team>|sig-postmark/);
  }
  assert.match(app.plainTextVersion(), /linkedin.com\/in\/jo/);
});

test('restoring a saved draft honors premium access, template, social fields and setup choice', () => {
  const storage = new Map([['emailSigPremium', 'true']]);
  const app = editor(storage);
  app.formData.name = 'Sam';
  app.formData.social.youtube = 'youtube.com/@sam';
  app.uploadedPhoto = 'data:image/jpeg;base64,abc';
  app.setSetupTab('outlook');
  app.selectTemplate(app.templates.find(t => t.id === 'elegant'));
  const restored = editor(storage);
  assert.equal(restored.selectedTemplate.id, 'elegant');
  assert.equal(restored.setupTab, 'outlook');
  assert.equal(restored.formData.name, 'Sam');
  assert.equal(restored.photoSrc, app.uploadedPhoto);
  assert.ok(restored.visibleSocials.includes('youtube'));
  storage.delete('emailSigPremium');
  const free = editor(storage);
  assert.equal(free.selectedTemplate.id, 'classic');
  free.selectTemplate(free.templates.find(t => t.id === 'tech'));
  assert.equal(free.selectedTemplate.id, 'classic');
  free.selectTemplate(free.templates.find(t => t.id === 'modern'));
  assert.equal(editor(storage).selectedTemplate.id, 'modern');
  free.clearAllData();
  assert.equal(free.showSample, true);
  assert.equal(free.uploadedPhoto, null);
  assert.equal(free.generatedSignature, '');
});
