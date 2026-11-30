# Document declutter, hidden labels, fields, categorization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The cloud read fills type fields and many hidden labels, one recompute keeps doc type/fields/labels current after every change, search uses the labels, Details shows labels on request without the on-device box once it is on, and every derived image shows only the paper on white.

**Architecture:** Cloud read schema grows `labels` and `fields`; a pure `derivedMeta(doc, pages)` plus a transactional `refreshDoc` is the single place doc-level `docType`, `labels` and `fields` are computed; a one-time `backfillMeta` re-reads page 1 metadata for old documents when opened.

**Tech Stack:** React 19, TypeScript, Tailwind, shadcn (base-ui), Firebase AI Logic (`firebase/ai`), Firestore, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-29-document-declutter-labels-fields.md`

## Global Constraints

- Never touch `app/src/components/ui/tear-ticket.tsx` or `app/src/lib/useProximityTilt.ts` (another implementer owns them).
- Never stash, reset, switch branches or commit; the tree is intentionally dirty. Commits only if the orchestrator's brief says so, with no AI attribution (AGENTS.md point 11).
- No new dependency. No new CSS file. UI follows `DESIGN.md`; UI tasks name `frontend-design:frontend-design` and `apple-design`; user-facing copy gets `no-ai-slop`.
- Labels: lowercase, 1 to 40 chars, masked with `maskDigits`, never containing `•`, de-duplicated; page max 30 (rules 40), doc max 60.
- A card number or PIN never lands in labels or fields. `fieldsUserSet` and `docTypeUser` are never overwritten.
- graphify-first reading (AGENTS.md point 8); `graphify update .` at the end of the last task.
- Test command: `cd app && npx vitest run <files>`; full gate: `cd app && npx vitest run && npx tsc -b && npm run lint && npm run build`.

## Review Focus

- A gift card's cloud read returns a 16-digit number as a label or a Balance with a PIN: dropped (Task 1 test `cleanLabels drops masked numbers`, `parseReadMeta gift card`).
- A user who typed fields, then the type changes: fields untouched (Task 2 test `derivedMeta keeps user fields`).
- A user's Show as choice, then a re-read says another type: `docTypeUser` wins on screen, `doc.docType` follows the read (Task 2 test `derivedMeta ignores docTypeUser for docType`).
- Old document opened offline or the re-read fails: nothing written, retried next visit; a read with no labels writes `labels: []` so it is not re-read forever (Task 3 tests).
- A cloud reply with `labels` not an array or `fields` not an object: parse returns `[]` / `{}`, never throws (Task 1 test `parseReadMeta bad shapes`).

---

### Task 0: DESIGN.md text (orchestrator, inline)

- [ ] Apply the four DESIGN.md changes listed at the end of the spec verbatim.

### Task 1: Cloud read returns labels and fields (TDD)

**Files:**
- Modify: `app/src/ai/prompts.ts` (`READ_PROMPT`, `READ_SCHEMA`)
- Modify: `app/src/lib/doctype.ts` (`parseReadMeta`, new `cleanLabels`, `ALL_FIELD_KEYS`)
- Modify: `app/src/lib/types.ts` (`Page.labels?: string[]`, `Page.fields?: Record<string, string>`, `Doc.labels?: string[]`)
- Modify: `app/src/ai/read.ts` (return type gains `labels`, `fields`)
- Modify: `app/src/data/process.ts` (`processPage` saves them)
- Modify: `firestore.rules` (page `labels` list `<= 40`, page `fields` map `<= 12`; doc `labels` list `<= 60` in `validDoc`)
- Test: `app/src/lib/doctype.test.ts`, `app/src/ai/prompts.test.ts`, `app/src/data/process.test.ts`

**Interfaces:**
- Produces: `cleanLabels(raw: unknown, max: number): string[]`; `ALL_FIELD_KEYS: string[]` (distinct union of `FIELD_KEYS` values); `parseReadMeta(json)` additionally returns `labels: string[]` and `fields: Record<string, string>`; `readPage` returns the same two keys; pages may carry `labels` and `fields`.

- [ ] **Step 1: Failing tests** in `doctype.test.ts`:
  - `cleanLabels(['Magical Forest', 'magical forest', '  Event ', 42, '', 'x'.repeat(41)], 30)` → `['magical forest', 'event']`.
  - `cleanLabels drops masked numbers`: `cleanLabels(['card 4111 1111 1111 1111', 'pin 4821', 'admission'], 30)` → `['admission']`.
  - `cleanLabels(Array.from({ length: 50 }, (_, i) => 'l' + i), 30)` has length 30.
  - `parseReadMeta(JSON.stringify({ docType: 'ticket_or_pass', labels: ['Ticket', 'Volunteer'], fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29', Bogus: 'x' } }))` → `labels: ['ticket','volunteer']`, `fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29' }`.
  - `parseReadMeta gift card`: `{ docType: 'gift_card', fields: { Balance: '$25.00', Store: '4111111111111111' } }` → `fields: { Balance: '$25.00' }`.
  - `parseReadMeta bad shapes`: `{ labels: 'a,b', fields: ['x'] }` → `labels: []`, `fields: {}`; invalid JSON → both empty.
  - In `prompts.test.ts`: `READ_PROMPT` contains `'Also give labels'` and `'Also give fields'`; `READ_SCHEMA` lists `labels` and `fields` as optional properties.
  - In `process.test.ts`: `processPage` with a read returning `labels: ['ticket']`, `fields: { Event: 'Forest' }` saves both on the page; with empty `labels`/`fields` saves neither key.
- [ ] **Step 2:** `cd app && npx vitest run src/lib/doctype.test.ts src/ai/prompts.test.ts src/data/process.test.ts` → the new tests FAIL.
- [ ] **Step 3:** Implement. Prompt text is the spec's verbatim. `fields` schema: `Schema.object({ properties: Object.fromEntries(ALL_FIELD_KEYS.map((k) => [k, Schema.string()])), optionalProperties: ALL_FIELD_KEYS })`. `parseReadMeta` fields: pick `ALL_FIELD_KEYS` from an object value, then `cleanFields(docType ?? 'other', …)`. `cleanLabels`: masks first, drops any label containing `•`.
- [ ] **Step 4:** Same command → PASS; `cd app && npx tsc -b` clean.
- [ ] **Step 5:** Append the `PROGRESS.md` entry the brief asks for.

### Task 2: One derived doc metadata, Nano stops asking for fields (TDD)

**Files:**
- Modify: `app/src/lib/doctype.ts` (`TYPE_WORDS`, `detectedType` label fallback)
- Modify: `app/src/data/process.ts` (`derivedMeta`, `fileIfReady` writes it)
- Modify: `app/src/data/docs.ts` (`refreshDoc`; call it after a successful read in `process()`, in `setDocType` after the update, in `acceptGroup` callers for the target; `setTitle` extra accepts `labels`)
- Modify: `app/src/ai/library.ts` (`fileDoc(lines)` drops the `docType` parameter and field request; returns `{ title, subject, tags, source }`)
- Modify: `app/src/ai/prompts.ts` (delete `FIELD_PROMPT`)
- Test: `app/src/lib/doctype.test.ts`, `app/src/data/process.test.ts`, `app/src/ai/library.test.ts`, `app/src/data/docs.test.ts`

**Interfaces:**
- Consumes: Task 1 `cleanLabels`, `Page.labels`, `Page.fields`, `Doc.labels`.
- Produces: `TYPE_WORDS: Record<DocType, string[]>` (values in the spec); `derivedMeta(doc: Doc, pages: Page[]): { docType: DocType; labels: string[]; fields?: Record<string, string> }`; `refreshDoc(uid: string, docId: string): Promise<void>`.

- [ ] **Step 1: Failing tests:**
  - `detectedType` with page 1 done, no `docType`, `labels: ['admission ticket']`, subject `''` → `'ticket_or_pass'`; subject keyword still wins over labels.
  - `derivedMeta` for a doc with `tags: ['volunteer']`, `fields: { Subject: 'Math' }`, page 1 `{ docType: 'ticket_or_pass', labels: ['magical forest'], fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29' } }` → `{ docType: 'ticket_or_pass', labels: ['volunteer','magical forest','ticket','pass','admission','entry','event'], fields: { Event: '2026 Magical Forest', Date: 'Nov 27 - 29' } }`.
  - `derivedMeta keeps user fields`: `fieldsUserSet: true` → result has no `fields` key.
  - `derivedMeta ignores docTypeUser for docType`: `docTypeUser: 'homework'`, page 1 `docType: 'receipt'` → `docType: 'receipt'`, fields keyed by `FIELD_KEYS.homework`, `TYPE_WORDS.homework` in labels.
  - labels capped at 60.
  - `fileIfReady` saves `docType`, `labels`, `fields` equal to `derivedMeta` of the doc with the new tags.
  - `library.test.ts`: the prompt sent by `fileDoc` contains no `"unknown"` field request; drop the old `fileDoc fields` describe block; result has no `fields`.
  - `docs.test.ts` (existing Firestore mock style): `refreshDoc` writes only changed keys and nothing when equal; never writes `updatedAt`.
- [ ] **Step 2:** `cd app && npx vitest run src/lib/doctype.test.ts src/data/process.test.ts src/ai/library.test.ts src/data/docs.test.ts` → new tests FAIL.
- [ ] **Step 3:** Implement. `refreshDoc` reads pages with `getDocs` ordered by index, then `runTransaction` reading the doc, compares with `JSON.stringify` per key, `tx.update` with the changed keys only. `process()` calls `refreshDoc` after `processPage` resolves with a done page (errors caught and logged like the existing best-effort calls).
- [ ] **Step 4:** Same command → PASS; `npx tsc -b` clean (fix every `fileDoc` caller).
- [ ] **Step 5:** `PROGRESS.md` entry.

### Task 3: Backfill labels and fields for old documents (TDD)

**Files:**
- Modify: `app/src/data/docs.ts` (`backfillMeta`)
- Modify: `app/src/pages/Document.tsx` (one call per document per session)
- Test: `app/src/data/docs.test.ts`, `app/src/pages/Document.test.tsx`

**Interfaces:**
- Consumes: Task 1 `readPage` (`labels`, `fields`, `docType`), Task 2 `refreshDoc`.
- Produces: `backfillMeta(uid: string, docId: string): Promise<void>`; `needsMeta(pages: Page[]): boolean` in `app/src/data/process.ts` (page with lowest index is `done` and `labels === undefined`).

- [ ] **Step 1: Failing tests:**
  - `needsMeta`: true for done page 1 without `labels`; false with `labels: []`; false while reading.
  - `backfillMeta` writes `{ labels, fields }` and `docType` only when the page had none, then calls `refreshDoc`; a read returning no labels writes `labels: []`; a read that rejects writes nothing; no image → writes nothing.
  - `Document.test.tsx`: with a snapshot where `needsMeta` is true, `backfillMeta` is called once even after a second snapshot.
- [ ] **Step 2:** `cd app && npx vitest run src/data/docs.test.ts src/data/process.test.ts src/pages/Document.test.tsx` → FAIL.
- [ ] **Step 3:** Implement; `Document.tsx` keeps a `useRef(new Set<string>())` of doc ids already tried, independent of Nano state.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** `PROGRESS.md` entry.

### Task 4: Search uses labels; rows use the one type (TDD)

**Files:**
- Modify: `app/src/ai/library.ts` (`keywordCandidates` hay adds `d.labels`)
- Modify: `app/src/pages/Library.tsx:19` (summary adds `(d.labels ?? []).slice(0, 20).join(', ')` after the tags)
- Modify: `app/src/components/DocRow.tsx:22` (gift-card check `cardShape(doc) === 'gift_card'`)
- Test: `app/src/ai/library.test.ts`, `app/src/screens/LibraryScreen.test.tsx` or the existing Library summary test

**Interfaces:**
- Consumes: `Doc.labels` (Task 1), `cardShape` from `app/src/components/DocCard.tsx`.

- [ ] **Step 1: Failing tests:** `keywordCandidates` ranks a doc whose only match is `labels: ['admission']` first for query `admission`; the search summary contains a label; a row whose `doc.docType` is `'gift_card'` with a neutral subject renders no photo.
- [ ] **Step 2:** Run those files → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** `PROGRESS.md` entry.

### Task 5: Details labels toggle, no on-device box once on, one-photo tests (UI)

Skills: `frontend-design:frontend-design`, `apple-design`, `no-ai-slop` on the new copy; read `DESIGN.md` (after Task 0). TDD for the toggle behaviour.

**Files:**
- Modify: `app/src/components/TagList.tsx` (`max?: number`, default 5)
- Modify: `app/src/screens/DocumentScreen.tsx:155-161`
- Test: `app/src/components/TypeView.test.tsx` (it imports `DocumentScreen`), `app/src/components/PageBlock.test.tsx`

**Interfaces:**
- Consumes: `Doc.labels`.

- [ ] **Step 1: Failing tests:**
  - With `doc.tags: ['volunteer']`, `doc.labels: ['volunteer','magical forest','admission']`, Details open: a button named `Show all labels (2)` with `aria-expanded="false"`; clicking shows `magical forest` and `admission` and the button reads `Hide labels`. No button when labels add nothing beyond tags.
  - `device: 'on'` → no "On-device AI is on" text in Details; `device: 'ready'` → the turn-on control is present.
  - Overview tab of a done ticket with a photo renders no `img`.
  - `PageBlock` with scan open and a straightened image renders exactly one `img`, in both Straightened and Original.
- [ ] **Step 2:** `cd app && npx vitest run src/components/TypeView.test.tsx src/components/PageBlock.test.tsx` → FAIL.
- [ ] **Step 3:** Implement: the button is `variant="ghost" size="sm"` with `min-h-11 text-muted-foreground`, placed right after the tags; hidden labels use `TagList max={60}` with `aria-label="All labels"`; labels go through `display` for gift-card masking. `{p.device !== 'on' && <DeviceControl … />}`. Dial check against DESIGN.md (variance, motion 4: no animation added, density).
- [ ] **Step 4:** Same command → PASS. Then the full gate: `cd app && npx vitest run && npx tsc -b && npm run lint && npm run build`, all exit 0.
- [ ] **Step 5:** Check in Chrome (local dev, desktop and 375px): Details closed by default; toggle works; one photo at a time in Pages. `PROGRESS.md` entry.

### Task 6: Only the paper, on white, in every derived image (TDD for the pure parts)

Runs after Task 3 (shares `app/src/data/docs.ts` and calls `refreshDoc`). The warp needs a real canvas; jsdom covers the pure functions and the call decisions, Chrome covers the pixels.

**Files:**
- Modify: `app/src/lib/quad.ts` (`insetQuad`; `straightenToDataUrl` warps the inset quad, white outside the photo)
- Modify: `app/src/lib/thumb.ts` (`THUMB_V = 3`; `makeThumb` drops the `coversPage` gate)
- Modify: `app/src/lib/useThumb.ts:60` (stale when `(doc.thumbV ?? 0) < THUMB_V`)
- Modify: `app/src/data/thumb.ts` (re-read when `!quad`; patch missing `labels`/`fields` too; write `THUMB_V`; then `refreshDoc`)
- Modify: `app/src/data/docs.ts:68` (write `THUMB_V`)
- Modify: `app/src/components/PageBlock.tsx:50` (straighten whenever `parseQuad(page.quad)` is non-null)
- Test: `app/src/lib/quad.test.ts`, `app/src/lib/thumb.test.ts`, `app/src/lib/useThumb.test.ts`, `app/src/data/thumb.test.ts`, `app/src/components/PageBlock.test.tsx`

**Interfaces:**
- Consumes: Task 1 `readPage` (`labels`, `fields`), Task 2 `refreshDoc`.
- Produces: `insetQuad(q: Quad, f?: number): Quad` (default `0.015`); `THUMB_V: number` (= 3).

- [ ] **Step 1: Failing tests:**
  - `insetQuad([100,100, 900,100, 900,900, 100,900])` → `[106,106, 894,106, 894,894, 106,894]`; output always passes `parseQuad`; `f = 0` returns the same quad.
  - `makeThumb` with a quad of area under 25% (e.g. `[400,400, 600,400, 600,500, 400,500]`) calls `straightenToDataUrl` (mock it) instead of cropping the box.
  - `useThumb`: a doc with `thumb` and `thumbV: 2` is treated as stale; `thumbV: 3` is not.
  - `backfillThumb`: a page with `box` but no `quad` triggers `readPage`; the patch adds `labels`/`fields` only when the page lacks them; `thumbV: 3` written on success; nothing written when the read fails.
  - `PageBlock`: a page whose quad is under 25% of the photo shows the Straightened / Original controls once the warp resolves (mock `useStraightened` or `straightenToDataUrl` as the existing tests do).
- [ ] **Step 2:** `cd app && npx vitest run src/lib/quad.test.ts src/lib/thumb.test.ts src/lib/useThumb.test.ts src/data/thumb.test.ts src/components/PageBlock.test.tsx` → FAIL.
- [ ] **Step 3:** Implement. In `straightenToDataUrl`, compute `H` and `warpSize` from `insetQuad(q)`; for an outside sample set `out.data[o] = out.data[o+1] = out.data[o+2] = 255` before `continue`. Add `// ponytail: geometric inset, rounded or torn corners can keep a speck of surface; a cloud segmentation mask is the upgrade` above `insetQuad`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Full gate: `cd app && npx vitest run && npx tsc -b && npm run lint && npm run build`, all exit 0. Chrome check on the local dev server with the real Volunteer Ticket (or a fixture photo of a small item on a textured surface): Library card, Overview scan frame, Pages Straightened and print preview show no surface at the edges; Pages Original still shows the untouched photo. Report each finding in one line. `graphify update .` from the repo root. `PROGRESS.md` entry.

## After the tasks (orchestrator)

`superpowers:requesting-code-review` + `ponytail-review` on the diff, deploy `firestore.rules` before or with Hosting (the new keys need the rule limits live), open Volunteer Ticket on the deployed site to confirm Event/Date/Time fill after the backfill and that the Library card says Pass or ticket. The flagged dead code (`TypeView` default export, `ScanCard`, `HomeworkStrip`) stays and is reported.
