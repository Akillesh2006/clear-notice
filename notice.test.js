import test from 'node:test';
import assert from 'node:assert';
import { splitSentences, checkResult, daysUntilLabel, buildIcs, maskPrivate, formatMaskMessage } from './lib/notice.js';
import { text, results } from './sample.js';
import extractHandler from './api/extract.js';

test('abbreviations do not split sentences', () => {
  assert.equal(splitSentences('Pay Rs. 200 by 5 p.m. today. Meet Dr. S. Kumar.').length, 2);
});
test('every sample source and number checks out', () => {
  const s = splitSentences(text);
  assert.equal(s.length, 7);
  for (const lang of ['en', 'ta']) assert.deepEqual(checkResult(results[lang], s), results[lang]);
});
test('invented sources are dropped and invented numbers flagged', () => {
  const out = checkResult({ summary: [{ text: 'x', sources: [9] }], deadlines: [{ text: '9 May', sources: [1] }] }, ['Due 8 May.']);
  assert.equal(out.summary.length, 0);
  assert.equal(out.deadlines[0].unverified, true);
  assert.equal(out.deadlines[0].date, '');
  assert.deepEqual(out.applies_to, []);
  assert.deepEqual(out.missing, []);
});
test('applies_to, action who/documents, and missing items are validated and capped', () => {
  const sentences = [
    'Only eligible candidates with 75% attendance may apply.',
    'Submit Form B and fee receipt.',
  ];
  const out = checkResult({
    applies_to: [
      { text: 'Eligible candidates with 75% attendance.', sources: [1] },
      { text: 'Eligible candidates with 80% attendance.', sources: [1] },
      { text: 'Hallucinated group.', sources: [5] },
    ],
    summary: [{ text: 'Summary.', sources: [1] }],
    actions: [
      { text: 'Submit Form B.', sources: [2], who: '  Eligible candidates  ', documents: ['Form B', '', 42, '  Fee receipt '] },
      { text: 'Check notice.', sources: [1], who: 123, documents: 'bad' },
    ],
    missing: ['  Where to submit  ', '', 'Payment method', 'Contact person', 'Office hours', 'Exact fee', 'Extra sixth item', 'Where to submit'],
  }, sentences);
  assert.equal(out.applies_to.length, 2);
  assert.equal(out.applies_to[0].unverified, false);
  assert.equal(out.applies_to[1].unverified, true);
  assert.equal(out.actions[0].who, 'Eligible candidates');
  assert.deepEqual(out.actions[0].documents, ['Form B', 'Fee receipt']);
  assert.equal(out.actions[1].who, '');
  assert.deepEqual(out.actions[1].documents, []);
  assert.deepEqual(out.missing, ['Where to submit', 'Payment method', 'Contact person', 'Office hours', 'Exact fee']);
});
test('deadline date validation keeps valid verified dates and clears invalid or invented ones', () => {
  const sentences = [
    'Submit form by 5 January 2027.',
    'Meeting at 5 p.m. in 2027.',
    'Leap day 29 February 2027.',
  ];
  const out = checkResult({
    deadlines: [
      { text: '5 Jan 2027', sources: [1], date: '2027-01-05' },
      { text: 'Invented day', sources: [2], date: '2027-01-17' },
      { text: 'Invented date', sources: [1], date: '2027-01-08' },
      { text: 'Invalid leap day', sources: [3], date: '2027-02-29' },
      { text: 'Bad format', sources: [1], date: '05-01-2027' },
    ],
  }, sentences);
  assert.deepEqual(out.deadlines.map((d) => d.date), ['2027-01-05', '', '', '', '']);
});
test('daysUntilLabel and buildIcs produce expected countdowns and CRLF VEVENT with VALARM', () => {
  const now = new Date(2027, 0, 5, 14, 0, 0);
  assert.equal(daysUntilLabel('2027-01-04', now), 'Passed');
  assert.equal(daysUntilLabel('2027-01-05', now), 'Today');
  assert.equal(daysUntilLabel('2027-01-06', now), '1 day left');
  assert.equal(daysUntilLabel('2027-01-08', now), '3 days left');

  const ics = buildIcs([
    { date: '2027-01-05', text: 'Meet coordinator, Room 2; Block A\nBring ID' },
    { date: '2027-01-08', text: 'Submit report' },
  ], new Date(Date.UTC(2026, 11, 18, 10, 0, 0)));
  assert.ok(ics.includes('\r\n'));
  assert.ok(!/(?<!\r)\n/.test(ics));
  assert.ok(ics.includes('BEGIN:VCALENDAR\r\n'));
  assert.equal((ics.match(/BEGIN:VEVENT\r\n/g) || []).length, 2);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270105\r\n'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270106\r\n'));
  assert.ok(ics.includes('TRIGGER:-P1D\r\n'));
  assert.ok(ics.includes('SUMMARY:Meet coordinator\\, Room 2\\; Block A\\nBring ID\r\n'));
});
test('maskPrivate hides emails, Indian phones, Aadhaar and long IDs without masking dates or Rs amounts', () => {
  const input = [
    'CIRCULAR No. 14/2026 dated 05-01-2027 and 2027-01-08.',
    'Pay Rs. 200 or Rs. 1,50,000 by 5 January 2027.',
    'Email dean.office@college.edu.in for help.',
    'Call +91 98765 43210, 9123456789, or 044-22334455.',
    'Aadhaar 2345 6789 0123 and Reg No 20241034567.',
    'Short ref 12345678 stays visible.',
  ].join('\n');
  const { text: masked, counts } = maskPrivate(input);
  assert.deepEqual(counts, { emails: 1, phones: 3, ids: 2 });
  assert.equal(formatMaskMessage(counts), 'Hid 3 phone numbers, 1 email and 2 IDs before sending.');
  assert.ok(masked.includes('CIRCULAR No. 14/2026 dated 05-01-2027 and 2027-01-08.'));
  assert.ok(masked.includes('Pay Rs. 200 or Rs. 1,50,000 by 5 January 2027.'));
  assert.ok(masked.includes('Email [email hidden] for help.'));
  assert.ok(masked.includes('Call [phone hidden], [phone hidden], or [phone hidden].'));
  assert.ok(masked.includes('Aadhaar [ID hidden] and Reg No [ID hidden].'));
  assert.ok(masked.includes('Short ref 12345678 stays visible.'));
  assert.equal(maskPrivate('No PII here.').counts.phones, 0);
  assert.equal(formatMaskMessage({ emails: 0, phones: 0, ids: 0 }), '');
});
test('extract handler validates method and image payload', async () => {
  const mockRes = () => {
    const res = { statusCode: 200, headers: {}, body: null };
    res.setHeader = (k, v) => { res.headers[k] = v; };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { res.body = data; return res; };
    return res;
  };
  const r1 = mockRes();
  await extractHandler({ method: 'GET' }, r1);
  assert.equal(r1.statusCode, 405);
  assert.equal(r1.headers['Cache-Control'], 'no-store');

  const r2 = mockRes();
  await extractHandler({ method: 'POST', body: { image: 'abc', mimeType: 'text/plain' } }, r2);
  assert.equal(r2.statusCode, 400);
});
