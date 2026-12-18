const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-3.5-flash-lite'].filter(Boolean);
const MAX_IMAGE_CHARS = 2_000_000;

const TRANSCRIBE_PROMPT =
  'Transcribe ALL the text in this image exactly as written, in any language. ' +
  'Do not rewrite, translate, or summarise. Preserve line breaks. Return only plain text.';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });

  const { image, mimeType } = req.body || {};
  if (typeof image !== 'string' || !image.trim()) {
    return res.status(400).json({ error: 'Upload a photo first.' });
  }
  if (typeof mimeType !== 'string' || !mimeType.startsWith('image/')) {
    return res.status(400).json({ error: 'Please upload an image file.' });
  }
  if (image.length > MAX_IMAGE_CHARS) {
    return res.status(400).json({ error: 'Photo is too large. Try a smaller image.' });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: 'The server has no API key yet.' });

  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: TRANSCRIBE_PROMPT },
              { inlineData: { mimeType, data: image } },
            ],
          }],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (!r.ok) {
        console.error(model, r.status);
        continue;
      }
      const data = await r.json();
      const text = (data.candidates?.[0]?.content?.parts || [])
        .map((p) => p.text || '')
        .join('')
        .trim();
      if (!text) continue;
      return res.status(200).json({ text });
    } catch (e) {
      console.error(model, e.name);
    }
  }
  return res.status(502).json({ error: 'Could not read text from this photo right now. Try again in a minute.' });
}

