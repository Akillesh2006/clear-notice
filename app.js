import { splitSentences } from './lib/notice.js';
import * as sample from './sample.js';

const $ = (id) => document.getElementById(id);
const HEADINGS = {
  en: { summary: 'What it means', deadlines: 'Deadlines', actions: 'What to do', none: 'None found in this notice.' },
  ta: { summary: 'இதன் பொருள்', deadlines: 'கடைசி தேதிகள்', actions: 'செய்ய வேண்டியவை', none: 'இந்த அறிவிப்பில் எதுவும் இல்லை.' },
};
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
  first?.scrollIntoView({ block: 'center' });
}

function render(text, lang, result) {
  stopSpeaking();
  $('original').replaceChildren(...splitSentences(text).map((s) => el('li', { tabIndex: -1, textContent: s })));
  const words = HEADINGS[lang];
  $('points').lang = lang;
  $('points').replaceChildren(...['summary', 'deadlines', 'actions'].map((key) => {
    const points = result[key].map((point) => {
      const body = key === 'actions'
        ? el('label', {}, el('input', { type: 'checkbox' }), el('span', { className: 'text', textContent: point.text }))
        : el('span', { className: 'text', textContent: point.text });
      const button = el('button', { type: 'button', className: 'source', lang: 'en', textContent: 'Show source' });
      button.setAttribute('aria-label', `Show source for: ${point.text}`);
      button.onclick = () => highlight(point.sources);
      const li = el('li', {}, body, button);
      if (point.unverified) li.append(el('strong', { className: 'warn', lang: 'en', textContent: 'Check the numbers against the source.' }));
      return li;
    });
    return el('div', { className: 'card' }, el('h3', { textContent: words[key] }),
      points.length ? el(key === 'actions' ? 'ol' : 'ul', {}, ...points) : el('p', { textContent: words.none }));
  }));
  $('output').hidden = false;
  $('output-title').focus();
}

async function explain(text, lang, isSample) {
  const id = `${lang}:${text}`;
  let result = isSample ? sample.results[lang] : cache.get(id);
  if (!result) {
    $('status').textContent = 'Working on it…';
    const button = $('form').querySelector('[type=submit]');
    button.disabled = true;
    try {
      const res = await fetch('/api/simplify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: lang }),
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
  $('status').textContent = isSample ? 'Showing a prepared example (made-up notice).' : 'Done.';
  render(text, lang, result);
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
  const words = [...$('points').querySelectorAll('h3, .text, p')].map((n) => n.textContent);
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

$('easy').onclick = () => {
  const on = document.body.classList.toggle('easy');
  $('easy').setAttribute('aria-pressed', on);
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
