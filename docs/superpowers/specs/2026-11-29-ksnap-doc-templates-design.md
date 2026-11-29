# kSnap: document-type views (design spec)

Date: 2026-11-29. Branch `ksnap-v1`. Extends `docs/superpowers/specs/2026-11-26-ksnap-design.md` (section 8 direction). Visual rules: `DESIGN.md` (palette #92, Optima/Satoshi/Geist Mono, 6px radius, light only). Deadline: Nov 30 2026 2:00 PM PT, demo and Devpost still to do, so the build is ordered so it can stop after any task and still demo.

## 1. Intent

A document is shown the way the thing in the photo looks. Sticky notes and homework get typeset templates. Gift cards, passes or tickets, and receipts get the photo cropped to the item and shown at the item's shape, with a few fields beside it. The transcription underneath never changes.

## 2. Goals, non-goals, anti-goals

Goals:
- The cloud page read also returns the page's type and the item's outline box, in the same call.
- A document's type comes from its first page; the user can override it with "Show as" and the override is never overwritten automatically.
- Five views: sticky note, homework header, gift card, pass or ticket, receipt. "Other" looks like today.
- Per-type fields from the existing on-device filing step, editable.
- Gift card numbers and PINs are never extracted, blurred in the photo, masked in the text until "Show", always masked in print.
- Print follows each view.

Non-goals (v1):
- Perspective straightening, corner detection, client-side edge detection.
- Re-reading or re-classifying existing documents (they get a keyword fallback).
- Library row changes (the Library chat redesign owns that screen).
- Refilling fields after the user switches type (fields show empty and stay editable).
- Government IDs (excluded in spec section 8).
- New colors, fonts or dependencies.

Anti-goals:
- Changing what is written. The prompt's verbatim instruction stays word for word; fields never write back into lines.
- A gift card number or PIN in a field, a log, the print, or the screen before "Show".
- A template that reads as a stock "card UI" (DESIGN.md anti-patterns apply).

## 3. Approaches considered

Type detection:
- A. Cloud read returns `docType` in its JSON schema (chosen). The model sees the photo, so it can tell a gift card from a receipt; it runs on the reading device, so phones get a type too; cost is a few output tokens.
- B. On-device filing returns the type (today's free-text `subject`). Text only, laptop only, after all pages finish; cannot see shape. Kept only as the fallback for old documents (keyword match on `subject`).

Outline:
- A. Plain box `[ymin, xmin, ymax, xmax]` scaled 0 to 1000 in the same call (chosen). Gemini's native box convention, cheap, crop by canvas.
- B. Four corners plus perspective warp. Better on angled photos, more output, more math; cut for the deadline.
- C. Client-side edge detector. New dependency or a lot of code; rejected.

Fields:
- A. Existing on-device filing prompt plus a per-type field list appended in code (chosen). Keeps the on-device story, no Remote Config change for fields.
- B. Fields from the cloud read. Moves more work to the cloud and changes the read prompt more; rejected.

## 4. Design

### 4.1 Types

`DocType = 'sticky_note' | 'receipt' | 'homework' | 'gift_card' | 'ticket_or_pass' | 'other'`.

UI labels: Sticky note, Receipt, Homework, Gift card, Pass or ticket, Other.

Effective type, first match wins:
1. `doc.docTypeUser` (set only by the user through "Show as").
2. `docType` of the page with the lowest `index`, when that page is `done` and has a valid `docType`.
3. Keyword match on `doc.subject` (case-insensitive): `receipt` → receipt; `worksheet` or `homework` → homework; `sticky` → sticky_note; `gift card` → gift_card; `ticket` or `pass` (whole word) → ticket_or_pass.
4. `other`.

### 4.2 Cloud read change

`READ_PROMPT` keeps every existing sentence unchanged and gets this sentence appended (with one leading space):

```
Also give docType: sticky_note, receipt, homework (worksheets and homework), gift_card, ticket_or_pass, or other; and box: the outline of the paper, note or card in the photo as [ymin, xmin, ymax, xmax] scaled 0 to 1000.
```

`READ_SCHEMA` adds `docType: Schema.enumString({ enum: [...DOC_TYPES] })` and `box: Schema.array({ items: Schema.integer() })`, both in `optionalProperties` so a reply without them still parses.

Parsing (`parseReadMeta(json)`): `docType` is kept only when it is one of the six values, else `null`. `box` is kept only when it is an array of exactly four finite numbers, else `null`. Both missing, malformed, or the whole reply lacking them never fails the read; lines parse exactly as today.

Remote Config: `getSetting('read_prompt')` returns the Remote Config value when the console has a `read_prompt` parameter, else the code default. The repo has no record of a `read_prompt` parameter being published (PROGRESS.md), so the code default applies. User action, once: Firebase console → Remote Config; if a `read_prompt` parameter exists, delete it (the new code default then applies) or replace its value with the new full prompt. The client caches Remote Config for 1 hour. The schema change is code-only and needs nothing in the console.

Risk: the extra sentence could shift transcription behavior. Mitigation: the verbatim instruction is untouched and comes first; Task 1 reruns one real receipt and one homework photo and compares the lines with the previous read.

### 4.3 Data model additions (Firestore)

- `pages/{pageId}`: `docType` (one of the six, or absent), `box` (array of 4 integers 0 to 1000, `null`, or absent). Written once by the reading device with `status: 'done'`.
- `docs/{docId}`: `docTypeUser` (one of the six, `null`, or absent), `fields` (map of string to string, at most 8 keys, each value at most 120 characters, trimmed by the client), `fieldsUserSet` (boolean, absent means false).
- Photos unchanged: base64 JPEG in `images/{pageId}`; cropping happens at display time.

Security rules (`firestore.rules`): the docs match gets `create, update` validation: `docTypeUser` absent, null, or in the six values; `fields` absent or a map with `size() <= 8`; `fieldsUserSet` absent or bool. The pages match adds: `docType` absent or in the six values; `box` absent, null, or a list with `size() == 4`. Read and delete stay owner-only. Rules are deployed by the user's request only, with the repo's command: `npx --yes firebase-tools deploy --only firestore:rules --project ksnap-29e78 --non-interactive`.

Rule tests run in the Firestore emulator with the installed `firebase` SDK (`connectFirestoreEmulator` with `mockUserToken`), started by `npx --yes firebase-tools emulators:exec --only firestore`. No new dependency. The emulator needs Java, which is not installed on this machine; without it the rule tests are skipped and that is stated.

### 4.4 Fields

Filing (`fileDoc`) gets the effective type. For types with fields, code appends to the filing prompt:

```
Then one line for each of these, with "unknown" when the text does not say: {keys}. Never include a card number or PIN.
```

Keys per type (the labels are the keys):
- homework: Subject, Assignment
- gift_card: Store, Balance, Expiry
- ticket_or_pass: Event, Date, Time, Seat
- receipt: Store, Date, Total
- sticky_note, other: none (no prompt change)

Parsing reuses the labelled-row parser. A value of `unknown` or empty is dropped. For gift cards, any value containing a run of 8 or more digits (spaces and dashes allowed between digits) is dropped.

Computed, never from the model, shown read-only:
- Homework "Questions answered": `answered of total`, where total is the count of distinct non-empty labels across all pages and answered is those with at least one handwritten line.
- Receipt "Items": count of lines that contain ` | ` and end in a price (`\d+[.,]\d{2}` at the end, optional currency sign).

Fields are saved with the title through the same `titlePatch` rule, and only when `fieldsUserSet` is false. Editing a field saves on blur or Enter and sets `fieldsUserSet: true`.

### 4.5 Views

All views sit between the title block and the page list on the Document screen. The page blocks below stay as today (photo, lines, editing).

"Show as": a small ghost button beside the document type field, "Show as: Receipt" with a caret, opening the shadcn DropdownMenu (already in the repo) with the six types plus "Automatic (<detected type>)". Choosing a type writes `docTypeUser`; "Automatic" writes `null`.

Sticky note: per page, a square note (`aspect-square`, grows when the text is longer), max width 22rem, `--accent` fill `#e9ffe1`, 1px `--border` `#cdcfb7`, 6px radius, no tilt, no shadow, padding 24px. Lines in Optima (printed 400 muted, handwritten 500 ink) at 1.125rem. Label groups separated by a 1px `--border` hairline. Tags under the note. Several pages: notes wrap in a row with 16px gaps.

Homework header: one hairline-ruled strip (top and bottom `--border`, no fill): Subject, Assignment (editable inputs), Questions answered `6 of 8` in Geist Mono. The typeset page below is unchanged.

Scanned shape (gift card, pass or ticket, receipt): first page's photo cropped to its box, shown in a frame at the item's shape, fields to the right on laptop (image about 7/12, fields 5/12), stacked on phone. The image is drawn stretched to the frame (canvas `drawImage` to the target size), 6px radius, 1px border.
- Crop: box clamped to 0 to 1000, padded 1.5% per side, converted to pixels; rejected (`null`) when the numbers are not four finite values, when min ≥ max on either axis, or when the area is under 4% of the photo.
- Frame aspect (width / height): gift card 1.586 (1 / 1.586 when the crop is portrait); pass or ticket: crop aspect clamped to [2, 3.2] when landscape, [1/3.2, 1/2] when portrait; receipt: crop aspect clamped to [0.2, 0.6].
- Fallback: no box, rejected box, or image load failure shows the full photo at its own aspect.
- Receipt: same frame next to its fields plus "Items"; the itemized table stays in the page lines below.
- Fields: label in Satoshi 0.8125rem muted, value in an editable input; Total, Balance, Date, Time and Seat values in Geist Mono tabular figures.

Gift card privacy:
- The framed image and the page photo carry a CSS blur (`blur-md`) and the page lines render masked and read-only until the user clicks "Show" (one toggle per document view, state not saved; "Hide" puts it back).
- Masking (`maskDigits`): every run of 8 or more digits (spaces or dashes allowed between digits) shows only its last 4 digits, the rest as `•`; digits after the word `PIN` (any case, optional colon) are fully replaced by `•`.
- Print always uses the blurred image and masked lines.
- Lines and fields are never written to the console or any log. Access stays owner-only through the per-uid rules.

### 4.6 Print

- Sticky note: the note(s) instead of the grouped line list.
- Homework: today's print layout with the header strip (Subject, Assignment, Questions answered) under the title line.
- Scanned shapes: the framed image (gift card blurred), then the fields as a two-column list, then today's grouped lines (gift card masked).
- Other: unchanged.

## 5. DESIGN.md changes (exact replacement text)

Section 1, "Content per page", replace the Document bullet with:
```
- Document: title and subject (editable), a "Show as" menu beside the type, the document-type view (below), per-page block: photo, status, lines (each line: label, text with rendered math, kind marker printed/handwritten, where-it-ran label when AI touched it); Add page; Export; on-device status. Document-type views: sticky note (a square mint note card with the text and tags), homework (a ruled strip with subject, assignment and questions answered above the typeset page), gift card, pass or ticket, and receipt (the photo cropped to the item and shown at its shape, a few editable fields beside it). Gift card photos are blurred and long numbers masked until Show.
```
Section 1, replace the Print bullet with:
```
- Print: title, type, date, lines in order grouped by label. Printed lines in the muted ink, handwritten lines in full ink. Table rows (receipt items) print as aligned columns. Sticky notes print as their note card; homework adds its strip; gift cards, passes and receipts print the cropped image and fields above the lines (gift card blurred and masked).
```
Section 3, append to "How colors are used":
```
The sticky note is the one filled surface: `--accent` `#e9ffe1` with a 1px `--border` `#cdcfb7`; no yellow.
```
Section 5, replace the Print bullet with:
```
- Print: single column, generous margins, no labels about where AI ran. Photos only in the scanned-shape views (gift card, pass or ticket, receipt), cropped to the item.
```
Section 5, add after the Desktop document bullet:
```
- Document-type views sit between the title block and the pages. Scanned shapes: cropped image about 7/12 and fields 5/12 on laptop, stacked on phone; the image is stretched to the item's shape (gift card 1.586:1, ticket long, receipt tall and narrow). Sticky notes: square, max 22rem, wrapping in a row.
```
Section 6, replace the glassmorphism bullet with:
```
- Purple/blue gradients, glows, glassmorphism. Two exceptions, by the user's choice: the three-steps panel on the home page is frosted (translucent near-white, background blur, 1px border, 6px radius, no glow, gradient or shadow), and gift card photos carry a CSS blur until Show, for privacy, not decoration.
```

## 6. Build order and cuts

1. `docType` and box from the read, rules. 2. Effective type and "Show as". 3. Sticky note. 4. Fields and homework header. 5. Scanned frame for gift card and pass. 6. Gift card privacy. 7. Receipt image.
Cut first if time runs short: 7 (receipt image), then the pass part of 5. Task 6 is never cut while gift cards are shown in the scanned view; if 6 cannot ship, gift cards render as Other.

Starts only after the Library chat redesign (`docs/superpowers/plans/2026-11-29-ksnap-library-chat.md`) has landed, because it touches `AppHeader`, which the Document screen also uses.
