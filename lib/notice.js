// Shared by the browser and the server, so sentence numbers always match.
export const MAX_CHARS = 6000;

export function splitSentences(text) {
  return String(text)
    .replace(/\r/g, '')
    // Protect dots that do not end a sentence.
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|No|Rs|St|Sl|Dt|Ref)\./gi, '$1\u0001')
    .replace(/\b([ap])\.m\./gi, '$1\u0001m\u0001')
    .replace(/\b([A-Z])\.(?=\s?[A-Z])/g, '$1\u0001')
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9(])/)
    .map((s) => s.replace(/\u0001/g, '.').trim())
    .filter(Boolean);
}

const numbers = (s) => (String(s).match(/\d+/g) || []).map(Number);

function validVerifiedDate(dateStr, rawKnown) {
  if (typeof dateStr !== 'string') return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return '';
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return '';
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) return '';
  if (!rawKnown.has(day) || !rawKnown.has(year)) return '';
  return `${m[1]}-${m[2]}-${m[3]}`;
}

// Drop anything the model cannot tie to a real sentence, and flag
// any number that is not in the sentences it points to.
export function checkResult(raw, sentences) {
  const clean = (list, kind = 'basic') =>
    (Array.isArray(list) ? list : []).flatMap((item) => {
      const sources = [...new Set((item?.sources || []).filter(
        (n) => Number.isInteger(n) && n >= 1 && n <= sentences.length))];
      if (!item?.text || !sources.length) return [];
      const rawKnown = new Set(sources.flatMap((n) => numbers(sentences[n - 1])));
      const known = new Set(rawKnown);
      // 17:00 may correctly stand for "5 p.m."
      for (const n of [...known]) if (n < 12) known.add(n + 12);
      const unverified = numbers(item.text).some((n) => n !== 0 && !known.has(n));
      const out = { text: String(item.text), sources, unverified };
      if (kind === 'deadline') out.date = validVerifiedDate(item.date, rawKnown);
      if (kind === 'action') {
        out.who = typeof item.who === 'string' ? item.who.trim() : '';
        out.documents = Array.isArray(item.documents)
          ? item.documents.filter((d) => typeof d === 'string' && d.trim()).map((d) => d.trim())
          : [];
      }
      return [out];
    });
  const missing = [...new Set(
    (Array.isArray(raw?.missing) ? raw.missing : [])
      .filter((m) => typeof m === 'string' && m.trim())
      .map((m) => m.trim().slice(0, 140)),
  )].slice(0, 5);
  return {
    applies_to: clean(raw?.applies_to),
    summary: clean(raw?.summary),
    deadlines: clean(raw?.deadlines, 'deadline'),
    actions: clean(raw?.actions, 'action'),
    missing,
  };
}

export function daysUntilLabel(dateStr, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(y, m - 1, d);
  const diff = Math.round((targetUtc - todayUtc) / 86_400_000);
  if (diff < 0) return 'Passed';
  if (diff === 0) return 'Today';
  return diff === 1 ? '1 day left' : `${diff} days left`;
}

function escapeIcsText(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function nextIsoDayCompact(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const yy = String(next.getUTCFullYear()).padStart(4, '0');
  const mm = String(next.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(next.getUTCDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

function foldIcsLine(line) {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts = [];
  let current = '';
  for (const ch of line) {
    const next = current + ch;
    const limit = parts.length === 0 ? 75 : 74;
    if (encoder.encode(next).length > limit) {
      parts.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) parts.push(current);
  return parts.join('\r\n ');
}

export function buildIcs(events, now = new Date()) {
  const dtstamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Clear Notice//Deadline Reminder//EN',
    'CALSCALE:GREGORIAN',
  ];
  events.forEach((ev, idx) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ev?.date || '')) return;
    const dtstart = ev.date.replace(/-/g, '');
    const dtend = nextIsoDayCompact(ev.date);
    const summary = escapeIcsText(ev.text || 'Notice deadline');
    const uid = `clear-notice-${dtstart}-${idx}-${dtstamp}@clear-notice`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${dtstart}`,
      `DTEND;VALUE=DATE:${dtend}`,
      `SUMMARY:${summary}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${summary}`,
      'TRIGGER:-P1D',
      'END:VALARM',
      'END:VEVENT',
    );
  });
  lines.push('END:VCALENDAR');
  return `${lines.map(foldIcsLine).join('\r\n')}\r\n`;
}

const CURRENCY_PREFIX_RE = /(?:Rs\.?|INR|₹)\s*$/i;
const hasCurrencyPrefix = (str, offset) => CURRENCY_PREFIX_RE.test(str.slice(Math.max(0, offset - 8), offset));

export function maskPrivate(input) {
  let text = String(input ?? '');
  const counts = { emails: 0, phones: 0, ids: 0 };

  // 1. Emails first so digits inside addresses are not counted as phones/IDs.
  text = text.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => {
    counts.emails += 1;
    return '[email hidden]';
  });

  // 2. Phone numbers with +91 / 0091 country prefix (mobiles and STD landlines).
  text = text.replace(
    /(?:\(\s*(?:\+|00)91\s*\)|(?:\+|00)91)[\s.-]?(?:0?\d{2,4}[\s.-]?\d{3,4}[\s.-]?\d{4}|[6-9]\d{4}[\s-]?\d{5}|[6-9]\d{9}|0?\d{2,4}[\s.-]?\d{6,8})(?!\d)/g,
    (match) => {
      const digits = match.replace(/\D/g, '').replace(/^(?:00)?91/, '').replace(/^0/, '');
      if (digits.length !== 10) return match;
      counts.phones += 1;
      return '[phone hidden]';
    },
  );

  // 3. STD landlines without +91 (e.g. 044-22334455, (044) 2233 4455, 0422-2431234).
  text = text.replace(
    /(?<!\d)(?:\(0\d{2,4}\)\s*|0\d{2,4}[\s-])(?:\d{3,4}[\s-]\d{4}|\d{6,8})(?!\d)/g,
    (match, offset, str) => {
      if (hasCurrencyPrefix(str, offset)) return match;
      const digits = match.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 11) return match;
      counts.phones += 1;
      return '[phone hidden]';
    },
  );

  // 4. Standalone Indian 10-digit mobiles (optional leading 0).
  text = text.replace(
    /(?<!\d)(?:0[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g,
    (match, offset, str) => {
      if (hasCurrencyPrefix(str, offset)) return match;
      counts.phones += 1;
      return '[phone hidden]';
    },
  );

  // 5. 12-digit Aadhaar-style numbers (spaced, hyphenated, or continuous).
  text = text.replace(
    /(?<!\d)(?:\d{4}([\s-])\d{4}\1\d{4}|\d{12})(?!\d)/g,
    (match, _sep, offset, str) => {
      if (hasCurrencyPrefix(str, offset)) return match;
      counts.ids += 1;
      return '[ID hidden]';
    },
  );

  // 6. Other long ID-like digit runs (9+ digits).
  text = text.replace(
    /(?<!\d)\d{9,}(?!\d)/g,
    (match, offset, str) => {
      if (hasCurrencyPrefix(str, offset)) return match;
      counts.ids += 1;
      return '[ID hidden]';
    },
  );

  return { text, counts };
}

export function formatMaskMessage(counts) {
  if (!counts) return '';
  const parts = [];
  if (counts.phones) parts.push(`${counts.phones} ${counts.phones === 1 ? 'phone number' : 'phone numbers'}`);
  if (counts.emails) parts.push(`${counts.emails} ${counts.emails === 1 ? 'email' : 'emails'}`);
  if (counts.ids) parts.push(`${counts.ids} ${counts.ids === 1 ? 'ID' : 'IDs'}`);
  if (!parts.length) return '';
  const joined = parts.length === 1
    ? parts[0]
    : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `Hid ${joined} before sending.`;
}
