# kSnap: design spec

Date: 2026-11-26. Status: draft, pending user approval.
Hackathon: #BuildHybridAI 2026 (Devpost, Google). Deadline 2026-11-30 14:00 PT. Target prize: Best Web/Chrome, plus overall.
Firebase project: `ksnap-29e78` (web app "kSnap web", AI Logic on Gemini Developer API, App Check enforced).
Visual direction: `DESIGN.md` at the repo root (to be written from the design question batch; this spec does not repeat it).

## 1. Intent

Anyone photographs a paper document with their phone: homework, a worksheet, notes, a receipt, a form. By the time they sit at their laptop, it is already there as clean, editable text (with rendered math where there is math), ready to print to PDF or copy.

The pitch is workflow speed and convenience: snap on the phone, and the clean copy is already waiting on the laptop. It is not "on-device AI is faster"; the spike showed it is not, for handwriting.

Origin story (README and demo): the user built it for their own handwritten homework. They write in cursive and do discrete math, calculus, and chemistry. That remains the hardest case the product must handle, including mixed pages (printed questions with handwritten answers). The product itself is general and must be immediately understandable to anyone, so no UI copy assumes homework (user decision, 2026-11-26).

## 2. Goals, non-goals, anti-goals

Goals (v1, by the deadline):
- Phone: sign in, create or open a document, photograph one or more pages.
- Each page is transcribed line by line, with each line tagged printed or handwritten, and math as LaTeX.
- Laptop: the same document updates live while the phone is still snapping.
- On the laptop, each line can be edited; math renders with KaTeX.
- Lines whose LaTeX fails to render get repaired on-device by Gemini Nano, falling back to the cloud.
- Nano on-device generates the document title and subject from the finished text.
- Export: browser print to PDF from a clean print layout.
- Every line shows where its AI work happened (read in cloud, fixed on device, fixed in cloud), so the hybrid use is visible in the demo.
- Deployed on Firebase Hosting; public repo with OSS license; demo video under 3 minutes.

Non-goals (v1):
- Native Android/iOS apps.
- Reading handwriting on-device (spike: Nano rewrites answers and misreads math).
- On-device reading of any page (section 4.1: the cloud does all detection and parsing).
- Receipt-specific features (totals, categories, expense export). A receipt is transcribed like any other page.
- Offline transcription. Photos taken offline may queue, but are read only when online.
- Sharing, collaboration, multiple users per document, teacher views.
- Diagrams and drawings: kept as the page photo next to the text, not converted.

Anti-goals (failure even if it technically works):
- The transcription changes what is written. A wrong answer must stay wrong, a misspelling must stay misspelled, a receipt total must stay the printed total even if the items don't add up. The spike showed both models "correct" answers toward the textbook answer unless told not to. Every prompt carries the verbatim instruction, and Nano never rewrites a line's content, only its LaTeX syntax.
- Pretending on-device does work it cannot do well. The demo and README describe the split honestly.
- A generic AI-looking interface (AGENTS.md point 3).

## 3. Constraints

- Stack: React + TypeScript + Tailwind + shadcn (AGENTS.md points 4 and 5), Vite, Firebase JS SDK (`firebase` 13.x, `firebase/ai`).
- Firebase AI Logic is the only model access path. App Check required (reCAPTCHA Enterprise in production, debug token on localhost, never committed).
- Free tier (Spark plan) assumed: no Cloud Storage bucket (new default buckets need Blaze), no Cloud Functions. Everything runs client-side plus Firestore and Auth.
- Firestore document size limit 1 MB.
- Nano availability: desktop Chrome with the multimodal Prompt API (verified on the user's Razer Blade, Chrome 158, after the flag and model download). Phones never have it; mobile requests go to the cloud.
- Nano runs one prompt at a time; image prompts with a JSON `responseConstraint` hung for over 8 minutes in the spike, so on-device calls are text-only and unconstrained.
- Four days to build, demo, and submit.

## 4. Approaches considered

Evidence: `spike/` (throwaway), results in PROGRESS.md entries of 2026-11-26.

A. **Cloud reads the page, Nano does text work on the laptop (chosen).** One cloud call per page with a verbatim prompt and a fixed JSON schema: 5.7-7.5 s/page, all 5 math pages parsed (145/147 blocks render), and all checked cursive answers on the chemistry page correct. Nano handles text-only tasks where it was fast and reliable: LaTeX repair (1.5 s) and title/subject. Trade-off: the on-device share of the work is smaller, but every on-device step is one it does well.

B. Cut the page into strips with canvas code, Nano reads each strip, cloud rescues failures. Rejected: math was badly wrong, every wrong reading still rendered as valid LaTeX so the rescue never fired, and it took 59-96 s/page because Nano runs serially.

C. Nano reads the whole page. Rejected: 15-27 s/page, invented lines, and rewrote the student's answers.

The user picked A after the comparison ("Yes, write spec").

### 4.1 Hybrid split, revised 2026-11-26 (user proposal, adopted)

Each model does what the tests showed it does well; every snap uses both, and the UI labels which one handled each page or line.

User clarification (same day): "the cloud model would be used for like detection and parsing and nano could be used for stuff like auto-filing, grouping pages, and plain language search".

Cloud (`gemini-3.5-flash-lite`): all detection and parsing of every page (printed and handwritten, cursive, math, tables), with the verbatim prompt; anything Nano can't run (phones, unsupported laptops) falls back here automatically through `PREFER_ON_DEVICE`.

Nano on the laptop (text only, never images):
- Auto-filing: title, type, and up to 5 tags per document.
- Grouping pages: after a page is read into a new document, compare its text with recent documents' last page and suggest "Looks like page N of <title>" with Add to that document / Keep separate. Never moves a page without the user's tap.
- Plain-language search: keyword match over titles, types, tags, and line text narrows to at most 12 candidates; Nano picks and orders the matches.
- Repairs LaTeX that doesn't render (1.5 s).

Each result carries its where-it-ran label ("Filed on device", "Suggested on device", "Searched on device", "Fixed on device", or the cloud equivalent).

Nano text-task test, 2026-11-26 (Chrome 158, real transcriptions from the spike plus a sample receipt and letter), which sets the prompt designs:
- Filing: about 1.2 s warm (9.6 s on the first call of a session). Titles and tags sensible; the reply format drifts (sometimes drops the `Title:` label; called the math homework "Lecture notes"). Parse tolerantly: labelled lines first, else first line = title; the user can edit all three.
- Grouping: a single multiple-choice prompt over all recent documents was wrong once (sent an unrelated lease letter to the receipt instead of NONE). One yes/no prompt per candidate ("Is the new page the next page of that same document?") went 5/5, under 1 s each. Design: yes/no against the 3 most recently updated documents, suggest the first "yes".
- Search: 3/4 with a loose prompt; failed "receipts from last week over $30" (needs dates and totals). With today's date, ISO dates, totals in the candidate summaries, and "last week means the 7 days before today", it answered correctly. Design: candidate summaries carry ISO date and any total; the prompt states today's date.
- Handwriting yes/no check (7/7) kept as evidence only; not used, since the cloud reads every page.

## 5. Design (decided)

### 5.1 Pages and flow

Sitemap:
- `/` sign-in (Google, Firebase Auth). Signed-in users go to the library.
- `/docs` library: the user's documents, newest first; "New document".
- `/docs/:id` document: pages in order, each with its photo and its lines; capture button; export button.
- Print layout: the document page under `@media print` (Tailwind `print:` variants), showing title and lines only.

Key flow (the demo):
1. Phone: open the hosted URL, sign in, tap New document, tap Add page, take the photo (`<input type="file" accept="image/*" capture="environment">`).
2. The phone downscales to 1024 px on the long side (canvas, JPEG 0.85), stores the image, creates the page record with status `reading`, and calls the cloud model.
3. The result lines are written to Firestore; status becomes `done` (or `error` with the message and a Retry button).
4. Laptop: the same document is open; pages and lines appear through Firestore live listeners.
5. On the laptop, failing LaTeX lines are repaired by Nano; once all pages are done, Nano writes the title and subject.
6. The user edits any line inline, then clicks Export, which opens the browser print dialog for Save as PDF.

Adding pages from the laptop (file picker) uses the same path. The picker accepts JPEG and PNG only: Chrome on Windows cannot decode HEIC, so an iPhone HEIC file copied to the laptop gets a clear message instead of a failure. The phone's camera input returns JPEG.

### 5.2 AI pipeline

All model calls go through Firebase AI Logic (`getAI` with `GoogleAIBackend`, `getGenerativeModel`).

Page reading (cloud only):
- `InferenceMode.ONLY_IN_CLOUD`, model name from Remote Config (default `gemini-3.5-flash-lite`).
- `generationConfig.responseMimeType = 'application/json'` and a `responseSchema`: `{ lines: [{ label: string, kind: 'printed' | 'handwritten', text: string }] }`. `text` is plain text with math inline as `$...$` LaTeX.
- Prompt (stored in Remote Config, default in code): transcribe this document page exactly as written, in reading order, printed and handwritten text alike (worksheets, notes, receipts, forms); tag each line's kind; handwriting may be cursive; copy every word and number verbatim even if wrong, misspelled, or inconsistent; never correct, complete, total, or improve anything; keep table rows (e.g. receipt items) as one line each with columns separated by ` | `; `label` is the item's number or heading when there is one, else empty; LaTeX only for formulas. The spike's working verbatim prompt is the starting point.
- Runs on whichever device took the photo.

Render check (code, no AI): every `$...$` segment of every line goes through `katex.renderToString` with `throwOnError: true`. A line passes or fails.

LaTeX repair (hybrid):
- `InferenceMode.PREFER_ON_DEVICE`: Nano on desktop Chrome, cloud automatically elsewhere.
- Text-only prompt: the failing LaTeX plus the KaTeX error message; return only the fixed LaTeX, change syntax only, never wording or values.
- Which side ran comes from `response.inferenceSource` (`'on_device'` | `'in_cloud'`, `@firebase/ai` 3.1.0 `ai-public.d.ts` line 613) and is saved as `fix: 'device' | 'cloud'`.
- Result rendered again. Still failing: one `ONLY_IN_CLOUD` retry; if that fails too, the line shows the raw text with a "couldn't render" mark and stays editable.
- Who runs it (call made during spec review): the device that read the page repairs its failing lines right away, so a document is complete even if no laptop is ever opened. Phones have no Nano, so their repairs go to the cloud. No claim or lock field is needed, because only the reading device repairs a fresh page.
- User edits: when the user edits a line, the render check runs again. A failing edited line is never auto-changed; it shows the error and a "Fix LaTeX" button that runs the same repair (on-device on the laptop). Edited lines carry `edited: true`, and no automatic step ever writes to them.

Title and subject (hybrid):
- `PREFER_ON_DEVICE`, text-only: from the document's lines, return a short title and a type (e.g. "Intermolecular forces" / "Chemistry worksheet", or "Trader Joe's, Nov 24" / "Receipt"). Stored in the `subject` field. Runs automatically on the laptop when the document has pages, all are `done`, and `titleUserSet` is false; also on demand from a button. A title the user typed sets `titleUserSet: true` and is never overwritten automatically. Two tabs racing to write an automatic title is harmless (last write wins).
- In the demo, the on-device steps are the title/subject and the "Fix LaTeX" button on the laptop, both labelled with where they ran. Automatic repairs are rare (2 of 147 blocks in the spike), so the demo does not rely on them.

Nano preparation: the first time on a capable laptop, a "Turn on on-device AI" control calls `initializeDeviceModel` from a click and shows download progress. Availability is checked for text input (`LanguageModel.availability()` with no image expectation), since v1 sends only text on-device. Without Nano, everything still works through the cloud.

### 5.3 Data model (Firestore)

- `users/{uid}/docs/{docId}`: `title`, `subject` (the type), `tags` (string array, ≤ 5), `titleUserSet`, `titleSource` (`'device'` | `'cloud'` | `'user'`), `createdAt`, `updatedAt`, `pageCount`.
- `users/{uid}/docs/{docId}/pages/{pageId}`: `index`, `status` (`reading` | `done` | `error`), `error`, `groupSuggestion` (null or `{ docId, title, pageNumber, source: 'device' | 'cloud' }`), `lines` (array of `{ label, kind, text, render: 'ok' | 'failed', fix: null | 'device' | 'cloud', edited: boolean }`), `model`, `readMs`, `createdAt`.
- `users/{uid}/docs/{docId}/images/{pageId}`: `jpeg` (base64 of the downscaled photo, about 150-250 KB, under the 1 MB limit). Kept apart from the page record so line edits don't re-download the photo.
- Security rules: a user reads and writes only under their own `users/{uid}`. Validate field types and sizes on write.
- Offline persistence on, so the laptop shows the last state instantly.

### 5.4 Firebase services

- Hosting: the built app.
- Auth: Google sign-in.
- Firestore: data and photos, live sync.
- App Check: reCAPTCHA v3 provider (`ReCaptchaV3Provider`), chosen over Enterprise because Enterprise may need a billing account linked and the project is on the free plan. Debug token only when `location.hostname === 'localhost'`.
- Remote Config: cloud model name, page-reading prompt, repair prompt. Lets the prompt change without a redeploy.
- AI Logic: as above.

### 5.5 Repository

- The app lives in a new `app/` folder (Vite + React + TS). `spike/` stays as the throwaway evidence and is not built or deployed.
- Root: README (value proposition, hybrid split, setup), LICENSE (Apache-2.0), `firebase.json`, `firestore.rules`.
- `spike/config.local.js` stays git-ignored; the app uses `.env.local` (git-ignored) for the Firebase config and debug token.

## 6. Left to the builder

- Component choices from shadcn and Magic UI within DESIGN.md.
- Whether the image is stored as base64 in Firestore or as a Blob field; both fit.
- Error and retry details, loading states.
- How lines group visually under their question label.

## 7. Open items for the user

- Phone model (the HEIC photos suggest an iPhone). Does not change the design; it decides which phone appears in the demo.
- DESIGN.md questions (overview confirmation, dials, palette), asked in one batch.

## 8. Next: document types with their own cards (direction agreed 2026-11-26, not yet designed)

User direction: limit to sticky notes, receipts, homework, gift cards, passes/tickets, plus Other. Nano (text only, on the laptop) classifies the document into one of these and extracts per-type fields from the transcribed lines; each type gets its own card at the top of the document and a compact version in the library; extracted fields are editable and the transcription underneath never changes. Proposed fields: sticky note (note, date, to-dos); receipt (store, date, total, item count); homework (subject, assignment, questions answered); gift card (store, balance, expiry; never show card number or PIN on the card); pass/ticket (event or venue, date, time, seat or zone). Government IDs excluded (sensitive personal data, demo risk). User skipped the pre-build Nano extraction test ("entirely capable"); risk: extraction quality unverified. Next session: a UI-focused design pass before this is specified.
