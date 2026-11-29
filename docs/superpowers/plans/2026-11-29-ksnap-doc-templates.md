# kSnap document-type views Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show sticky notes, homework, gift cards, passes or tickets, and receipts in their own views, with the type and item outline coming from the existing cloud page read.

**Architecture:** The cloud read returns `docType` and a 0 to 1000 `box` per page. Pure helpers in `app/src/lib/doctype.ts` and `app/src/lib/crop.ts` decide the effective type, fields, masking and crop. A `TypeView` component on the Document screen renders the per-type view above the unchanged page blocks; `PrintView` follows it.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn (DropdownMenu, Input, Button already in the repo), Motion, Phosphor, Firebase AI Logic, Firestore, Vitest + Testing Library (jsdom).

**Spec:** `docs/superpowers/specs/2026-11-29-ksnap-doc-templates-design.md`. Visual source: `DESIGN.md`.

## Global Constraints

- **Gate:** Task 1 starts only after the Library chat redesign (`docs/superpowers/plans/2026-11-29-ksnap-library-chat.md`, touching `AppHeader`, `LibraryScreen`, `PromptBar`) has landed and its commits are on `ksnap-v1`. Do not edit `AppHeader.tsx`, `LibraryScreen.tsx` or `PromptBar.tsx` in this plan.
- **Budget:** about 6 hours of agent time in total (estimates per task). Cut order if time runs short: Task 7, then the pass part of Task 5. Task 6 is never cut while gift cards use the scanned view; if Task 6 cannot ship, `TypeView` renders gift cards as Other.
- **Every task ends with** `cd app && npm test && npx tsc -b && npm run build && npm run lint`: exit 0, no unhandled errors in the output.
- No new dependency (npm or shadcn component). Tailwind utilities only; no new CSS files; tokens only from `app/src/index.css` as recorded in `DESIGN.md`. No new colors.
- `READ_PROMPT`'s existing sentences stay byte-for-byte; only the spec 4.2 sentence is appended.
- Type values exactly: `'sticky_note' | 'receipt' | 'homework' | 'gift_card' | 'ticket_or_pass' | 'other'`; labels: Sticky note, Receipt, Homework, Gift card, Pass or ticket, Other.
- Lines and fields are never passed to `console.*` or any logger.
- Reading: run `graphify query "<question>"` in the repo root before opening any non-exempt file (AGENTS.md point 8).
- `ponytail` ladder (AGENTS.md point 2): reuse `groupByLabel`, `titlePatch`, `TagList`, `Photo`, `LineBody`, `WhereLabel`, the labelled-row parser in `fileDoc`.
- TDD (`superpowers:test-driven-development`) for every logic step marked as a test step. Visual steps: run the app (`cd app && npm run dev`, wireframe routes or a signed-in document) at 375, 768, 1280 and 1440 px wide, then the `DESIGN.md` dial check (DESIGN_VARIANCE 6, MOTION_INTENSITY 4, VISUAL_DENSITY 5, section 6 anti-patterns) and the `apple-design` checklist (contrast, 44x44 touch targets on coarse pointers, text scaling, reduced motion). UI passes use `frontend-design:frontend-design` with `DESIGN.md`.
- Every user-facing string goes through `no-ai-slop` once, when finished. No em-dashes in UI strings.
- Agents do NOT write `PROGRESS.md`; the orchestrator does. Commits: Conventional Commits (`feat:`, `fix:`, `test:`), no AI attribution, no `Co-Authored-By` trailer.
- `firestore.rules` is deployed only when the user asks: `npx --yes firebase-tools deploy --only firestore:rules --project ksnap-29e78 --non-interactive`.
- Before Task 2, the orchestrator applies the spec section 5 `DESIGN.md` replacement text inline (a user-approved DESIGN.md update).

## Review Focus

- An old document with no `docType` on any page and a free-text subject like "Lecture notes": must show as Other, not crash. Test in Task 2 (`effectiveType` with `subject: 'Lecture notes'`).
- A box covering the whole photo or inverted (`ymin > ymax`): whole photo is fine, inverted must fall back. Tests in Task 5.
- A gift card number split as `6006 4912 3456 7890` or with dashes: must mask. Test in Task 6.
- The user picks "Show as" while the first page is still reading: the user choice wins and stays after the read finishes. Test in Task 2.
- A field value over 120 characters or a model reply with 12 labelled rows: trimmed to 120 and at most 8 keys, so the rules never reject the filing write. Test in Task 4.

---

### Task 1: docType and box from the cloud read, rules (about 1 h)

**Files:**
- Create: `app/src/lib/doctype.ts`, `app/src/lib/doctype.test.ts`, `app/src/rules.emulator.test.ts`
- Modify: `app/src/ai/prompts.ts` (READ_PROMPT, READ_SCHEMA), `app/src/ai/read.ts`, `app/src/data/process.ts` (`processPage`), `app/src/lib/types.ts`, `firestore.rules`
- Test: `app/src/lib/doctype.test.ts`, `app/src/data/process.test.ts`, `app/src/ai/prompts.test.ts`

**Interfaces:**
- Produces (in `lib/types.ts`): `export type DocType = 'sticky_note' | 'receipt' | 'homework' | 'gift_card' | 'ticket_or_pass' | 'other'`; `export type Box = [number, number, number, number]`; `Page` gains `docType?: DocType | null; box?: Box | null`; `Doc` gains `docTypeUser?: DocType | null; fields?: Record<string, string>; fieldsUserSet?: boolean`.
- Produces (in `lib/doctype.ts`): `export const DOC_TYPES: readonly DocType[]`; `export const TYPE_LABEL: Record<DocType, string>`; `export function parseReadMeta(json: string): { docType: DocType | null; box: Box | null }` (never throws).
- `readPage` returns `{ lines, ms, model, docType, box }`; `processPage` saves `docType` and `box` with `status: 'done'`.

- [ ] **Step 1: Write failing tests** in `doctype.test.ts`:
  - `parseReadMeta('{"lines":[],"docType":"receipt","box":[10,20,900,800]}')` → `{ docType: 'receipt', box: [10,20,900,800] }`
  - `docType: 'invoice'` → `docType: null`; `docType` missing → `null`; `box: [1,2,3]` → `box: null`; `box: [1,2,'a',4]` → `null`; `box: null` → `null`; invalid JSON `'nope'` → `{ docType: null, box: null }` (no throw).
  - In `prompts.test.ts`: `READ_PROMPT` starts with the previous prompt text unchanged (keep the old text as a test constant) and ends with the spec 4.2 sentence verbatim.
  - In `process.test.ts`: a fake `read` returning `docType: 'gift_card', box: [0,0,500,500]` makes `savePage` receive both with `status: 'done'`.
- [ ] **Step 2:** `cd app && npx vitest run src/lib/doctype.test.ts src/ai/prompts.test.ts src/data/process.test.ts` → FAIL.
- [ ] **Step 3: Implement.** Append the exact spec 4.2 sentence (with a leading space) to `READ_PROMPT`. `READ_SCHEMA`: add `docType: Schema.enumString({ enum: [...DOC_TYPES] })`, `box: Schema.array({ items: Schema.integer() })`, `optionalProperties: ['docType', 'box']`. `readPage` calls `parseReadMeta(response.text())` next to `parseReadResponse`. `parseReadResponse` is unchanged.
- [ ] **Step 4: Rules.** In `firestore.rules`, split the docs match into `allow read, delete: if owner(uid);` and `allow create, update: if owner(uid) && validDoc(request.resource.data);` with a `validDoc` function per spec 4.3 (`docTypeUser` absent, null, or in the six; `fields` absent or `is map && size() <= 8`; `fieldsUserSet` absent or `is bool`). Pages: add `docType` absent or in the six, and `box` absent, null, or `is list && size() == 4`. Use `!('k' in data) || ...` for absence.
- [ ] **Step 5: Rule tests** in `app/src/rules.emulator.test.ts`, with `// @vitest-environment node` and `describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)`. They use `initializeApp({ projectId: 'demo-ksnap' })`, `getFirestore`, and `connectFirestoreEmulator(db, host, port, { mockUserToken: { user_id: 'alice' } })`. Cases: alice writes `docTypeUser: 'receipt'` → allowed; `docTypeUser: 'passport'` → denied; `fields` with 9 keys → denied; page with `box: [1,2,3]` → denied; page with `docType: 'gift_card', box: [0,0,10,10]` → allowed; bob (second app, `user_id: 'bob'`) reading alice's doc → denied. Run `java -version`. If Java is present, run `npx --yes firebase-tools emulators:exec --only firestore --project demo-ksnap "cd app && npx vitest run src/rules.emulator.test.ts"` and expect PASS. If not, report "rules not emulator-tested: no Java" verbatim.
- [ ] **Step 6: Real-photo check.** With the dev app signed in, read one receipt and one homework photo. Compare their lines with the same photos' earlier reads in Firestore (no words changed). Report the `docType` and `box` values. If no signed-in session is available, say so.
- [ ] **Step 7:** Global gate command → exit 0. Commit `feat: read document type and item outline with the page`.

### Task 2: effective type and the "Show as" menu (about 1 h)

**Files:**
- Modify: `app/src/lib/doctype.ts`, `app/src/lib/doctype.test.ts`, `app/src/data/docs.ts`, `app/src/screens/DocumentScreen.tsx`, `app/src/pages/Document.tsx`, `app/src/pages/Document.test.tsx`

**Interfaces:**
- Consumes: Task 1 types, `DOC_TYPES`, `TYPE_LABEL`.
- Produces: `export function keywordType(subject: string): DocType | null`; `export function detectedType(pages: Page[], subject: string): DocType` (steps 2 to 4 of spec 4.1); `export function effectiveType(doc: Doc, pages: Page[]): DocType` (`doc.docTypeUser ?? detectedType(...)`); in `docs.ts`: `export async function setDocType(uid: string, docId: string, t: DocType | null): Promise<void>` (`updateDoc` of `docTypeUser` and `updatedAt`); `DocumentScreenProps.onShowAs?: (t: DocType | null) => void`.

- [ ] **Step 1: Failing tests:**
  - `keywordType('Receipt')` → `'receipt'`; `'Chemistry worksheet'` → `'homework'`; `'Math homework'` → `'homework'`; `'Concert ticket'` → `'ticket_or_pass'`; `'Bus pass'` → `'ticket_or_pass'`; `'Passage notes'` → `null` (whole word); `'Gift card'` → `'gift_card'`; `'Lecture notes'` → `null`.
  - `effectiveType`: user `'receipt'` with first page `docType: 'homework'` → `'receipt'`; user `null` → first page's `'homework'`; first page by lowest `index`, not array order; first page `status: 'reading'` with user `'gift_card'` → `'gift_card'`, and after the page turns done with `'receipt'` still `'gift_card'`; no page types and subject `'Receipt'` → `'receipt'`; no page types and subject `'Lecture notes'` → `'other'`; invalid stored `docType: 'x'` is ignored.
  - `Document.test.tsx` (existing harness): opening "Show as" and choosing "Gift card" calls `setDocType` with `'gift_card'`; "Automatic (Receipt)" calls it with `null`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement** the helpers and `setDocType`. In `DocumentScreen`, beside the type input, add a ghost `Button` `Show as: {TYPE_LABEL[type]}` with a Phosphor `CaretDownIcon`. It opens the existing `@/components/ui/dropdown-menu` with "Automatic ({detected label})", a separator, then the six labels, the current one checked. `Document.tsx` passes `onShowAs` → `setDocType(...).catch(fail('The view did not change. Try again.'))`.
- [ ] **Step 4: Visual check** at 375/768/1280/1440: the menu fits beside the type field and wraps under it on phone; target 44x44 on coarse pointers; 6px radius; tokens only; dial check and apple-design checklist; `no-ai-slop` on the new strings.
- [ ] **Step 5:** Global gate → exit 0. Commit `feat: show as menu and document type detection`.

### Task 3: sticky note view (about 0.75 h)

**Files:**
- Create: `app/src/components/TypeView.tsx`, `app/src/components/TypeView.test.tsx`
- Modify: `app/src/screens/DocumentScreen.tsx`, `app/src/components/PrintView.tsx`, `app/src/pages/Document.print.test.tsx`, `app/src/wireframes/WireframeDocument.tsx` (add a sticky note sample so it can be seen without sign-in), `app/src/fixtures.ts` (invented sample lines only)

**Interfaces:**
- Consumes: `effectiveType`, `groupByLabel` (`lib/lines.ts`), `TagList`.
- Produces: `export default function TypeView(p: { type: DocType; doc: Doc; pages: Page[]; photos: Record<string, string>; onFields?: (f: Record<string, string>) => void; print?: boolean })`; `export function StickyNote({ page, tags }: { page: Page; tags: string[] })`. `PrintView` gains a `type: DocType` prop.

- [ ] **Step 1: Failing tests:** `TypeView` with `type: 'sticky_note'` and two done pages renders two elements with `aria-label="Sticky note"` (spec: one photo is one note); lines of two labels render with one hairline separator between groups; tags render under the note; `type: 'other'` renders nothing. Print test: with `type: 'sticky_note'`, `PrintView` renders the note and not the grouped line list.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement** per spec 4.5 sticky note (classes: `aspect-square w-full max-w-[22rem] rounded-[6px] border border-border bg-accent p-6`; lines `font-page text-[1.125rem] leading-[1.6]` with the printed/handwritten weight and ink rules; groups divided by `border-t border-border`). Notes wrap `flex flex-wrap gap-4`. Mount `TypeView` in `DocumentScreen` between the title block and `GroupSuggestion`.
- [ ] **Step 4: Visual check** at the four widths plus print preview; dial check; apple-design checklist (ink on `#e9ffe1` is 15.55:1 per DESIGN.md).
- [ ] **Step 5:** Global gate → exit 0. Commit `feat: sticky note view`.

### Task 4: per-type fields and the homework header (about 1 h)

**Files:**
- Modify: `app/src/lib/doctype.ts` (+ test), `app/src/ai/prompts.ts`, `app/src/ai/library.ts` (+ `library.test.ts`), `app/src/data/process.ts` (+ test), `app/src/data/docs.ts`, `app/src/components/TypeView.tsx` (+ test), `app/src/components/PrintView.tsx`, `app/src/pages/Document.tsx`

**Interfaces:**
- Produces: `export const FIELD_KEYS: Record<DocType, string[]>` (spec 4.4); `export const FIELD_PROMPT` in `prompts.ts` (spec 4.4 text, `{keys}` filled with `fill`); `fileDoc(lines: Line[], type: DocType = 'other')` returns the existing result plus `fields: Record<string, string>`; `export function cleanFields(type: DocType, raw: Record<string, string>): Record<string, string>` (drops `unknown` and empty values, trims to 120 characters, at most 8 keys, and for `gift_card` drops values with an 8+ digit run); `export function questionsAnswered(pages: Page[]): { answered: number; total: number }`; `export function receiptItemCount(lines: Line[]): number`; `TitleNext` gains `fields?`; `titlePatch` omits `fields` when `current.fieldsUserSet`; `fileIfReady` passes `effectiveType(doc, pages)`; `docs.ts`: `export async function setFields(uid: string, docId: string, fields: Record<string, string>): Promise<void>` (writes `fields` (cleaned) and `fieldsUserSet: true`).

- [ ] **Step 1: Failing tests:**
  - `fileDoc` with a fake reply `Title: X\nType: Receipt\nTags: a\nStore: Greenway\nDate: Nov 22\nTotal: 36.01` and type `'receipt'` → `fields` `{ Store: 'Greenway', Date: 'Nov 22', Total: '36.01' }`; the prompt sent ends with the filled `FIELD_PROMPT`; type `'other'` sends the prompt unchanged from today.
  - `cleanFields('gift_card', { Store: 'Target', Balance: 'unknown', Number: '6006 4912 3456 7890' })` → `{ Store: 'Target' }`; a 200-character value → 120; 12 keys → 8.
  - `questionsAnswered`: labels `1` (printed + handwritten), `2` (printed only), `''` (handwritten) → `{ answered: 1, total: 2 }`.
  - `receiptItemCount`: `'Milk | 2 | 3.49'`, `'Bread | $2.99'`, `'Item | Qty | Price'`, `'Total 36.01'` → `2`.
  - `titlePatch` with `fieldsUserSet: true` and an automatic source → patch without `fields`.
  - `TypeView` homework: shows Subject and Assignment inputs and `6 of 8` in a `font-mono` element; blurring an edited input calls `onFields` with the new map.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement.** Homework strip per spec 4.5 (`border-y border-border py-3`, a grid of label over value, no fill). The field editor is a small `FieldList` inside `TypeView.tsx` (shadcn `Input`, transparent until hover like the title input, saves on blur or Enter). `Document.tsx` wires `onFields` → `setFields`. PrintView for homework adds the strip values under the title line.
- [ ] **Step 4: Visual check** at the four widths and print preview; dial check; apple-design checklist; `no-ai-slop` on labels.
- [ ] **Step 5:** Global gate → exit 0. Commit `feat: per-type fields and homework header`.

### Task 5: scanned frame for gift card and pass (about 1 h; pass is the second cut)

**Files:**
- Create: `app/src/lib/crop.ts`, `app/src/lib/crop.test.ts`
- Modify: `app/src/components/TypeView.tsx` (+ test), `app/src/components/PrintView.tsx`, `app/src/wireframes/WireframeDocument.tsx`, `app/src/fixtures.ts`

**Interfaces:**
- Produces: `export type Rect = { x: number; y: number; w: number; h: number }`; `export function cropRect(box: Box | null | undefined, imgW: number, imgH: number): Rect | null`; `export function frameAspect(type: DocType, rect: Rect): number`; `export function cropToDataUrl(src: string, rect: Rect, aspect: number, maxW?: number): Promise<string>` (loads an `Image`, draws `drawImage(img, x, y, w, h, 0, 0, outW, outH)` to a canvas, `outW = min(rect.w, maxW ?? 1000)`, `outH = round(outW / aspect)`, returns a JPEG data URL; untested in jsdom); `export function ScanCard(p: { type: DocType; photo?: string; box?: Box | null; fields: Record<string, string>; computed?: Record<string, string>; onFields?: ...; blurred?: boolean })` in `TypeView.tsx`.

- [ ] **Step 1: Failing tests** (`crop.test.ts`, image 1000x800):
  - `cropRect([100, 200, 600, 700], 1000, 800)` → padded 1.5% per side and clamped: `{ x: 185, y: 68, w: 530, h: 424 }` (x = (200-15)/1000·1000, y = (100-15)/1000·800, w = (700+15-185), h = ((600+15)/1000·800 - 68), rounded).
  - `[0, 0, 1000, 1000]` → `{ x: 0, y: 0, w: 1000, h: 800 }`; `[-50, -50, 1200, 1200]` clamps to the same; `[600, 200, 100, 700]` (inverted) → `null`; `[100, 100, 150, 150]` (under 4% area) → `null`; `null`, `undefined`, `[1, 2, NaN, 4]` → `null`.
  - `frameAspect('gift_card', landscape)` → `1.586`; portrait → `1/1.586`; `'ticket_or_pass'` with crop aspect 1.2 → `2`, 5 → `3.2`, 0.8 → `0.5`; `'receipt'` with 0.1 → `0.2`, 0.9 → `0.6`, 0.4 → `0.4`.
  - `TypeView` with `gift_card` and no box renders the full photo (fallback) with fields Store, Balance and Expiry.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement** per spec 4.5 scanned shape. `ScanCard` reads the image's natural size on load and computes `cropRect` and `frameAspect`. It renders the `cropToDataUrl` result in a `figure` with `style={{ aspectRatio }}`, `rounded-[6px] border border-border`, and `alt` "Photo of the gift card" / "the pass or ticket" / "the receipt". It falls back to `Photo` when the rect is null or loading fails. Laptop grid `md:grid-cols-12` with the image in `md:col-span-7` and fields in `md:col-span-5`. Money, date, time and seat values in `font-mono tabular-nums`. Print: image, then fields as a two-column list, then the grouped lines. Wire `ticket_or_pass` last, so it can be cut by removing its `case`.
- [ ] **Step 4: Visual check** with one real gift card or ticket photo if available (else fixtures) at the four widths and print preview; dial check; apple-design checklist.
- [ ] **Step 5:** Global gate → exit 0. Commit `feat: scanned frame for gift cards and passes`.

### Task 6: gift card privacy (about 0.75 h; never cut while Task 5 ships gift cards)

**Files:**
- Modify: `app/src/lib/doctype.ts` (+ test), `app/src/components/TypeView.tsx` (+ test), `app/src/components/PageBlock.tsx` (+ `PageBlock.test.tsx`), `app/src/screens/DocumentScreen.tsx`, `app/src/components/PrintView.tsx`, `app/src/pages/Document.print.test.tsx`

**Interfaces:**
- Produces: `export function maskDigits(text: string): string`; `PageBlock` gains `masked?: boolean` (blurs `Photo` with `blur-md`, renders each line as `maskDigits(line.text)` read-only through `LineBody`, no edit control); `DocumentScreen` holds `const [revealed, setRevealed] = useState(false)` and passes `masked={type === 'gift_card' && !revealed}`. `ScanCard` shows a `Show` / `Hide` button (Phosphor `EyeIcon` / `EyeSlashIcon`) for gift cards.

- [ ] **Step 1: Failing tests:**
  - `maskDigits('6006491234567890')` → `'••••••••••••7890'`; `'6006 4912 3456 7890'` → `'•••• •••• •••• 7890'`; `'6006-4912-3456-7890'` → `'••••-••••-••••-7890'`; `'PIN: 4821'` → `'PIN: ••••'`; `'pin 48213'` → `'pin •••••'`; `'Balance $25.00'` and `'1234567'` (7 digits) unchanged.
  - `PageBlock masked` renders `•••• •••• •••• 7890` and no Edit button; the photo has the `blur-md` class.
  - `TypeView` gift card: the image has `blur-md` before Show; after clicking "Show" it does not; clicking "Hide" puts it back.
  - Print test: `PrintView` with `type: 'gift_card'` renders masked lines and the blurred image, even after Show was clicked on screen.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement.** One regex pass for 8+ digit runs (digits with optional single spaces or dashes between them; keep separators; replace all digits but the last 4). A second pass replaces the digits after `/\bpin\b:?\s*/i`. Print always uses the masked text and the blurred image (`print:blur-md`).
- [ ] **Step 4:** `grep -rn "console\." app/src --include=*.ts --include=*.tsx | grep -v test` shows no line or field values. Visual check at the four widths and print preview; apple-design checklist (Show button 44x44 on touch, visible label).
- [ ] **Step 5:** Global gate → exit 0. Commit `feat: blur and mask gift card numbers until shown`.

### Task 7: receipt image beside its fields (about 0.5 h; first cut)

**Files:**
- Modify: `app/src/components/TypeView.tsx` (+ test), `app/src/components/PrintView.tsx`

**Interfaces:**
- Consumes: `ScanCard`, `frameAspect('receipt', ...)`, `receiptItemCount`.

- [ ] **Step 1: Failing test:** `TypeView` with `type: 'receipt'` renders `ScanCard` with Store, Date, Total and a read-only Items value equal to `receiptItemCount` of all lines; the page lines (the itemized table) still render below in `DocumentScreen`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement** the `receipt` case (tall narrow frame, the image column narrower on laptop: `md:col-span-4` image, `md:col-span-8` fields, because the frame is tall).
- [ ] **Step 4: Visual check** at the four widths and print preview; the receipt table still prints as aligned columns.
- [ ] **Step 5:** Global gate → exit 0. Commit `feat: receipt image beside its fields`.

## After the last task

The orchestrator runs `superpowers:requesting-code-review` and `ponytail-review` on the branch diff (including the dial check), then `graphify update .`, then `superpowers:verification-before-completion`. It tells the user about the Remote Config check (spec 4.2) and that the rules deploy waits for their request.
