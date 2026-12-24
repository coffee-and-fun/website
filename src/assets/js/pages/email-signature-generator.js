const { createApp } = Vue;

// ---------- Email-safe HTML helpers ----------
// Everything the generator emits must survive Gmail's sanitizer and
// Outlook desktop's Word rendering engine: nested tables only, styles
// repeated on every td/a, solid colors, web-safe font stacks, image
// width/height attributes, no gradients/border-radius-dependence.
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const safeUrl = (u) => {
  u = String(u == null ? '' : u).trim();
  if (!u) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
  return 'https://' + u.replace(/^\/+/, '');
};

const FONTS = {
  arial: "Arial, Helvetica, sans-serif",
  segoe: "'Segoe UI', Arial, Helvetica, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
  times: "'Times New Roman', Georgia, serif",
  mono: "'Courier New', Courier, monospace"
};

const td = (fam, size, color, extra) =>
  `font-family:${fam};font-size:${size}px;color:${color};overflow-wrap:anywhere;${extra || ''}`;

// Rows-table for contact lines: padding on td is the only spacing
// primitive Word respects.
const rowsTable = (rows) =>
  rows.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows.map(r => `<tr><td style="${r.style}">${r.html}</td></tr>`).join('')}</table>`
    : '';

const socialTable = (socials, fam, linkColor, chipBg, chipText) => {
  if (!socials.length) return '';
  // Text links wrap on small screens and keep their names in mail clients
  // that hide images. Keep the table layout for desktop Outlook.
  const links = socials.map(s => {
    const chip = chipBg ? 'background-color:' + chipBg + ';padding:4px 6px;' : '';
    return `<a href="${esc(safeUrl(s.url))}" style="${td(fam, 13, chipText || linkColor)}${chip}display:inline-block;line-height:24px;margin-right:8px;">${s.label}</a>`;
  }).join(' ');
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td>${links}</td></tr></table>`;
};

const photoImg = (src, size, round, extra) =>
  src
    ? `<img src="${esc(src)}" alt="" width="${size}" height="${size}" style="display:block;width:${size}px;height:${size}px;${round ? 'border-radius:50%;' : 'border-radius:6px;'}${extra || ''}" />`
    : '';

const newSignature = () => ({
  name: '', title: '', company: '', email: '',
  phone: '', website: '', address: '',
  department: '', pronouns: '', timezone: '', officeHours: '',
  secondaryEmail: '', calendarLink: '', photoUrl: '',
  social: {
    linkedin: '', twitter: '', github: '', instagram: '', facebook: '',
    youtube: '', tiktok: '', medium: '', dribbble: '', whatsapp: '', telegram: ''
  },
  primaryColor: '#254fa5',
  textColor: '#182341'
});

const example = {
  name: 'Alex Parker', title: 'Product Designer', company: 'Studio North',
  email: 'alex@example.com', phone: '(555) 010-1234', website: 'example.com',
  photoUrl: new URL('/assets/images/apps/signature-avatar.svg', window.location.origin).href
};

createApp({
  data() {
    const templates = [
      { id: 'classic',   name: 'Classic',   description: 'Simple & professional', premium: false },
      { id: 'modern',    name: 'Modern',    description: 'Clean & minimal',       premium: false },
      { id: 'corporate', name: 'Corporate', description: 'Business-focused',      premium: true },
      { id: 'creative',  name: 'Creative',  description: 'Colorful & bold',       premium: true },
      { id: 'elegant',   name: 'Elegant',   description: 'Sophisticated',         premium: true },
      { id: 'tech',      name: 'Tech',      description: 'Developer-friendly',    premium: true }
    ];

    return {
      section: 'details',
      mobilePreview: false,
      dark: document.documentElement.dataset.scheme === 'dark',
      saveStatus: 'Saved in this browser',
      hasPremiumAccess: false,
      isProcessingPayment: false,

      selectedTemplate: templates[0],
      templates,

      formData: newSignature(),
      uploadedPhoto: null,
      isPhotoUploading: false,

      socialLinks: [
        { id: 'linkedin',  placeholder: 'https://linkedin.com/in/yourname', label: 'LinkedIn' },
        { id: 'twitter',   placeholder: 'https://twitter.com/yourname',    label: 'Twitter/X' },
        { id: 'github',    placeholder: 'https://github.com/yourname',     label: 'GitHub' },
        { id: 'instagram', placeholder: 'https://instagram.com/yourname',  label: 'Instagram' },
        { id: 'facebook',  placeholder: 'https://facebook.com/yourname',   label: 'Facebook' },
        { id: 'youtube',   placeholder: 'https://youtube.com/@yourname',   label: 'YouTube' },
        { id: 'tiktok',    placeholder: 'https://tiktok.com/@yourname',    label: 'TikTok' },
        { id: 'medium',    placeholder: 'https://medium.com/@yourname',    label: 'Medium' },
        { id: 'dribbble',  placeholder: 'https://dribbble.com/yourname',   label: 'Dribbble' },
        { id: 'whatsapp',  placeholder: 'https://wa.me/1234567890',        label: 'WhatsApp' },
        { id: 'telegram',  placeholder: 'https://t.me/yourname',           label: 'Telegram' }
      ],
      visibleSocials: ['linkedin', 'twitter', 'github'],

      openExtras: false,

      setupTab: 'gmail',
      setupClients: [
        { id: 'gmail', name: 'Gmail' },
        { id: 'outlook', name: 'Outlook' },
        { id: 'apple', name: 'Apple Mail' },
        { id: 'thunderbird', name: 'Thunderbird' }
      ],

      copied: false,
      toast: ''
    };
  },

  computed: {
    showSample() {
      return !this.uploadedPhoto && !Object.values(this.formData.social).some(Boolean) &&
        !Object.entries(this.formData).some(([key, value]) =>
          !['primaryColor', 'textColor', 'social'].includes(key) && value);
    },
    validationError() {
      const { name, email, secondaryEmail } = this.formData;
      const valid = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
      if (!name.trim()) {
        return {
          field: 'sig-name',
          message: email ? 'Enter your full name to continue.' : 'Enter your name and email to copy your signature.'
        };
      }
      if (!valid(email)) return { field: 'sig-email', message: 'Enter a valid email address to continue.' };
      if (secondaryEmail && !valid(secondaryEmail)) {
        return { field: 'sig-email2', message: 'Check your secondary email address under More details.' };
      }
      return null;
    },
    isSignatureValid() {
      return !this.validationError;
    },

    photoSrc() {
      const url = safeUrl(this.formData.photoUrl);
      return url || this.uploadedPhoto || '';
    },

    sigData() {
      return this.buildData(this.formData, this.photoSrc);
    },

    generatedSignature() {
      if (!this.isSignatureValid) return '';
      return this.renderTemplate(this.selectedTemplate.id, this.sigData);
    },

    // Preview placeholders never enter the draft. Only “Try an example” fills it.
    previewSignature() {
      if (this.isSignatureValid) return this.generatedSignature;
      const data = this.showSample
        ? this.buildData({ ...this.formData, ...example }, example.photoUrl)
        : this.sigData;
      return this.renderTemplate(this.selectedTemplate.id, data);
    },

    shownSocials() {
      return this.socialLinks.filter(s => this.visibleSocials.includes(s.id));
    },
    hiddenSocials() {
      return this.socialLinks.filter(s => !this.visibleSocials.includes(s.id));
    }
  },

  mounted() {
    // Premium status must be known BEFORE restoring saved data, or a
    // premium user's saved premium template gets rejected and then
    // overwritten to 'classic' by the autosave watcher.
    this.checkPremiumAccess();
    this.updateTheme();

    // Premium unlock via Stripe Payment Link redirect token
    const urlParams = new URLSearchParams(window.location.search);
    const accessToken = urlParams.get('access_token');
    if (accessToken && this.validateAccessToken(accessToken)) {
      this.grantPremiumAccess();
      window.history.replaceState({}, document.title, window.location.pathname);
      this.showToast('Premium unlocked, enjoy all the templates!');
    }

    this.loadSavedData();

    // Auto-open collapsed sections that already hold data
    this.openExtras = !!(this.formData.address || this.formData.pronouns || this.formData.department ||
      this.formData.calendarLink || this.formData.officeHours ||
      this.formData.timezone || this.formData.secondaryEmail);

    // Show social fields that already hold data
    Object.entries(this.formData.social).forEach(([id, v]) => {
      if (v && !this.visibleSocials.includes(id)) this.visibleSocials.push(id);
    });

    // Remember the user's email client tab
    try {
      const tab = localStorage.getItem('emailSigSetupTab');
      if (tab && this.setupClients.some(c => c.id === tab)) this.setupTab = tab;
      else if (/Mac|iPhone|iPad/.test(navigator.platform || '')) this.setupTab = 'apple';
    } catch (e) { /* fine */ }
  },

  watch: {
    formData: { handler() { this.saveData(); }, deep: true },
    visibleSocials: { handler() { this.saveData(); }, deep: true },
    generatedSignature() { this.copied = false; },
    uploadedPhoto() { this.saveData(); }
  },

  methods: {
    toggleDark() {
      this.dark = !this.dark;
      this.updateTheme();
      try { localStorage.setItem('cf-scheme', document.documentElement.dataset.scheme); } catch { /* session only */ }
    },
    updateTheme() {
      document.documentElement.dataset.scheme = this.dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]').content = this.dark ? '#192642' : '#bcdaff';
    },

    // ---------- data shaping ----------
    buildData(f, photo) {
      const company = f.company || f.department;
      return {
        name: esc(f.name.trim()), pronouns: esc(f.pronouns), title: esc(f.title),
        company: esc(company), department: f.company ? esc(f.department) : '',
        email: esc(f.email.trim()), emailHref: 'mailto:' + esc(f.email.trim()),
        secondaryEmail: esc(f.secondaryEmail.trim()),
        phone: esc(f.phone), address: esc(f.address),
        website: esc(f.website), websiteHref: esc(safeUrl(f.website)),
        calendarHref: esc(safeUrl(f.calendarLink)),
        hours: esc([f.officeHours, f.timezone].filter(Boolean).join(' · ')),
        photo,
        primary: /^#[0-9a-f]{3,8}$/i.test(f.primaryColor) ? f.primaryColor : '#254fa5',
        text: /^#[0-9a-f]{3,8}$/i.test(f.textColor) ? f.textColor : '#1f2937',
        socials: Object.entries(f.social || {})
          .filter(([, v]) => v && String(v).trim() !== '')
          .map(([key, value]) => ({
            url: value,
            label: this.socialLinks.find(s => s.id === key)?.label || 'Link'
          }))
      };
    },

    renderTemplate(id, d) {
      // Keep optional details in the compact layouts, too.
      if (['creative', 'elegant', 'tech'].includes(id)) {
        d = {
          ...d,
          name: d.pronouns ? d.name + ' (' + d.pronouns + ')' : d.name,
          company: [d.company, d.department].filter(Boolean).join(' · ')
        };
      }
      switch (id) {
        case 'modern': return this.tplModern(d);
        case 'corporate': return this.tplCorporate(d);
        case 'creative': return this.tplCreative(d);
        case 'elegant': return this.tplElegant(d);
        case 'tech': return this.tplTech(d);
        default: return this.tplClassic(d);
      }
    },

    // ---------- the six templates (email-client-safe) ----------
    contactRows(d, fam, color, linkColor, size) {
      const rows = [];
      const push = (html) => rows.push({ style: td(fam, size || 13, color, 'padding-bottom:4px;'), html });
      if (d.email) push(`<a href="${d.emailHref}" style="${td(fam, size || 13, linkColor)}display:inline-block;line-height:24px;text-decoration:none;">${d.email}</a>`);
      if (d.secondaryEmail) push(`<a href="mailto:${d.secondaryEmail}" style="${td(fam, size || 13, linkColor)}display:inline-block;line-height:24px;text-decoration:none;">${d.secondaryEmail}</a>`);
      if (d.phone) push(d.phone);
      if (d.website) push(`<a href="${d.websiteHref}" style="${td(fam, size || 13, linkColor)}display:inline-block;line-height:24px;text-decoration:none;">${d.website}</a>`);
      if (d.calendarHref) push(`<a href="${d.calendarHref}" style="${td(fam, size || 13, linkColor)}display:inline-block;line-height:24px;text-decoration:none;">Book a meeting</a>`);
      if (d.address) push(d.address);
      if (d.hours) rows.push({ style: td(fam, 12, '#6b7280', 'padding-bottom:4px;'), html: d.hours });
      return rows;
    },

    tplClassic(d) {
      const fam = FONTS.arial;
      const role = [d.title, d.company, d.department].filter(Boolean).join(' &middot; ');
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        ${d.photo ? `<td style="vertical-align:middle;padding-right:16px;">${photoImg(d.photo, 84, true)}</td>` : ''}
        <td style="vertical-align:middle;border-left:3px solid ${d.primary};padding-left:16px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="${td(fam, 21, d.text, 'font-weight:bold;padding-bottom:3px;')}">${d.name}${d.pronouns ? ` <span style="${td(fam, 13, '#586177')}font-weight:normal;">(${d.pronouns})</span>` : ''}</td></tr>
            ${role ? `<tr><td style="${td(fam, 14, '#47536a', 'padding-bottom:10px;')}">${role}</td></tr>` : ''}
            <tr><td>${rowsTable(this.contactRows(d, fam, d.text, d.primary, 14))}</td></tr>
            ${d.socials.length ? `<tr><td style="padding-top:5px;">${socialTable(d.socials, fam, d.primary)}</td></tr>` : ''}
          </table>
        </td>
      </tr></table>`;
    },

    tplModern(d) {
      const fam = FONTS.segoe;
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td>
        ${d.photo ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-bottom:10px;">${photoImg(d.photo, 88, false)}</td></tr></table>` : ''}
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="${td(fam, 20, d.text, 'font-weight:bold;padding-bottom:2px;')}">${d.name}${d.pronouns ? ` <span style="${td(fam, 13, '#6b7280')}font-weight:normal;">(${d.pronouns})</span>` : ''}</td></tr>
          ${d.title ? `<tr><td style="${td(fam, 14, '#6b7280', 'padding-bottom:2px;')}">${d.title}</td></tr>` : ''}
          ${d.company ? `<tr><td style="${td(fam, 14, '#596479', 'padding-bottom:10px;')}">${d.company}${d.department ? ` • ${d.department}` : ''}</td></tr>` : ''}
          <tr><td style="border-top:2px solid ${d.primary};font-size:1px;line-height:1px;padding-bottom:10px;">&nbsp;</td></tr>
          <tr><td style="padding-bottom:8px;">${rowsTable(this.contactRows(d, fam, '#4b5563', d.primary, 14))}</td></tr>
          ${d.socials.length ? `<tr><td>${socialTable(d.socials, fam, d.primary)}</td></tr>` : ''}
        </table>
      </td></tr></table>`;
    },

    tplCorporate(d) {
      const fam = FONTS.times;
      const label = (t) => `<td style="${td(fam, 13, '#6b7280', 'padding:2px 8px 2px 0;vertical-align:top;')}">${t}</td>`;
      const value = (h) => `<td style="${td(fam, 13, d.text, 'padding:2px 0;')}">${h}</td>`;
      const rows = [];
      if (d.email) rows.push(`<tr>${label('E:')}${value(`<a href="${d.emailHref}" style="${td(fam, 13, d.text)}display:inline-block;line-height:24px;text-decoration:none;">${d.email}</a>`)}</tr>`);
      if (d.secondaryEmail) rows.push(`<tr>${label('E2:')}${value(`<a href="mailto:${d.secondaryEmail}" style="${td(fam, 13, d.text)}display:inline-block;line-height:24px;text-decoration:none;">${d.secondaryEmail}</a>`)}</tr>`);
      if (d.phone) rows.push(`<tr>${label('P:')}${value(d.phone)}</tr>`);
      if (d.website) rows.push(`<tr>${label('W:')}${value(`<a href="${d.websiteHref}" style="${td(fam, 13, d.text)}display:inline-block;line-height:24px;text-decoration:none;">${d.website}</a>`)}</tr>`);
      if (d.calendarHref) rows.push(`<tr>${label('C:')}${value(`<a href="${d.calendarHref}" style="${td(fam, 13, d.text)}display:inline-block;line-height:24px;text-decoration:none;">Schedule a meeting</a>`)}</tr>`);
      if (d.address) rows.push(`<tr>${label('A:')}${value(d.address)}</tr>`);
      if (d.hours) rows.push(`<tr>${label('H:')}${value(`<span style="${td(fam, 12, '#6b7280')}">${d.hours}</span>`)}</tr>`);

      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="4" bgcolor="${d.primary}" style="width:4px;background-color:${d.primary};font-size:1px;line-height:1px;">&nbsp;</td>
        <td width="16" style="width:16px;font-size:1px;">&nbsp;</td>
        ${d.photo ? `<td style="vertical-align:top;padding-right:16px;">${photoImg(d.photo, 88, false)}</td>` : ''}
        <td style="vertical-align:top;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr><td style="${td(fam, 19, d.text, 'font-weight:bold;letter-spacing:0.5px;padding-bottom:2px;')}">${d.name}${d.pronouns ? ` <span style="${td(fam, 12, '#6b7280')}font-weight:normal;">(${d.pronouns})</span>` : ''}</td></tr>
            ${d.title ? `<tr><td style="${td(fam, 13, '#6b7280', 'font-style:italic;padding-bottom:2px;')}">${d.title}</td></tr>` : ''}
            ${d.company ? `<tr><td style="${td(fam, 14, d.primary, 'font-weight:bold;padding-bottom:8px;')}">${d.company}${d.department ? ` | ${d.department}` : ''}</td></tr>` : ''}
            <tr><td>${rows.length ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows.join('')}</table>` : ''}</td></tr>
            ${d.socials.length ? `<tr><td style="padding-top:10px;">${socialTable(d.socials, fam, d.text)}</td></tr>` : ''}
          </table>
        </td>
      </tr></table>`;
    },

    tplCreative(d) {
      const fam = FONTS.arial;
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" bgcolor="#fef3c7"><tr>
        <td style="padding:22px;background-color:#fef3c7;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="text-align:center;">
            ${d.photo ? `<tr><td align="center" style="padding-bottom:12px;">${photoImg(d.photo, 92, true, `border:4px solid ${d.primary};`)}</td></tr>` : ''}
            <tr><td align="center" style="${td(fam, 23, d.primary, 'font-weight:bold;padding-bottom:3px;')}">${d.name}</td></tr>
            ${d.title ? `<tr><td align="center" style="${td(fam, 14, '#525d73', 'font-weight:bold;padding-bottom:2px;')}">${d.title}</td></tr>` : ''}
            ${d.company ? `<tr><td align="center" style="${td(fam, 15, d.text, 'font-weight:bold;padding-bottom:12px;')}">${d.company}</td></tr>` : ''}
            <tr><td>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#ffffff" style="border:1px solid #e5e7eb;">
                <tr><td style="padding:14px;">${rowsTable(this.contactRows(d, fam, '#4b5563', d.primary, 14))}</td></tr>
              </table>
            </td></tr>
            ${d.socials.length ? `<tr><td align="center" style="padding-top:12px;">${socialTable(d.socials, fam, '#ffffff', d.primary, '#ffffff')}</td></tr>` : ''}
          </table>
        </td>
      </tr></table>`;
    },

    tplElegant(d) {
      const fam = FONTS.georgia;
      const photoCell = d.photo
        ? `<td style="vertical-align:middle;padding-right:20px;">${photoImg(d.photo, 80, true, 'border:2px solid #d1d5db;')}</td>`
        : '';
      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="max-width:500px;"><tr>${photoCell}<td style="vertical-align:middle;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
          <tr><td style="${td(fam, 21, d.text, 'padding-bottom:3px;')}">${d.name}</td></tr>
          ${d.title ? `<tr><td style="${td(fam, 12, '#596479', 'font-style:italic;letter-spacing:1px;text-transform:uppercase;padding-bottom:2px;')}">${d.title}</td></tr>` : ''}
          ${d.company ? `<tr><td style="${td(fam, 14, '#6b7280', 'padding-bottom:10px;')}">${d.company}</td></tr>` : ''}
          <tr><td style="border-top:1px solid #e5e7eb;font-size:1px;line-height:1px;padding-bottom:10px;">&nbsp;</td></tr>
          <tr><td>${rowsTable(this.contactRows(d, fam, d.text, d.primary))}</td></tr>
          ${d.socials.length ? `<tr><td style="padding-top:10px;">${socialTable(d.socials, fam, d.primary)}</td></tr>` : ''}
        </table>
      </td></tr></table>`;
    },

    tplTech(d) {
      const fam = FONTS.mono;
      const line = (k, v) => `<tr><td style="${td(fam, 13, '#d1d5db', 'padding-bottom:5px;')}"><span style="${td(fam, 13, '#22c55e')}">${k}:</span> ${v}</td></tr>`;
      const rows = [];
      if (d.email) rows.push(line('email', `<a href="${d.emailHref}" style="${td(fam, 13, '#60a5fa')}display:inline-block;line-height:24px;text-decoration:none;">"${d.email}"</a>`));
      if (d.secondaryEmail) rows.push(line('alt', `<a href="mailto:${d.secondaryEmail}" style="${td(fam, 13, '#60a5fa')}display:inline-block;line-height:24px;text-decoration:none;">"${d.secondaryEmail}"</a>`));
      if (d.address) rows.push(line('address', d.address));
      if (d.hours) rows.push(line('hours', d.hours));
      if (d.phone) rows.push(line('phone', `"${d.phone}"`));
      if (d.website) rows.push(line('web', `<a href="${d.websiteHref}" style="${td(fam, 13, '#60a5fa')}display:inline-block;line-height:24px;text-decoration:none;">"${d.website}"</a>`));
      if (d.calendarHref) rows.push(line('meet', `<a href="${d.calendarHref}" style="${td(fam, 13, '#60a5fa')}display:inline-block;line-height:24px;text-decoration:none;">"book a slot"</a>`));

      return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" bgcolor="#1f2937"><tr>
        <td width="4" bgcolor="#22c55e" style="width:4px;background-color:#22c55e;font-size:1px;line-height:1px;">&nbsp;</td>
        <td style="padding:18px;background-color:#1f2937;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            ${d.photo ? `<tr><td style="padding-bottom:10px;">${photoImg(d.photo, 64, false, 'border:2px solid #22c55e;')}</td></tr>` : ''}
            <tr><td style="${td(fam, 17, '#22c55e', 'font-weight:bold;letter-spacing:1px;padding-bottom:3px;')}">$ ${d.name}</td></tr>
            ${d.title ? `<tr><td style="${td(fam, 13, '#c0c8d7', 'padding-bottom:2px;')}">// ${d.title}</td></tr>` : ''}
            ${d.company ? `<tr><td style="${td(fam, 13, '#60a5fa', 'padding-bottom:10px;')}">@ ${d.company}</td></tr>` : ''}
            <tr><td>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="#111827" style="border:1px solid #374151;">
                <tr><td style="padding:12px;background-color:#111827;"><table role="presentation" cellpadding="0" cellspacing="0" border="0">${rows.join('')}</table></td></tr>
              </table>
            </td></tr>
            ${d.socials.length ? `<tr><td style="padding-top:10px;">${socialTable(d.socials, fam, '#22c55e', '#111827', '#22c55e')}</td></tr>` : ''}
          </table>
        </td>
      </tr></table>`;
    },

    // ---------- template picker ----------
    selectTemplate(template) {
      if (template.premium && !this.hasPremiumAccess) {
        this.showToast(template.name + ' is a premium template. Unlock all six for $5.');
        return;
      }
      this.selectedTemplate = template;
      this.saveData();
    },

    // ---------- social pills ----------
    showSocial(id) {
      if (!this.visibleSocials.includes(id)) this.visibleSocials.push(id);
      this.$nextTick(() => {
        const el = document.getElementById('social-' + id);
        if (el) el.focus();
      });
    },
    hideSocial(id) {
      this.visibleSocials = this.visibleSocials.filter(s => s !== id);
      this.formData.social[id] = '';
      this.$nextTick(() => document.getElementById('add-' + id)?.focus());
    },

    // ---------- photo ----------
    handlePhotoSelect(e) {
      const file = e.target.files[0];
      if (file) this.loadPhoto(file);
      e.target.value = '';
    },
    handlePhotoDrop(e) {
      this.isPhotoUploading = false;
      const file = e.dataTransfer.files[0];
      if (file) this.loadPhoto(file);
    },
    loadPhoto(file) {
      if (!['image/png', 'image/jpeg'].includes(file.type)) {
        this.showToast('Choose a PNG or JPG photo.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        this.showToast('Choose a photo no larger than 5 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => this.showToast('Could not read that image');
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          this.formData.photoUrl = '';
          // Center-crop square + downscale to 200px so the embedded
          // data URI stays small (Gmail truncates huge signatures).
          try {
            const S = 200;
            const canvas = document.createElement('canvas');
            canvas.width = S; canvas.height = S;
            const ctx = canvas.getContext('2d');
            const side = Math.min(img.naturalWidth, img.naturalHeight);
            const sx = (img.naturalWidth - side) / 2;
            const sy = (img.naturalHeight - side) / 2;
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, S, S);
            ctx.drawImage(img, sx, sy, side, side, 0, 0, S, S);
            this.uploadedPhoto = canvas.toDataURL('image/jpeg', 0.85);
          } catch (err) {
            this.uploadedPhoto = e.target.result;
          }
        };
        img.onerror = () => this.showToast('Could not read that image');
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    },
    removePhoto() {
      this.uploadedPhoto = null;
      this.$nextTick(() => document.getElementById('photo-input')?.focus());
    },

    // ---------- copy / download ----------
    async exportSignature(action) {
      if (this.isSignatureValid) return action();
      this.section = 'details';
      const { field, message } = this.validationError;
      if (field === 'sig-email2') this.openExtras = true;
      await this.$nextTick();
      document.getElementById(field).focus();
      this.showToast(message);
    },

    plainTextVersion() {
      // Built from the data, not DOM extraction, innerText on a detached
      // element collapses to textContent and fuses lines together.
      const f = this.formData;
      return [
        f.name + (f.pronouns ? ' (' + f.pronouns + ')' : ''),
        f.title,
        [f.company, f.department].filter(Boolean).join(' · '),
        f.email,
        f.secondaryEmail,
        f.phone,
        f.website,
        f.calendarLink,
        f.address,
        [f.officeHours, f.timezone].filter(Boolean).join(' · '),
        ...Object.values(f.social)
      ].filter(s => s && String(s).trim()).join('\n');
    },

    async copySignature() {
      if (!this.isSignatureValid) return;
      const html = this.generatedSignature;
      try {
        if (navigator.clipboard && window.ClipboardItem) {
          // Race the write against a timeout: if a permission prompt is
          // suspended or blocked by policy, fall back instead of hanging
          // with zero feedback.
          await Promise.race([
            navigator.clipboard.write([
              new ClipboardItem({
                'text/html': new Blob([html], { type: 'text/html' }),
                'text/plain': new Blob([this.plainTextVersion()], { type: 'text/plain' })
              })
            ]),
            new Promise((resolve, reject) =>
              setTimeout(() => reject(new Error('clipboard-timeout')), 1500))
          ]);
        } else {
          this.fallbackCopy(html);
        }
      } catch (err) {
        try {
          this.fallbackCopy(html);
        } catch (err2) {
          this.showToast('Copy blocked. Download the HTML file and copy the signature from it.');
          return;
        }
      }
      this.copied = true;
      this.showToast('Signature copied. Paste it into your email settings.');
      clearTimeout(this._copyTimer);
      this._copyTimer = setTimeout(() => { this.copied = false; }, 2500);
    },

    fallbackCopy(html) {
      const temp = document.createElement('div');
      // Off-screen but selectable (display:none breaks selection copy)
      temp.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      temp.innerHTML = html;
      document.body.appendChild(temp);
      const range = document.createRange();
      range.selectNodeContents(temp);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      try {
        if (!document.execCommand('copy')) throw new Error('execCommand copy failed');
      } finally {
        sel.removeAllRanges();
        temp.remove();
      }
    },

    async copyHtmlCode() {
      if (!this.isSignatureValid) return;
      try {
        await navigator.clipboard.writeText(this.generatedSignature);
        this.showToast('HTML code copied');
      } catch (e) {
        this.showToast('Could not copy, your browser blocked it');
      }
    },

    downloadHtml() {
      if (!this.isSignatureValid) return;
      const doc = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Email signature</title></head><body>' + this.generatedSignature + '</body></html>';
      const blob = new Blob([doc], { type: 'text/html' });
      const link = document.createElement('a');
      link.download = 'email-signature.html';
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      this.showToast('Signature downloaded as email-signature.html');
    },

    // ---------- setup tabs ----------
    setSetupTab(id) {
      this.setupTab = id;
      try { localStorage.setItem('emailSigSetupTab', id); } catch (e) { /* fine */ }
    },

    // ---------- example ----------
    loadExample() {
      if (!this.showSample && !confirm('Replace your current details and photo with the example?')) return;
      this.formData = {
        ...newSignature(), ...example,
        primaryColor: this.formData.primaryColor, textColor: this.formData.textColor
      };
      this.uploadedPhoto = null;
      this.openExtras = false;
      this.showToast('Example loaded. Replace the sample details and photo with your own.');
    },

    // ---------- toast ----------
    showToast(msg) {
      this.toast = msg;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { this.toast = ''; }, 4000);
    },

    // ---------- premium (Stripe Payment Link + token unlock) ----------
    checkPremiumAccess() {
      try {
        this.hasPremiumAccess = localStorage.getItem('emailSigPremium') === 'true';
      } catch (e) { this.hasPremiumAccess = false; }
    },
    validateAccessToken(token) {
      const validTokens = [
        'sig_premium_a8f3k9m2x7v4',
        'esp_2024_9k3m8x2v7f4a',
        'premium_unlock_7v4m2x8k3f9a'
      ];
      return validTokens.includes(token);
    },
    initializeStripePayment() {
      this.isProcessingPayment = true;
      window.location.href = 'https://payments.coffeeandfun.com/b/5kQ14o7Xo3OZ8QCeCH1RC0D';
    },
    grantPremiumAccess() {
      try { localStorage.setItem('emailSigPremium', 'true'); } catch (e) { /* fine */ }
      this.hasPremiumAccess = true;
    },

    // ---------- persistence ----------
    saveData() {
      const draft = {
        formData: this.formData,
        uploadedPhoto: this.uploadedPhoto,
        selectedTemplate: this.selectedTemplate.id,
        visibleSocials: this.visibleSocials
      };
      try {
        localStorage.setItem('emailSigData', JSON.stringify(draft));
        this.saveStatus = 'Saved in this browser';
      } catch {
        // A large photo can fill the quota. Keep the text if it fits.
        this.saveStatus = 'Browser storage unavailable';
        if (!draft.uploadedPhoto) return;
        try {
          localStorage.setItem('emailSigData', JSON.stringify({ ...draft, uploadedPhoto: null }));
          this.saveStatus = 'Photo could not be saved';
        } catch { /* The in-memory draft is still usable. */ }
      }
    },

    loadSavedData() {
      try {
        const savedData = localStorage.getItem('emailSigData');
        if (!savedData) return;
        const parsed = JSON.parse(savedData);
        // Saves from the old version could contain its untouched
        // "John Doe" demo pre-fill, don't resurrect fake data.
        if (parsed.formData &&
            parsed.formData.name === 'John Doe' &&
            parsed.formData.email === 'john@coffeeandfun.com') {
          return;
        }
        if (parsed.formData) {
          // Only restore recognized text fields, including from older drafts.
          for (const key of Object.keys(this.formData)) {
            if (key !== 'social' && typeof parsed.formData[key] === 'string') this.formData[key] = parsed.formData[key];
          }
          for (const { id } of this.socialLinks) {
            const url = parsed.formData.social?.[id];
            if (typeof url === 'string') this.formData.social[id] = url;
          }
        }
        if (typeof parsed.uploadedPhoto === 'string') this.uploadedPhoto = parsed.uploadedPhoto;
        if (parsed.selectedTemplate) {
          const template = this.templates.find(t => t.id === parsed.selectedTemplate);
          if (template && (!template.premium || this.hasPremiumAccess)) this.selectedTemplate = template;
        }
        if (Array.isArray(parsed.visibleSocials)) {
          this.visibleSocials = parsed.visibleSocials;
        }
      } catch (e) { this.saveStatus = 'Draft unavailable'; }
    },

    clearAllData() {
      if (!confirm('Start over? This clears everything you have entered.')) return;
      try { localStorage.removeItem('emailSigData'); } catch (e) { /* fine */ }
      this.formData = newSignature();
      this.section = 'details';
      this.uploadedPhoto = null;
      this.selectedTemplate = this.templates[0];
      this.visibleSocials = ['linkedin', 'twitter', 'github'];
      this.openExtras = false;
      this.$nextTick(() => document.getElementById('sig-name').focus());
      this.showToast('Signature cleared.');
    }
  }
}).mount('#signature-app');
