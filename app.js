import { MAX_CHARS, splitSentences, daysUntilLabel, buildIcs, maskPrivate, formatMaskMessage } from './lib/notice.js';
import * as sample from './sample.js';

const $ = (id) => document.getElementById(id);
const HEADINGS = {
  en: {
    applies_to: 'Who this applies to',
    summary: 'What it means',
    deadlines: 'Deadlines',
    actions: 'What to do',
    missing: 'Not stated in this notice',
    who: 'Who:',
    docs: 'Documents:',
    none: 'None found in this notice.',
    noneMissing: 'No obvious missing details found.',
  },
  ta: {
    applies_to: 'இது யாருக்குப் பொருந்தும்',
    summary: 'இதன் பொருள்',
    deadlines: 'கடைசி தேதிகள்',
    actions: 'செய்ய வேண்டியவை',
    missing: 'இந்த அறிவிப்பில் குறிப்பிடப்படாதவை',
    who: 'யார்:',
    docs: 'ஆவணங்கள்:',
    none: 'இந்த அறிவிப்பில் எதுவும் இல்லை.',
    noneMissing: 'குறிப்பிடப்படாத முக்கிய விவரங்கள் எதுவும் இல்லை.',
  },
};
const CONSENT_KEY = 'clear-notice-ai-consent';
let hasConsent = (() => {
  try { return localStorage.getItem(CONSENT_KEY) === '1'; } catch { return false; }
})();
if (hasConsent) {
  $('consent-check').checked = true;
  $('consent-box').hidden = true;
}
function ensureConsent() {
  if (hasConsent) return true;
  if ($('consent-check').checked) {
    hasConsent = true;
    try { localStorage.setItem(CONSENT_KEY, '1'); } catch {}
    return true;
  }
  $('status').textContent = 'Please tick the confirmation box above before sending a notice or photo to Google Gemini.';
  $('consent-check').focus();
  return false;
}
let current = null; // { text, language, result, isSample }
const cache = new Map();

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const language = () => document.querySelector('[name=language]:checked').value;

function highlight(sources) {
  const items = [...$('original').children];
  items.forEach((li, i) => li.classList.toggle('hit', sources.includes(i + 1)));
  const first = items[sources[0] - 1];
  first?.focus();
  const reduce = readingSettings?.motion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  first?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
}

function downloadIcs(events, filename) {
  const ics = buildIcs(events);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  $('status').textContent = events.length > 1 ? 'Downloaded calendar file for all deadlines.' : 'Downloaded calendar reminder.';
}

function render(text, lang, result) {
  stopSpeaking();
  const sentences = splitSentences(text);
  $('original').replaceChildren(...sentences.map((s) => el('li', { tabIndex: -1, textContent: s })));
  const words = HEADINGS[lang];
  $('points').lang = lang;
  $('points').replaceChildren(...['applies_to', 'summary', 'deadlines', 'actions', 'missing'].map((key) => {
    if (key === 'missing') {
      const items = (result.missing || []).map((m) => el('li', { textContent: m }));
      return el(
        'div',
        { className: 'card card-missing' },
        el('h3', { textContent: words.missing }),
        el('p', {
          className: 'hint missing-caption',
          lang: 'en',
          textContent: 'The AI could not find this in the notice. Check with the issuer; do not assume.',
        }),
        items.length ? el('ul', {}, ...items) : el('p', { textContent: words.noneMissing }),
      );
    }

    const list = result[key] || [];
    const datedDeadlines = key === 'deadlines' ? list.filter((pt) => pt.date) : [];
    const points = list.map((point) => {
      const body = key === 'actions'
        ? el('label', {}, el('input', { type: 'checkbox' }), el('span', { className: 'text', textContent: point.text }))
        : el('span', { className: 'text', textContent: point.text });

      const li = el('li', {}, body);

      if (key === 'actions' && (point.who || point.documents?.length)) {
        const meta = el('div', { className: 'action-meta' });
        if (point.who) {
          meta.append(el('p', { className: 'meta-line' }, el('strong', { textContent: `${words.who} ` }), document.createTextNode(point.who)));
        }
        if (point.documents?.length) {
          meta.append(el('p', { className: 'meta-line' }, el('strong', { textContent: `${words.docs} ` }), document.createTextNode(point.documents.join(', '))));
        }
        li.append(meta);
      }

      const controls = el('div', { className: 'point-actions' });
      const statusBadge = point.unverified
        ? el(
            'span',
            { className: 'verify-badge verify-warn', lang: 'en' },
            el('span', { 'aria-hidden': 'true', textContent: '⚠' }),
            document.createTextNode(' Check numbers against the source'),
          )
        : el(
            'span',
            { className: 'verify-badge verify-ok', lang: 'en' },
            el('span', { 'aria-hidden': 'true', textContent: '✓' }),
            document.createTextNode(' Source found'),
          );
      controls.append(statusBadge);

      if (key === 'deadlines' && point.date) {
        const dueLabel = daysUntilLabel(point.date);
        if (dueLabel) {
          controls.append(el('span', { className: 'due-badge', lang: 'en', textContent: dueLabel }));
        }
      }

      const button = el('button', { type: 'button', className: 'source', lang: 'en', textContent: 'Show source' });
      button.setAttribute('aria-label', `Show source for: ${point.text}`);
      button.onclick = () => highlight(point.sources);
      controls.append(button);

      if (key === 'deadlines' && point.date) {
        const calBtn = el('button', {
          type: 'button',
          className: 'source cal-btn',
          lang: 'en',
          textContent: 'Add to calendar',
        });
        calBtn.setAttribute('aria-label', `Add to calendar: ${point.text}`);
        calBtn.onclick = () => downloadIcs([point], `deadline-${point.date}.ics`);
        controls.append(calBtn);
      }

      li.append(controls);

      const sourceQuotes = (point.sources || [])
        .map((n) => (sentences[n - 1] ? el('li', { value: n, textContent: sentences[n - 1] }) : null))
        .filter(Boolean);
      if (sourceQuotes.length) {
        li.append(el(
          'details',
          { className: 'source-details' },
          el('summary', { lang: 'en', textContent: 'Original sentence' }),
          el('ol', { className: 'source-quote' }, ...sourceQuotes),
        ));
      }

      return li;
    });

    const card = el('div', { className: key === 'deadlines' ? 'card card-deadlines' : 'card' }, el('h3', { textContent: words[key] }));
    if (key === 'deadlines') {
      card.append(el('p', {
        className: 'hint deadline-note',
        lang: 'en',
        textContent: 'Verify before acting — check dates against the original notice.',
      }));
    }
    if (key === 'deadlines' && datedDeadlines.length >= 2) {
      const allBtn = el('button', {
        type: 'button',
        className: 'source cal-all',
        lang: 'en',
        textContent: 'Add all deadlines',
      });
      allBtn.onclick = () => downloadIcs(datedDeadlines, 'clear-notice-deadlines.ics');
      card.append(allBtn);
    }
    card.append(points.length ? el(key === 'actions' ? 'ol' : 'ul', {}, ...points) : el('p', { textContent: words.none }));
    return card;
  }));
  $('output').hidden = false;
  $('output-title').focus();
}

async function explain(text, lang, isSample) {
  if (!isSample && !ensureConsent()) return;
  let sentText = text;
  let maskMsg = '';
  if (!isSample) {
    const masked = maskPrivate(text);
    sentText = masked.text;
    maskMsg = formatMaskMessage(masked.counts);
  }
  const id = `${lang}:${sentText}`;
  let result = isSample ? sample.results[lang] : cache.get(id);
  if (!result) {
    $('status').textContent = maskMsg ? `${maskMsg} Working on it…` : 'Working on it…';
    const button = $('form').querySelector('[type=submit]');
    button.disabled = true;
    try {
      const res = await fetch('/api/simplify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sentText, language: lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      cache.set(id, (result = data));
    } catch (e) {
      $('status').textContent = e.message && !(e instanceof SyntaxError) ? e.message : 'Could not reach the server.';
      $('output').hidden = true;
      return;
    } finally {
      button.disabled = false;
    }
  }
  current = { text, language: lang, isSample };
  $('status').textContent = isSample
    ? 'Showing a prepared example (made-up notice).'
    : (maskMsg ? `${maskMsg} Done.` : 'Done.');
  render(sentText, lang, result);
}

function stopSpeaking() {
  window.speechSynthesis?.cancel();
  $('speak').textContent = 'Read aloud';
}

$('speak').onclick = () => {
  if (!window.speechSynthesis) return ($('status').textContent = 'This browser cannot read aloud.');
  if (speechSynthesis.speaking) return stopSpeaking();
  const lang = current.language;
  const voices = speechSynthesis.getVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
  if (lang === 'ta' && voices.length && !voice) {
    return ($('status').textContent = 'This device has no Tamil voice installed.');
  }
  const words = [...$('points').querySelectorAll('h3, .text, .meta-line, .card-missing li, .card > p')].map((n) => n.textContent);
  words.forEach((w, i) => {
    const u = new SpeechSynthesisUtterance(w);
    u.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    if (i === words.length - 1) u.onend = () => ($('speak').textContent = 'Read aloud');
    speechSynthesis.speak(u);
  });
  $('speak').textContent = 'Stop reading';
};

const SETTINGS_KEY = 'clear-notice-reading-settings';
const SIZE_MAP = { sm: '0.975rem', md: '1.0625rem', lg: '1.22rem', xl: '1.4rem' };
const LINE_MAP = { normal: '1.6', relaxed: '1.85', wide: '2.1' };
const LETTER_MAP = { normal: '0em', slight: '0.03em', wide: '0.06em' };
const WORD_MAP = { normal: '0em', slight: '0.08em', wide: '0.14em' };
const FONT_MAP = {
  system: 'system-ui, "Noto Sans Tamil", sans-serif',
  atkinson: '"Atkinson Hyperlegible", "Noto Sans Tamil", system-ui, sans-serif',
  opendyslexic: '"OpenDyslexic", "Noto Sans Tamil", system-ui, sans-serif',
};

function defaultSettings() {
  const prefersReduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
  return { size: 'md', line: 'normal', letter: 'normal', font: 'system', tint: 'default', motion: prefersReduce };
}

function loadSettings() {
  const base = defaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    return {
      size: SIZE_MAP[saved?.size] ? saved.size : base.size,
      line: LINE_MAP[saved?.line] ? saved.line : base.line,
      letter: LETTER_MAP[saved?.letter] ? saved.letter : base.letter,
      font: FONT_MAP[saved?.font] ? saved.font : base.font,
      tint: ['default', 'cream', 'blue', 'green', 'dark'].includes(saved?.tint) ? saved.tint : base.tint,
      motion: typeof saved?.motion === 'boolean' ? saved.motion : base.motion,
    };
  } catch {
    return base;
  }
}

function saveSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Ignore storage errors (private mode / blocked storage).
  }
}

function applySettings(s) {
  const root = document.documentElement;
  root.dataset.tint = s.tint;
  root.dataset.motion = s.motion ? 'reduce' : 'auto';
  root.style.setProperty('--text-size', SIZE_MAP[s.size]);
  root.style.setProperty('--line-height', LINE_MAP[s.line]);
  root.style.setProperty('--letter-space', LETTER_MAP[s.letter]);
  root.style.setProperty('--word-space', WORD_MAP[s.letter]);
  root.style.setProperty('--font-body', FONT_MAP[s.font]);
}

function syncSettingsControls(s) {
  const setRadio = (name, val) => {
    const input = document.querySelector(`[name="${name}"][value="${val}"]`);
    if (input) input.checked = true;
  };
  setRadio('opt-size', s.size);
  setRadio('opt-line', s.line);
  setRadio('opt-letter', s.letter);
  setRadio('opt-font', s.font);
  setRadio('opt-tint', s.tint);
  $('opt-motion').checked = s.motion;
}

let readingSettings = loadSettings();
applySettings(readingSettings);
syncSettingsControls(readingSettings);

const dialog = $('settings-dialog');
const settingsBtn = $('settings-btn');
const closeSettings = () => {
  if (dialog.open) dialog.close();
};
settingsBtn.onclick = () => {
  syncSettingsControls(readingSettings);
  settingsBtn.setAttribute('aria-expanded', 'true');
  dialog.showModal();
  $('settings-close').focus();
};
$('settings-close').onclick = closeSettings;
dialog.onclick = (e) => {
  if (e.target === dialog) closeSettings();
};
dialog.addEventListener('close', () => {
  settingsBtn.setAttribute('aria-expanded', 'false');
  settingsBtn.focus();
});

const updateSettings = (patch) => {
  readingSettings = { ...readingSettings, ...patch };
  applySettings(readingSettings);
  syncSettingsControls(readingSettings);
  saveSettings(readingSettings);
};

for (const [name, key] of [
  ['opt-size', 'size'],
  ['opt-line', 'line'],
  ['opt-letter', 'letter'],
  ['opt-font', 'font'],
  ['opt-tint', 'tint'],
]) {
  document.querySelectorAll(`[name="${name}"]`).forEach((input) => {
    input.onchange = () => updateSettings({ [key]: input.value });
  });
}
$('opt-motion').onchange = (e) => updateSettings({ motion: e.target.checked });
$('preset-easy').onclick = () => updateSettings({ size: 'lg', line: 'wide', letter: 'slight', font: 'atkinson' });
$('settings-reset').onclick = () => {
  const base = defaultSettings();
  try { localStorage.removeItem(SETTINGS_KEY); } catch {}
  readingSettings = base;
  applySettings(readingSettings);
  syncSettingsControls(readingSettings);
};

$('form').onsubmit = (e) => {
  e.preventDefault();
  const text = $('notice').value.trim();
  if (text) explain(text, language(), text === sample.text);
};
$('sample').onclick = () => {
  $('notice').value = sample.text;
  explain(sample.text, language(), true);
};
document.querySelectorAll('[name=language]').forEach((radio) => {
  radio.onchange = () => current && explain(current.text, radio.value, current.isSample);
});

async function encodePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not open this image. Please choose a JPG or PNG photo.'));
      i.src = url;
    });
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    if (dataUrl.length > 1_800_000) dataUrl = canvas.toDataURL('image/jpeg', 0.65);
    const comma = dataUrl.indexOf(',');
    const base64 = dataUrl.slice(comma + 1);
    if (base64.length > 1_800_000) {
      throw new Error('This photo is still too large after resizing. Try a closer or smaller photo.');
    }
    return { image: base64, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

$('photo').onchange = async (e) => {
  const input = e.target;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (file.type && !file.type.startsWith('image/')) {
    $('status').textContent = 'Please choose an image file (for example JPG or PNG).';
    return;
  }
  if (!ensureConsent()) return;

  $('status').textContent = 'Reading text from your photo…';
  input.disabled = true;
  try {
    const payload = await encodePhoto(file);
    const res = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    const extracted = String(data.text || '').trim();
    if (!extracted) throw new Error('No text was found in that photo.');
    const clipped = extracted.length > MAX_CHARS;
    $('notice').value = clipped ? extracted.slice(0, MAX_CHARS) : extracted;
    $('status').textContent = clipped
      ? `Text copied from your photo (shortened to ${MAX_CHARS} characters). Please check it for mistakes, then press "Make it clear".`
      : 'Text copied from your photo. Please check it for mistakes, then press "Make it clear".';
    $('notice').focus();
  } catch (err) {
    $('status').textContent = err.message && !(err instanceof SyntaxError)
      ? err.message
      : 'Could not read text from that photo.';
  } finally {
    input.disabled = false;
  }
};
