# kSnap Library Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A cleaner Library centred on the prompt bar, with an uneven grid of large document cards (3D ticket, paper-coloured sticky notes) as the default view and the row list behind an exclusive toggle; every row and card shows a corrected first-page thumbnail instead of tag labels; paper colour and ruling come from the cloud read; a quiet black line background.

**Architecture:** Paper traits ride the existing cloud read (`READ_SCHEMA` → `parseReadMeta` → `processPage`) and are copied to the doc at filing. A small corrected thumbnail is made right after page 1's read and stored as `doc.thumb`; older docs get one through a visible-only, capped, cached backfill. The Library splits into `DocList` (rows) and `DocGrid` / `DocCard` (cards), chosen by a per-device view hook. The 3D ticket wraps the parked `TearTicket` behind a spike gate.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, shadcn base-nova, Motion `motion/react`, Firebase AI Logic + Firestore, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-ksnap-library-cards.md` (visual authority: `DESIGN.md`)

## Global Constraints

- Deadline Nov 30 2026 2:00 PM PT. The app must be releasable after every task. MUST: Tasks 0 to 9. SHOULD: Tasks 10 and 11. STRETCH: Task 12.
- Colours: `DESIGN.md` tokens plus the spec's paper-tint table (cards only) and the ticket shadow/sheen exception (ticket only, tilting only). No other gradients, shadows or glow.
- Motion only (`motion/react`); Tailwind transitions for hover lift. Reduced motion and coarse pointer: no tilt, no shadow, no sheen.
- No new dependencies except the possible FloatingLines renderer (spec Open question 1). No new CSS files. 6px radius (bar 16px unchanged).
- Must keep working: walkthrough and its `data-walk` targets (`add`, `status`, `bar`, `sample`), typing placeholder, status line, search results rows with why-it-matched, grouping suggestions, `/docs?tour=1`.
- Gift cards: no thumbnail is generated, backfilled or shown, ever; no digits beyond `maskDigits`.
- Thumbnails: 320px long side, JPEG 0.7, under 38000 characters (fallbacks per spec 6a); backfill at most 2 at once, once per doc per session, visible docs only.
- Each task: one to four source files (tests extra). graphify before reading non-exempt files (AGENTS.md point 8); PROGRESS.md entry per task (point 7); commits without AI attribution (point 11); `no-ai-slop` on new UI strings.
- Verify every task: `cd app && npm test && npm run build && npm run lint`.

## Review Focus

1. A page with neither `quad` nor `box`, or a photo that fails to decode: thumbnail falls back to the whole photo or to none; the read itself still saves as done. Test in Task 3.
2. Gift cards (read `docType`, `docTypeUser`, or subject keyword): no thumbnail made, no backfill load, placeholder shown even if an old `thumb` exists. Tests in Tasks 3, 5 and 6.
3. Backfill write rejected (rules, App Check, offline): thumbnail still shows this session, no retry loop, no toast. Test in Task 6.
4. Model returns `paperColor: "Yellow"` or `ruling: "ruled"`: parsed as null, page saves normally. Test in Task 1.
5. Walkthrough over the Cards view at phone width and with localStorage throwing: lifted targets above the overlay, grid inert, Cards default. Tests in Tasks 4 and 8, plus the orchestrator's 375px check.

## Order and risk

| # | Task | Files | Risk | Level |
|---|---|---|---|---|
| 0 | DESIGN.md edits 1 to 12 | DESIGN.md | low | MUST |
| 0b | Black FloatingLines background | `ui/floating-lines.tsx`, `LibraryBackground.tsx`, `LibraryScreen.tsx` | low (possible renderer package) | MUST |
| 1 | Paper traits, read side (+ `Doc.thumb` type) | `lib/paper.ts`, `ai/prompts.ts`, `lib/doctype.ts`, `lib/types.ts` | medium (prompt change) | MUST |
| 2 | Paper traits save + rules (traits, thumb) | `data/process.ts`, `firestore.rules` | medium | MUST |
| 3 | Thumbnail generation on read | `lib/thumb.ts`, `data/process.ts`, `data/docs.ts` | high (canvas, read path) | MUST |
| 4 | View hook + DocList extraction | `lib/libraryView.ts`, `components/DocList.tsx`, `screens/LibraryScreen.tsx` | low | MUST |
| 5 | Rows: thumbnail instead of tags | `components/DocRow.tsx` | low | MUST |
| 6 | Thumbnail backfill loader | `lib/useThumb.ts`, `data/thumb.ts` | high (reads, observer, writes) | MUST |
| 7 | Backfill wiring into rows | `pages/Library.tsx`, `screens/LibraryScreen.tsx`, `components/DocList.tsx`, `components/DocRow.tsx` | medium | MUST |
| 8 | Flat card grid, Cards default | `components/DocCard.tsx`, `components/DocGrid.tsx`, `screens/LibraryScreen.tsx` | medium (layout, walkthrough) | MUST |
| 9 | Focused layout, header link, debug line, no chips, no paper objects | `screens/LibraryScreen.tsx`, `components/DebugStrip.tsx`, `components/AccountMenu.tsx`, delete `components/PaperObjects.tsx` | medium | MUST |
| 10 | 3D ticket (spike first) | `components/TicketCard.tsx`, `components/ui/tear-ticket.tsx`, `components/DocGrid.tsx` | highest | SHOULD; fallback flat ticket |
| 11 | Paper tint and ruling on cards | `components/DocCard.tsx`, `lib/paper.ts` | low | SHOULD |
| 12 | Polish | per item | low | STRETCH |

Parallel-safe: 0b, 1 and 4 share no files. 2 after 1; 3 after 2 (both edit `process.ts`); 5 after 4; 6 after 3 (reuses `makeThumb`); 7 after 5 and 6; 8 after 7; 9 after 8; 10 and 11 after 8.

---

## Task 0: DESIGN.md (orchestrator, inline, MUST)

Apply spec section 7 edits 1 to 12 exactly. PROGRESS.md line.

## Task 0b: Library background, black FloatingLines (MUST)

**Files:** create `app/src/components/ui/floating-lines.tsx`, `app/src/components/LibraryBackground.tsx`; modify `app/src/screens/LibraryScreen.tsx` (render `<LibraryBackground />` first inside the root). Test: `app/src/components/LibraryBackground.test.tsx`.

**Interfaces:**
- `floating-lines.tsx`: React Bits TS + Tailwind code from `npx shadcn@latest view @react-bits/FloatingLines-TS-TW` (or the shadcn MCP), copied by hand. Never `shadcn add`; revert any `package.json`/lockfile change except an agreed renderer (spec Open question 1; exact version; then lazy-load `LibraryBackground` with `React.lazy`). No CSS file.
- `LibraryBackground()`: `<div aria-hidden className="pointer-events-none fixed inset-0 -z-10 print:hidden">` wrapping `FloatingLines` with spec 3a settings, `dpr={Math.min(window.devicePixelRatio || 1, 1.5)}`.

- [ ] **Step 1: Failing tests:** `aria-hidden` container with the fixed classes; with `getContext` returning null (jsdom), render and unmount throw nothing; LibraryScreen suite still passes.
- [ ] **Step 2–4:** `npx vitest run src/components/LibraryBackground.test.tsx src/screens/LibraryScreen.test.tsx` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: quiet black line background on the library`.

**Orchestrator verifies:** `/wireframes/library` 1280px and 375px: strands faint and slow, centre text crisp, still under reduced motion; Home keeps MicroSlats; document page has no background; bundle change noted in PROGRESS.md.

## Task 1: Paper traits, read side (MUST)

**Files:** create `app/src/lib/paper.ts`; modify `app/src/ai/prompts.ts`, `app/src/lib/doctype.ts`, `app/src/lib/types.ts`. Tests: `app/src/lib/paper.test.ts`; extend `app/src/lib/doctype.test.ts` beside the quad cases.

**Interfaces:**
- `lib/paper.ts`: `PAPER_COLORS` / `PaperColor`, `RULINGS` / `Ruling` (`as const` arrays per spec 6), `PAPER_TINT: Partial<Record<PaperColor, string>>` (spec 6 table; no white/other), `contrast(a: string, b: string): number` (WCAG 2 ratio of two `#rrggbb`).
- `types.ts`: `Page` gains `paperColor?: PaperColor | null; ruling?: Ruling | null`; `Doc` gains `paper?: { color?: PaperColor; ruling?: Ruling }` and `thumb?: string`.
- `parseReadMeta` return gains `paperColor`, `ruling` (exact enum match else null).
- `READ_PROMPT` appends the spec 6 sentence; `READ_SCHEMA` adds both enums to `properties` and `optionalProperties`.

- [ ] **Step 1: Failing tests:** every `PAPER_TINT` value has `contrast` ≥ 4.5 against `#1b2117` and `#565d4b`; `contrast('#000000','#ffffff')` ≈ 21; `parseReadMeta('{"paperColor":"kraft","ruling":"dotted"}')` → `kraft`/`dotted`; `"Yellow"`, `"ruled"`, missing, bad JSON → null; existing quad/box/docType cases unchanged; `READ_PROMPT` contains `paperColor:` and `ruling:`.
- [ ] **Step 2–4:** `npx vitest run src/lib/paper.test.ts src/lib/doctype.test.ts` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: read paper colour and ruling in the cloud read`. PROGRESS.md notes: Remote Config `read_prompt` is empty, so the built-in prompt applies.

**Orchestrator verifies:** suite green; nothing visible changes.

## Task 2: Paper traits save side and rules (MUST)

**Files:** modify `app/src/data/process.ts`, `firestore.rules`. Test: `app/src/data/process.test.ts`.

**Interfaces:**
- `processPage` saves `paperColor` / `ruling` only when non-null (same pattern as `box` / `quad`).
- `export function paperOf(pages: Page[]): Doc['paper'] | undefined`: lowest-`index` page with `status === 'done'`, null fields dropped, `undefined` when both absent. The filing save (`process.ts` ~line 66) adds `...(paper ? { paper } : {})`.
- Rules: page `paperColor` / `ruling` enum when present; `validDoc` adds the `paper` map check (`keys().hasOnly(['color','ruling'])`, enum values) and the `thumb` check from spec 6a.

- [ ] **Step 1: Failing tests:** read with `paperColor: 'yellow', ruling: null` saves `paperColor` and no `ruling` key; `paperOf` picks index 0 over index 1 in any array order, skips `reading`, returns `undefined` without traits; filing save includes `paper` only when present.
- [ ] **Step 2–4:** `npx vitest run src/data/process.test.ts` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: store paper traits; allow paper and thumb in rules`.

**Orchestrator verifies:** rules diff against spec 6 and 6a (no emulator); deployed rules already accept these fields (no `hasOnly` today), so code can ship before the rules deploy; deploy only when the user asks.

## Task 3: Thumbnail generation on read (MUST, riskiest data task)

**Files:** create `app/src/lib/thumb.ts`; modify `app/src/data/process.ts`, `app/src/data/docs.ts`. Tests: `app/src/lib/thumb.test.ts`, `app/src/data/process.test.ts`.

**Interfaces:**
- `lib/thumb.ts`: `export async function makeThumb(photo: string, box: Box | null | undefined, quad: Quad | null | undefined): Promise<string | null>`: source = `straightenToDataUrl` result when `coversPage(parseQuad(quad))`, else a canvas crop to `box` (0 to 1000 scale), else the photo; draw at 320px long side; `toDataURL('image/jpeg', 0.7)`; if `length >= 38000` retry 0.5, then 240px at 0.5; still too big or any error → `null`. Export `MAX_THUMB = 38000`.
- `processPage` deps gain optional `saveThumb?: (photoBase64: string, meta: { docType: DocType | null; box: Box | null; quad: Quad | null }) => Promise<void>`, called after the successful `savePage`, never awaited into the error path (its rejection is caught and ignored).
- `data/docs.ts` (the `processPage` call near line 63): passes `saveThumb` only when the page's `index === 0`; it skips when `meta.docType === 'gift_card'`, else `makeThumb('data:image/jpeg;base64,' + b64, box, quad)` and, when non-null, `updateDoc(docRef, { thumb })` without touching `updatedAt`.

- [ ] **Step 1: Failing tests:** (mock canvas: `getContext` returning a stub with `drawImage`, `toDataURL` returning controlled strings; mock `straightenToDataUrl`) `makeThumb` uses the straightened source when the quad covers the page, crops when only `box`, uses the photo otherwise; returns the 0.5 retry when the first encode is 40000 chars; returns null when every encode is too big or the image fails to load. `processPage`: `saveThumb` called once after a successful read with the read's `docType`/`box`/`quad`; not called on read error; a rejecting `saveThumb` still leaves the page saved as done.
- [ ] **Step 2–4:** `npx vitest run src/lib/thumb.test.ts src/data/process.test.ts src/data/docs.test.ts` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: store a corrected first-page thumbnail on each document`.

**Orchestrator verifies:** live: add a page; the doc in Firestore gets `thumb` (check length under 38000); a gift card gets none; the page still reads if the thumbnail fails (simulate with a broken photo in a test, not live).

## Task 4: View hook and DocList extraction (MUST)

**Files:** create `app/src/lib/libraryView.ts`, `app/src/components/DocList.tsx`; modify `app/src/screens/LibraryScreen.tsx`. Tests: `app/src/lib/libraryView.test.ts`, `LibraryScreen.test.tsx`.

**Interfaces:**
- `export type LibraryView = 'cards' | 'list'`; `useLibraryView(): { view: LibraryView; setView: (v: LibraryView) => void }` (localStorage `ksnap.libraryView`, try/catch, default `'cards'`).
- `DocList({ rows, below, loadThumb }: { rows: { d: Doc; why?: string }[]; below: (id: string) => ReactNode; loadThumb?: (doc: Doc) => Promise<string | null> })`: the hairline wrapper plus `DocRow`s, used for the idle list and search results. `loadThumb` is accepted and passed through (used from Task 7).
- No toggle rendered yet; idle stays the list (no visual change).

- [ ] **Step 1: Failing tests:** hook default `cards`; stored `list` read back; `setView` works when `setItem` throws; existing LibraryScreen tests pass unchanged.
- [ ] **Step 2–4:** `npx vitest run src/lib/libraryView.test.ts src/screens/LibraryScreen.test.tsx` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `refactor: extract DocList and add library view preference`.

**Orchestrator verifies:** `/wireframes/library` and `?search=results` unchanged.

## Task 5: Rows show the thumbnail instead of tags (MUST, UI)

**Files:** modify `app/src/components/DocRow.tsx`. Test: create `app/src/components/DocRow.test.tsx`.

**Interfaces:** `DocRow({ doc, why, below, thumb })` gains `thumb?: string | null` (falls back to `doc.thumb`). Left column: 48 x 64 px `img` (`alt=""`, `object-cover`, 6px radius, 1px `--border`); missing → `--muted` block same size; effective gift card (`doc.docTypeUser ?? detectedType([], doc.subject)`) → masked placeholder (`--card`, "••••" mono), never the image. `TagList` removed from rows. Title, subject, why, page count, last edited unchanged.

- [ ] **Step 1: Failing tests:** row with `doc.thumb` renders an `img` with that src; without it renders `data-testid="thumb-empty"`; gift card with a `thumb` renders no `img` and `data-testid="thumb-masked"`; no tag text rendered; why-it-matched still shown.
- [ ] **Step 2–4:** `npx vitest run src/components/DocRow.test.tsx src/screens/LibraryScreen.test.tsx` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: library rows show a corrected page picture instead of tags`.

**Orchestrator verifies:** List view and search results at 1280px and 375px: picture aligned left, row height steady, 44px targets on touch.

## Task 6: Thumbnail backfill loader (MUST, high risk)

**Files:** create `app/src/lib/useThumb.ts`, `app/src/data/thumb.ts`. Tests: `app/src/lib/useThumb.test.ts`, `app/src/data/thumb.test.ts`.

**Interfaces:**
- `useThumb(doc: Doc, enabled: boolean, load?: (doc: Doc) => Promise<string | null>): { ref: (el: Element | null) => void; src: string | null }`: `src = doc.thumb` immediately when present (no observer). Otherwise observes with `IntersectionObserver` (`rootMargin: '200px'`), calls `load` once when intersecting; module cache `Map<string, Promise<string | null>>` keyed by doc id; rejection → cached `null`; queue with at most 2 in flight; disabled, no `load`, or no `IntersectionObserver` → no load. Export `__resetThumbCache()`.
- `data/thumb.ts`: `backfillThumb(uid: string, doc: Doc): Promise<string | null>`: query `pages` by `index` limit 1; `getImage`; `makeThumb` (Task 3) with that page's `box`/`quad`; when non-null, `updateDoc(docRef, { thumb })` in a try/catch that ignores failure; returns the thumbnail.

- [ ] **Step 1: Failing tests** (fake `IntersectionObserver`; mock firestore and `getImage` as `docs.test.ts` does):
  - doc with `thumb`: no observer, no `load`;
  - no `load` before intersecting; one after;
  - `enabled=false` (gift card, sample) never calls `load`;
  - unmount and remount the same doc id → one `load` total;
  - five docs intersecting → at most 2 pending `load` calls until one resolves;
  - `load` rejects → `src` null, no second call;
  - `backfillThumb` returns the thumbnail even when `updateDoc` rejects; returns null when the page has no image.
- [ ] **Step 2–4:** `npx vitest run src/lib/useThumb.test.ts src/data/thumb.test.ts` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: visible-only thumbnail backfill for older documents`.

**Orchestrator verifies:** suite green; nothing visible yet.

## Task 7: Backfill wiring into rows (MUST)

**Files:** modify `app/src/pages/Library.tsx`, `app/src/screens/LibraryScreen.tsx`, `app/src/components/DocList.tsx`, `app/src/components/DocRow.tsx`. Test: `app/src/screens/LibraryScreen.test.tsx`.

**Interfaces:** `LibraryScreen` gains `loadThumb?: (doc: Doc) => Promise<string | null>`; `pages/Library.tsx` passes `(d) => backfillThumb(uid, d)`; `DocList` → `DocRow`, which calls `useThumb(doc, !giftCard, loadThumb)` and attaches `ref` to its picture. Wireframes pass nothing (fixtures can carry `thumb`).

- [ ] **Step 1: Failing test:** LibraryScreen with a doc lacking `thumb`, a `loadThumb` mock resolving to a data URL, and the fake observer intersecting → the row shows an `img` with that URL; a gift card row never calls `loadThumb`.
- [ ] **Step 2–4:** run → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: older documents get their picture as they scroll into view`.

**Orchestrator verifies:** live `/docs` with older docs: pictures appear as rows scroll in; Network shows at most 2 image reads at once, none on re-scroll; Firestore docs gain `thumb`; reload shows pictures with no page reads.

## Task 8: Flat card grid, Cards by default (MUST, UI)

**Files:** create `app/src/components/DocCard.tsx`, `app/src/components/DocGrid.tsx`; modify `app/src/screens/LibraryScreen.tsx`. Tests: `app/src/components/DocGrid.test.tsx`, `LibraryScreen.test.tsx`.

**Interfaces:**
- `cardShape(doc: Doc): DocType` = `doc.docTypeUser ?? detectedType([], doc.subject)`.
- `DocCard({ doc, sample, below, loadThumb })`: faces, spans and metadata per spec section 4 (no tags); `useThumb(doc, shape !== 'gift_card' && !sample, loadThumb)`; ticket = flat large ticket with the thumbnail in the photo area (else mint + K mark); `data-shape` on the root; `sample` → "Sample" label, drawn placeholder picture, no Link; `below` in the footer outside the Link, card spans 2 columns.
- `DocGrid({ docs, below, loadThumb })`: grid per spec section 4; `docs=[]` → three sample cards inside an `inert` wrapper.
- LibraryScreen idle: "Your documents" + Cards / List toggle + exactly one of `DocGrid` / `DocList`; empty library: `DocGrid docs={[]}` then "Add a page with the + button."; search phases render rows only.

- [ ] **Step 1: Failing tests:** ticket card `data-shape="ticket_or_pass"` with the lg 2-column class and an `img` when `doc.thumb` is set; gift card with title "Card 4111 1111 1111 1111" and a `thumb` shows no 4+ digit run and no `img`; each card links `Open <title>` to `/docs/<id>`; `docs=[]` → three `data-shape` cards in an `inert` element, no links; in List view and during search results no `data-shape` element exists (exclusive views); toggle switches and back; walkthrough suite passes with cards on screen.
- [ ] **Step 2–4:** `npx vitest run src/components/DocGrid.test.tsx src/screens/LibraryScreen.test.tsx` → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: card grid as the default library view`.

**Orchestrator verifies:** `/wireframes/library`, `?state=empty`, `?state=grouping`, `?tour=1` at 1280px and 375px: uneven grid (ticket wide with its photo, receipt tall, note square), never cards and rows together, grouping suggestion inside its card, walkthrough targets lifted correctly; dial check.

## Task 9: Focused layout, header link, quiet debug line, no chips (MUST, UI)

**Files:** modify `app/src/screens/LibraryScreen.tsx`, `app/src/components/DebugStrip.tsx`, `app/src/components/AccountMenu.tsx`; delete `app/src/components/PaperObjects.tsx` and its test. Tests: `LibraryScreen.test.tsx`, `AccountMenu.test.tsx`, `app/src/components/DebugStrip.test.tsx` (create if absent).

**Interfaces:** header child `<Link to="/docs?tour=1">` with "Tutorial" (`md:hidden`) / "Replay tutorial" (`max-md:hidden`), 44px on coarse; AccountMenu items Home, Sign out; `DebugStrip` as native `<details>` (summary "This device needs App Check registration", token + Copy inside); `EXAMPLES` chips removed; spacing and heading per spec section 3; `PaperObjects` removed.

- [ ] **Step 1: Failing tests:** header link href `/docs?tour=1`; no "Tutorial" in the account menu; debug strip is a closed `details` with the summary text and Copy inside; no chip buttons; no `data-layer` elements; walkthrough suite unchanged.
- [ ] **Step 2–4:** run the three test files → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: focus the library on the prompt bar`.

**Orchestrator verifies:** first screen is heading and bar alone with generous space; debug line quiet and expandable; Replay tutorial starts the walkthrough; this is the must-have release point.

## Task 10: 3D ticket card (SHOULD, highest risk, UI)

**Files:** create `app/src/components/TicketCard.tsx`; modify `app/src/components/ui/tear-ticket.tsx` (add `keyboard?: boolean` only), `app/src/components/DocGrid.tsx` (first 4 ticket docs use `TicketCard`). Test: `app/src/components/TicketCard.test.tsx`.

- [ ] **Step 1: Spike, 30 minutes, notes only, no commit.** With the fixture ticket (give it a `thumb`): (a) token restyle, 6px radius, `image={thumb}` fills the photo area and fits a 2-column card via its `fit` scaling at 1024 and 1280px; (b) wrapper pointer tracking drives a blurred `bg-foreground` layer (opacity ≤ 0.12, opposite the tilt) and a radial white sheen inside the body clip, both 0 at rest; (c) touch, coarse pointer and reduced motion give a flat card with neither; (d) a transparent Link over the body opens the doc while the stub still tears, and `keyboard={false}` removes the stub tab stop; (e) four tickets keep pointer movement smooth (no long tasks over 50ms). **Pass:** all five. **Fail any:** stop, report which; the flat ticket from Task 8 stays (already shows the photo); skip the rest.
- [ ] **Step 2: Failing tests:** link `Open <title>` to `/docs/<id>`; stub `tabIndex=-1` and `aria-hidden`; reduced motion or coarse pointer → no `data-depth` element and `tilt={false}`; with `thumb` the `TearTicket` gets `image`, else the K mark renders; date and seat in mono.
- [ ] **Step 3–4:** implement; `npx vitest run src/components/TicketCard.test.tsx src/components/DocGrid.test.tsx` → PASS; full verification command (tear-ticket's own tests still pass).
- [ ] **Step 5:** Commit `feat: large 3D ticket card in the library`.

**Orchestrator verifies:** with a mouse at 1280px: tilt follows, shadow and sheen only while tilting, no clipping in the grid, tear resets on reload, Enter opens; touch emulation and reduced motion flat; smooth with four tickets.

## Task 11: Paper tint and ruling on cards (SHOULD, UI)

**Files:** modify `app/src/components/DocCard.tsx`, `app/src/lib/paper.ts` (add `rulingUrl(r: Ruling): string | null`, SVG tiles per spec 6, `null` for `blank`). Tests: `paper.test.ts`, `app/src/components/DocCard.test.tsx`.

**Interfaces:** `cardFill(doc: Doc, shape: DocType): string` = `PAPER_TINT[doc.paper?.color]` when defined, else `var(--accent)` for sticky notes and `var(--card)` otherwise. Ticket: tint on the body only (stub stays `--secondary`). Ruling layer under the grain and the thumbnail.

- [ ] **Step 1: Failing tests:** sticky note with `paper.color: 'yellow'` has background `#f6efc4`; without `paper`, `var(--accent)`; `ruling: 'lined'` renders a layer with a `data:image/svg+xml` background; `blank` none; `rulingUrl('blank')` null.
- [ ] **Step 2–4:** run → FAIL then PASS; full verification command.
- [ ] **Step 5:** Commit `feat: cards take the paper's colour and ruling`.

**Orchestrator verifies:** fixtures with each tint and ruling: quiet beside the sage palette, text crisp; docs without traits unchanged.

## Task 12: Polish (STRETCH, one item per commit)

- Clear `thumb` when Show as switches a document to gift card (`data/docs.ts` `setDocType`), with a test.
- Small typographic details on faces (receipt total rule, homework margin numbers in mono).
- `no-ai-slop` pass on every new string.

## End of work

Orchestrator: `graphify update .`, `ponytail-review` + `superpowers:requesting-code-review` on the diff, `superpowers:verification-before-completion`, PROGRESS.md end entry. Deploy (rules + hosting) only when the user asks.

## Addendum A (user feedback on real data, 2026-11-29): corrected previews, cleaner cards, cursor light

User, verbatim: "to make it more clean previews should be corrected, and less bordered if at all. make the ticket 3d and the others 2d but responsive to the cursor light animation." Seen on real documents: older documents have no `quad`/`box`/`docType`, so their previews are the whole tilted photo with background (granite), the ticket reads "Homework", others read "Other", and each card has an outer border plus a paper edge plus an image border.

### Task 13: Meta backfill for older documents (MUST)

**Files:** modify `app/src/data/thumb.ts` (+test), `app/src/lib/types.ts`, `app/src/data/process.ts` (+test), `firestore.rules`, `app/src/rules.emulator.test.ts`.

- `Doc` gains optional detected `docType` (same enum as `docTypeUser`) and optional number `thumbV`; `process.ts` copies page 1's cloud `docType` onto the doc when filing (like `paper`); `firestore.rules` validDoc allows optional `docType` (enum, same `docType()` helper) and optional `thumbV` (number).
- `backfillThumb(uid, doc)`: when page 1 has no `quad` and no `box` (an older read), call the existing cloud read (the `ai/read.ts` function that `process.ts` uses; reuse it, do not add a new prompt) on page 1's photo, ignore its `lines`, and merge `docType`, `box`, `quad`, `paperColor`, `ruling` onto the PAGE doc only for fields the page lacks (best-effort `updateDoc`, ignore failure), then build the thumbnail with the new quad/box (`makeThumb`), then `updateDoc(doc, { thumb, thumbV: 2, ...(docType && !doc.docType ? { docType } : {}), ...(paper ? { paper } : {}) })`. Cap: the cloud call counts toward the same concurrency limit of 2 in `useThumb`, runs once per document per session, failure cached (no retry loop), never for gift cards, never when offline. A document that has a `thumb` but no `thumbV`, and whose page lacks quad and box, also qualifies once (its thumb was made from the uncorrected photo). After a successful attempt write `thumbV: 2` even when the cloud found no outline, so it never re-runs; when the cloud call itself fails, do not write `thumbV` (retry next session).
- Tests: page lacking quad: read called once, page updated with quad, thumb rebuilt with the quad, doc gets `docType`, `paper`, `thumbV: 2`; page already has quad: no cloud call; read rejects: thumb from the plain photo, `thumbV` not written, no throw; gift card: nothing.
- Commit `feat: fill in outline, type and paper traits for older documents`.

### Task 14: Cleaner cards, cursor light, tints (MUST, UI; replaces and extends Task 11)

**Files:** `app/src/components/DocCard.tsx`, `DocGrid.tsx`, `TicketCard.tsx` (if Task 10 landed), a small `app/src/lib/useCursorLight.ts` (+test). DESIGN.md is already edited by the orchestrator.

- `cardShape(doc)` = `docTypeUser ?? doc.docType ?? detectedType([], doc.subject)`; the type label on the card follows it.
- Previews: `object-contain` on the page picture over the card surface, no border or outline on the image, no outer card border and no paper-edge double line: cards are a clean surface (the paper-tint fill or `--card`) with at most one hairline (`--border` 1px) only when the fill equals the page background; remove the 2px paper edge from cards.
- Cursor light on the flat 2D cards (fine pointers only, not coarse, not reduced motion): `useCursorLight` sets `--lx/--ly` CSS vars from `pointermove` on the card; a pseudo-layer paints a soft white radial highlight (opacity at most 0.28, radius about 160px) following the cursor inside the card clip, fading in and out with 150ms opacity transitions; no tilt, no shadow on 2D cards, a 2px hover lift stays. The ticket card keeps its own 3D tilt, shadow and sheen.
- Paper tint (Task 11 scope): `paper.color` fills the card from the DESIGN.md table, `paper.ruling` draws lined, dotted or grid in solid ink at 12% opacity behind the picture only when there is no picture; a test pins that every tint holds ink and muted text at 4.5:1.
- Tests: no outer border class on cards; `object-contain` picture; cursor light sets vars on pointermove, nothing under coarse or reduced motion; label uses `doc.docType`.
- Commit `feat: cleaner cards with cursor light and paper tints`.
