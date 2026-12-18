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

// Drop anything the model cannot tie to a real sentence, and flag
// any number that is not in the sentences it points to.
export function checkResult(raw, sentences) {
  const clean = (list) =>
    (Array.isArray(list) ? list : []).flatMap((item) => {
      const sources = [...new Set((item?.sources || []).filter(
        (n) => Number.isInteger(n) && n >= 1 && n <= sentences.length))];
      if (!item?.text || !sources.length) return [];
      const known = new Set(sources.flatMap((n) => numbers(sentences[n - 1])));
      // 17:00 may correctly stand for "5 p.m."
      for (const n of [...known]) if (n < 12) known.add(n + 12);
      const unverified = numbers(item.text).some((n) => n !== 0 && !known.has(n));
      return [{ text: String(item.text), sources, unverified }];
    });
  return { summary: clean(raw?.summary), deadlines: clean(raw?.deadlines), actions: clean(raw?.actions) };
}
