# Document declutter, hidden labels, fields that fill, one categorization

Date: 2026-11-29. Branch `ksnap-v1`. Builds on `docs/superpowers/specs/2026-11-29-library-card-finish-design.md` (Document Overview/Details/Pages, Task 1 done locally, undeployed). DESIGN.md is the design source; this spec lists its text changes at the end.

## Request (verbatim)

"fill out anything that needs to be filled in the repository including descriptions, labels, you may use browser control. small changes need to be made to the website but its mostly done. make sure only one version ever appears at a time. change the algorithm so that a LOT of hidden labels are applied to the documents, since nano isn't very smart. and lastly make sure the fields are actually filled out, and the categorization works. labels under ticket automatically hide, but make them able to appear. simplify the layout since its quite cluttered and somewhat ai like"

GitHub description and topics are the orchestrator's; this spec covers the app.

## What the code does today (local tree)

The screenshot is the deployed site, which predates the local Document redesign. Locally:

- **One version at a time:** already true. Overview (`ParsedDocument`, `app/src/components/TypeView.tsx:115`) renders no photo. Pages renders one `PageBlock` photo behind Show scan, with a Straightened / Original switch that swaps the same `<img>` (`app/src/components/PageBlock.tsx:75-86`). Print renders one `ScanFrame` for scanned types and no page photos (`app/src/components/PrintView.tsx:44`). Library cards and rows render only the stored thumbnail. There is no test pinning this.
- **Labels under the title:** locally the tags already sit inside the collapsed Details disclosure (`app/src/screens/DocumentScreen.tsx:128-162`). The chip row under the title in the screenshot is the deployed build.
- **Clutter left locally:** Details always renders `DeviceControl`, including the "On-device AI is on" box when nothing needs doing (`DocumentScreen.tsx:161`).
- **Dead code (flag, do not remove):** the `TypeView` default export, `ScanCard` and `HomeworkStrip` in `TypeView.tsx` (the photo-plus-"Not found" layout of the screenshot) are used only by `TypeView.test.tsx`.

## Root causes

1. **Ticket fields "Not found".** (a) The Nano filing prompt contradicts itself: `TITLE_PROMPT` says "Reply with exactly three lines" (`app/src/ai/prompts.ts:41`), and `fileDoc` appends the field request after up to 3000 characters of document text (`app/src/ai/library.ts:13-14`). Nano obeys the first instruction and returns three lines, so `labelled('Event')` finds nothing and `cleanFields` returns `{}` (`library.ts:27`). Unit tests mock compliant replies, so they never see this. (b) Fields are asked exactly once. Filing runs only while `titleSource === null` (`app/src/data/process.ts:56`), with the keys of the type at that moment (`process.ts:73`). When the type is later corrected (Show as, or a re-read), no one asks for the new type's keys, so a doc first filed as Homework keeps `Subject`/`Assignment` and shows empty Event/Date/Time/Seat.
2. **Categorization disagrees between screens.** Three resolvers: Document uses `docTypeUser ?? page1.docType ?? keywordType(subject)` (`app/src/lib/doctype.ts:54-61`); Library cards use `docTypeUser ?? doc.docType ?? keywordType(subject)` (`app/src/components/DocCard.tsx:14`); rows use `docTypeUser ?? keywordType(subject)` and ignore `doc.docType` entirely (`app/src/components/DocRow.tsx:22`, which also gates gift-card privacy). `doc.docType` is a write-once copy: set at first filing (`process.ts:75-76`) and by the thumbnail backfill only when missing (`app/src/data/thumb.ts:38`). A Retry or later read that changes page 1's type never reaches `doc.docType`, so the Library keeps "Homework" for Volunteer Ticket while the Document shows "Pass or ticket". The Document's "Ticket" is the free-text filing subject from Nano, not the type.
3. **Few labels.** Search sees only title, subject, at most 5 Nano tags and the first 600 characters of text (`library.ts:45`, `app/src/pages/Library.tsx:19`). Nothing else describes a document.

## Assumptions (no question met the bar)

1. Fields and hidden labels come from the **cloud page read**, which already sees the photo and returns structured JSON. Nano keeps title, subject and the 3 to 5 shown tags and stops being asked for fields. No new data leaves the device: the photo already goes to the cloud for every read.
2. "Hidden labels" = up to 60 lowercase labels per document: the cloud read's 15 to 30 per page, plus Nano's tags, plus a fixed list of words for the type. They feed search and the type fallback. Only the tags show, inside Details; a "Show all labels (N)" control reveals the rest there.
3. "Labels under ticket automatically hide, but make them able to appear" is met by Details (closed by default) plus that control. The chip row never returns under the title.
4. Existing documents get labels and fields once, when opened: page 1 is re-read in the cloud for metadata only (its lines are ignored), as the thumbnail backfill already does for outlines.
5. "Simplify the layout": the local Overview / Details / Pages structure stays. Remaining cuts: no on-device box once on, provenance stays one muted line, and nothing new is added to the reading view. The deploy (orchestrator) is what removes the screenshot's clutter from the live site.
6. Categorization: one stored `doc.docType` that is recomputed after every read, kept equal to `effectiveType` minus the user's choice, and every screen resolves `docTypeUser ?? doc.docType ?? fallback` through one function.

## Approaches considered

- **A. Cloud read returns fields and labels; one recompute after every change (chosen).** Structured output from the smarter model, no extra model call for new pages, fixes stale type and fields at the same seam.
- B. More Nano calls (one per field, one for synonyms). Slow on device, still unreliable, and phones without Nano never get them.
- C. Fix only the Nano prompt. Leaves the once-only filing and the stale `doc.docType`, so corrected types still show empty fields.

## Design

### Cloud read (`app/src/ai/prompts.ts`, `app/src/lib/doctype.ts`, `app/src/ai/read.ts`)

- `READ_SCHEMA` gains optional `labels: string[]` and optional `fields`: an object with every key in `FIELD_KEYS` (Subject, Assignment, Store, Balance, Expiry, Event, Date, Time, Seat, Total), all optional strings.
- `READ_PROMPT` appends: `' Also give labels: 15 to 30 lowercase words or short phrases someone might search to find this page: what it is, synonyms, category, names, places, organisations, events, subjects, months and years in words, and related terms. Never a card number or PIN.' + ' Also give fields, only those the page shows: Subject, Assignment, Store, Balance, Expiry, Event, Date, Time, Seat, Total (Event is the event, venue or attraction name). Never a card number or PIN.'`
- `parseReadMeta` returns `labels: string[]` (via `cleanLabels`, max 30) and `fields: Record<string, string>` (via `cleanFields(docType ?? 'other', …)` restricted to known keys; the gift-card number filter applies when `docType === 'gift_card'`).
- `cleanLabels(raw: unknown, max: number): string[]`: strings only, `maskDigits`, lowercase, whitespace collapsed, trimmed, 1 to 40 chars, drops anything matching the long-number or PIN patterns after masking (a `•` present), de-duplicated in order, at most `max`.
- `processPage` saves `labels` and `fields` on the page when non-empty.

### One derived metadata step (`app/src/data/process.ts`, `app/src/data/docs.ts`)

- `TYPE_WORDS: Record<DocType, string[]>` in `doctype.ts`: ticket_or_pass `['ticket','pass','admission','entry','event']`, receipt `['receipt','purchase','store','bill']`, homework `['homework','worksheet','assignment','school']`, gift_card `['gift card','card','balance']`, sticky_note `['sticky note','note','reminder']`, other `[]`.
- `detectedType` fallback becomes `page1.docType ?? keywordType(subject) ?? keywordType(page1.labels.join(' ')) ?? 'other'`.
- `derivedMeta(doc, pages): { docType: DocType; labels: string[]; fields?: Record<string,string> }`, pure:
  - `docType` = `detectedType(pages, doc.subject)` (never the user's choice; `effectiveType` still applies `docTypeUser` on top).
  - `labels` = `cleanLabels([...doc.tags, ...pages by index flatMap labels, ...TYPE_WORDS[effectiveType]], 60)`.
  - `fields` omitted when `doc.fieldsUserSet`; else `cleanFields(t, pick({...doc.fields, ...page1.fields}, FIELD_KEYS[t]))` with `t = effectiveType(doc, pages)`. Cloud values win over older Nano values.
- `refreshDoc(uid, docId): Promise<void>` in `docs.ts`: reads pages, then in a transaction reads the doc, computes `derivedMeta`, writes only the keys whose value changed (no `updatedAt` bump). Called after every successful read in `process()`, after `setDocType`, after `acceptGroup` (on the target doc), and by the backfill below. `fileIfReady` writes the same `derivedMeta` values with its save.
- `fileDoc` (Nano) drops the field request (`FIELD_PROMPT` and the `docType` parameter go); its return keeps `fields: {}` out. `TITLE_PROMPT` is unchanged.

### Backfill for documents read before this (`app/src/data/docs.ts`, `app/src/pages/Document.tsx`)

- `backfillMeta(uid, docId): Promise<void>`: page 1 done with `labels === undefined` → `getImage` → `readPage` → `updateDoc(page, { labels, fields, ...(docType && !page.docType ? { docType } : {}) })` → `refreshDoc`. Lines are ignored. On failure it writes nothing, so the next visit retries. A page whose read returns no labels gets `labels: []` so it is not re-read forever.
- `Document.tsx` calls it once per document per session when the page snapshot shows that condition. It does not need Nano.

### Every screen uses one type (`DocCard.tsx`, `DocRow.tsx`)

- `DocRow` gift-card check uses `cardShape(doc)` from `DocCard.tsx`. `cardShape` stays the Library resolver.

### Search (`app/src/ai/library.ts`, `app/src/pages/Library.tsx`)

- `keywordCandidates` hay adds `d.labels`. The Nano search summary adds the first 20 labels after the tags. `Doc.labels?: string[]`.

### Rules (`firestore.rules`)

- docs: `(!('labels' in d) || (d.labels is list && d.labels.size() <= 60))`.
- pages: `labels` list `<= 40`, `fields` map `<= 12`.

### Document page (`app/src/screens/DocumentScreen.tsx`, `app/src/components/TagList.tsx`)

- Details: `TagList` of the tags as now; when `doc.labels` holds labels not in the tags, a ghost small button "Show all labels (N)" / "Hide labels" (`aria-expanded`, 44px touch) toggles a second `TagList` of those labels (`TagList` gets `max?: number`, default 5). Gift card labels pass through `display` like tags.
- `DeviceControl` renders only when `device !== 'on'`.
- Tests pin: Overview renders no `img`; Pages with scan open renders exactly one `img` for the selected page in either view.

## White background on every derived image (added request)

User, verbatim: "to make it cleaner, from all images completely remove the background, make it white". Screenshot: the Volunteer Ticket Library card shows grey granite along the ticket's top-left, bottom strip and right edge, inside the pale-green card.

### Root causes

4. **Small items are never straightened for the Library card or Pages.** `makeThumb` warps only when `coversPage(q)` (outline at least 25% of the photo, `app/src/lib/quad.ts:30`); otherwise it crops the axis-aligned `box` with 1.5% padding per side (`app/src/lib/thumb.ts:19-21`, `app/src/lib/crop.ts:5,15`). A ticket lying on a counter is under 25%, so its card is a padded rectangle around a tilted ticket: counter at every edge and corner. `PageBlock` has the same gate (`app/src/components/PageBlock.tsx:50`), so Pages shows the raw photo for small items. `ScanFrame` (Overview/print scan view) has no gate and does warp.
5. **The model's corners are approximate.** Even a warped image keeps a thin band of surface where the cloud quad sits a little outside the paper; nothing trims it (`quad.ts:93`).
6. **Pixels outside the photo are black.** The warp writes alpha 255 and leaves RGB at 0 for samples outside the photo (`quad.ts:102-103`).
7. **Old thumbnails are never remade.** `useThumb` regenerates only when `!doc.thumb || !doc.thumbV` (`app/src/lib/useThumb.ts:60`); the backfill re-reads the outline only when the page has neither quad nor box (`app/src/data/thumb.ts:22`), so a box-only page keeps its box crop forever.

### Assumptions

7. Derived images only. Stored photos stay untouched: Retry, the read and any later re-straighten need the original pixels.
8. Pages keeps its **Original** view as the untouched photo, because it exists to check the read against the source. Every other image (Library card and row thumbnail, Pages Straightened, Overview/print scan frame) shows only the paper on white. If the user means Original too, the change is removing that toggle.
9. Least code, geometric: warp every usable quad (no 25% gate), shrink the quad 1.5% toward its centroid before warping so the loose model edge falls outside, and fill anything outside the photo with white. Ceiling: rounded or torn corners still show a speck of surface in the corner triangles; the upgrade is a cloud segmentation mask, not in this change.
10. Thumbnails are remade once: `THUMB_V = 3`; a doc with `thumbV < 3` regenerates as it scrolls into view, and the backfill re-reads page 1 when it has no quad (and stores missing labels/fields from that same read, so one read serves both backfills).

### Design

- `insetQuad(q: Quad, f = 0.015): Quad` in `quad.ts`: each corner moves `f` of the way to the centroid, rounded and clamped 0..1000.
- `straightenToDataUrl` warps `insetQuad(q)` and writes 255 to RGB for samples outside the photo.
- `makeThumb` straightens whenever `parseQuad(quad)` is non-null; the box crop remains only for pages with no usable quad.
- `PageBlock` straightens whenever `parseQuad(page.quad)` is non-null.
- `THUMB_V = 3` exported from `app/src/lib/thumb.ts`; `docs.ts:68`, `data/thumb.ts:38` write it; `useThumb` treats `(doc.thumbV ?? 0) < THUMB_V` as stale; `backfillThumb` re-reads when `!quad`, patching missing `labels`/`fields` with the quad, box, type and paper traits, then calls `refreshDoc`.
- `coversPage` stays exported; if no caller is left it is flagged, not removed.

## Non-goals

No chip row under the title, no new page or route, no new dependency, no change to the Library card components beyond the thumbnail they are given (another implementer owns `app/src/components/ui/tear-ticket.tsx` and `app/src/lib/useProximityTilt.ts`; no task touches them), no previous-upload history, no removal of the flagged dead code.

## Anti-goals

Labels shown as a wall of chips by default; a card number or PIN in labels or fields; a Nano-less phone left with empty fields; a user-edited field or chosen type overwritten.

## DESIGN.md text changes (applied by the orchestrator, Task 0)

1. Line 28, replace `No tag chips on rows or cards (tags stay on the document page and in search).` with `No tag chips on rows or cards (tags stay in the document's Details; tags and hidden labels feed search).`
2. Line 29, replace `Details holds the filing subject, Show as, editable fields, tags, read timings and on-device setup.` with `Details holds the filing subject, Show as, editable fields, up to five tags with a quiet "Show all labels (N)" control for the hidden search labels, and one muted line saying where filing and the read ran. On-device setup appears there only while it needs action; once it is on, the "Filed on device" label says enough. Overview never shows a photo, and only one photo of a page is ever on screen.`
3. Anti-patterns list, append: `- Two versions of the same photo on screen at once; a chip row under the document title; the on-device AI box once it is on; empty "Not found" fields in the reading view; the table, counter or any surface around the paper in a card, scan frame or straightened view (everything outside the paper is white; only Pages → Original shows the untouched photo).`
4. Line 28, replace `Every row and card shows a corrected picture of page 1 (straightened with the cloud outline;` with `Every row and card shows a corrected picture of page 1 (straightened with the cloud outline, tightened slightly so only the paper shows, on white;`
