# Clear Notice

Turns a confusing official notice into a plain summary, deadlines and a to-do list, in English or Tamil.

**For:** students with dyslexia or ADHD, second-language readers and anyone who finds formal notices hard.

## Features
- Every point links to the sentence it came from
- Numbers that are not in the source sentence are flagged (digits only; month names are not checked)
- Read aloud, easy-reading layout, keyboard friendly, light and dark themes
- A prepared example that works without the AI

## Run it online (Vercel)
1. Push these files to a new GitHub repository.
2. In Vercel, choose Add New > Project and import the repository (framework: Other).
3. Add the environment variable `GEMINI_API_KEY` (create the key in Google AI Studio).
4. Deploy. Optional: set `GEMINI_MODEL` to pick another model.

Never put the key in the code or commit it.

## Tests
`npm test`

## Tech
HTML, CSS, JavaScript, Vercel serverless function, Google Gemini API, Web Speech API.

## Limits
AI output can be wrong; check it against the source. Tamil read-aloud needs a Tamil voice on the device. Pasted text is sent to Google, so leave out private details.
