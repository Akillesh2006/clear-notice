# Clear Notice

Turns a confusing official notice into a plain summary, eligibility & exceptions, deadlines, an action checklist, and a list of what the notice leaves out — in English or Tamil.

**For:** students with dyslexia or ADHD, second-language readers, Tamil-first readers, and anyone who finds formal notices hard.

## Features
- **Verified action extraction:** separates **Who this applies to** (preserving eligibility conditions and exceptions), **What it means**, **Deadlines** (with a "Verify before acting" reminder), **What to do** (showing `Who` and `Documents` when stated), and **Not stated in this notice** (up to 5 missing practical details with no guessing)
- **Inline source evidence & status badges:** every point includes a collapsible **Original sentence** (`<details>`), a **Show source** button that highlights and scrolls to the original notice, and a code-computed badge (**Source found** or **Check numbers against the source**)
- **Photo upload (OCR):** take or upload a photo of a printed notice; it is resized in the browser and sent to `/api/extract` so you can review and fix text before simplifying
- **Deadlines & calendar export:** exact verified dates show a countdown (`X days left`, `Today`, `Passed`) and export as `.ics` calendar reminders (with a 1-day-before alert)
- **Privacy consent & automatic masking:** requires one-time confirmation (saved in `localStorage`) before sending text or photos to Google Gemini; masks emails, Indian phone numbers, 12-digit Aadhaar-style numbers, and 9+ digit IDs in the browser before `/api/simplify` (masking is automatic but not perfect)
- **Reading settings:** accessible dialog with 4 text sizes, line spacing, letter spacing, fonts (System default, Atkinson Hyperlegible, OpenDyslexic), 5 colour tints (Default, Cream, Light blue, Light green, Dark), and Reduce motion, saved in `localStorage`
- **Read aloud & example mode:** Web Speech API read-aloud, keyboard-friendly two-column layout on desktop, and a prepared example that works without AI

## Endpoints
- `POST /api/simplify` — accepts `{ text, language }` (`en` or `ta`), calls Google Gemini with a structured JSON schema, and returns `{ applies_to, summary, deadlines, actions, missing }`.
- `POST /api/extract` — accepts `{ image, mimeType }` (base64 image), calls Google Gemini to transcribe all text verbatim, and returns `{ text }`.

Both endpoints read `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) from server environment variables. Never put the key in client code or commit it.

## Run it online (Vercel)
1. Push these files to a GitHub repository.
2. In Vercel, choose Add New > Project and import the repository (framework: Other).
3. Add the environment variable `GEMINI_API_KEY` (create the key in Google AI Studio).
4. Deploy. Optional: set `GEMINI_MODEL` to pick another model.

## Tests
`npm test` (runs `node --test` on `notice.test.js`, covering sentence splitting, source/number/date verification, `applies_to`, `who`/`documents`, `missing` limits, `.ics` generation, privacy masking, and `/api/extract` request validation).

## Tech
HTML, CSS, vanilla JavaScript ES modules, Vercel serverless functions, Google Gemini API, Web Speech API.

## Limits
AI output and photo transcription can be wrong; always check the source sentences before acting. Tamil read-aloud needs a Tamil voice on the device. Automatic privacy masking can miss details, and notice text or photos are sent to Google's Gemini API — avoid uploading confidential documents.
