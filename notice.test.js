import test from 'node:test';
import assert from 'node:assert';
import { splitSentences, checkResult } from './lib/notice.js';
import { text, results } from './sample.js';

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
});
