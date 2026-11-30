# kSnap Tutorial and Table View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** First sign-in shows a short six-step tutorial with a scripted sticky-note demo instead of the Library; documents open in a parallax "Table view" with the existing view renamed "Concise view".

**Architecture:** A tiny profile module reads/writes `users/{uid}.tutorialDone` with a localStorage mirror; a `/tutorial` route renders a presentational `TutorialScreen`; `/docs` redirects there until done. `DocumentScreen` gains a view toggle and renders a new read-only `TableView` (Motion pointer parallax over a procedural paper grain) in place of its `<main>` when Table is active.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, shadcn (base-nova), Motion `motion/react`, Firebase Firestore, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-ksnap-tutorial.md` (visual authority: `DESIGN.md`)

## Global Constraints

- Deadline Nov 30 2026 2:00 PM PT. Order: Group A (tutorial, MUST) ships before Group B (Table view, SHOULD); Group C is STRETCH.
- Colours only from `DESIGN.md` tokens; no gradients, no box-shadow depth, no glow, no 3D rotation in Table view.
- Animation only with `motion/react`; everything static under `prefers-reduced-motion`.
- No new dependencies. No new CSS files (Tailwind utilities; tokens only in the global stylesheet).
- 6px radius everywhere in the app; coarse-pointer targets at least 44px.
- UI strings: no em dashes; final tutorial copy gets one `no-ai-slop` pass by the implementer.
- localStorage access always in try/catch; the app works when it throws.
- Tutorial never calls Gemini, Firestore (except the done flag), or App Check-gated APIs.
- graphify first before reading non-exempt files (AGENTS.md point 8); PROGRESS.md entry per task (point 7); commits without AI attribution (point 11).
- Verification for every task: `cd app && npm test && npm run build && npm run lint`.

## Review Focus

1. Firestore read of `users/{uid}` rejects (App Check not registered, offline): tutorial decision falls back to localStorage, never blocks `/docs` forever. Test in Task A1.
2. localStorage throws (private mode): tutorial still shows once per session and finishing still navigates; view toggle still works in memory. Tests in A1 and B1.
3. Gift card in Table view: photos blurred and numbers masked exactly as in Concise. Test in B2.
4. Document with zero pages, or pages still `reading` / `error`, in Table view: renders sheets with status text, no crash. Test in B2.
5. Viewport shrinks below 1024px or reduced motion turns on while Table is chosen: Concise shows, toggle hidden. Test in B1.

---

## Task A0: DESIGN.md update (orchestrator, inline, MUST)

Small change per AGENTS.md point 3. Apply spec section 5 to `DESIGN.md` (sitemap, flow 0, content per page, `MOTION_INTENSITY` note, layout rules for paper edge and grain, anti-patterns). No stylesheet token changes. PROGRESS.md line.

## Task A1: Tutorial done flag + rules (MUST)

**Files:**
- Create: `app/src/data/profile.ts`
- Create: `app/src/data/profile.test.ts`
- Modify: `firestore.rules` (add the `match /users/{uid}` block from spec section 6, above the `docs` match)

**Interfaces:**
- Produces:
  - `seenFrom(remote: boolean | undefined, local: boolean): boolean` (pure: `remote === true || local`)
  - `tutorialSeen(uid: string): Promise<boolean>` (reads `users/{uid}`; on reject uses local only; never rejects)
  - `markTutorialSeen(uid: string): Promise<void>` (sets local key `ksnap.tutorialDone.<uid>` = `'1'`, then `setDoc(..., { tutorialDone: true }, { merge: true })`; swallows the write error; never rejects)

- [ ] **Step 1: Write failing tests** in `profile.test.ts`, mocking `firebase/firestore` the same way `app/src/data/docs.test.ts` does:
  - `seenFrom(true,false)` true; `seenFrom(undefined,false)` false; `seenFrom(false,true)` true.
  - `tutorialSeen` resolves `false` when `getDoc` returns no data and no local key.
  - `tutorialSeen` resolves `true` when `getDoc` rejects and local key is `'1'`.
  - `tutorialSeen` resolves `false` when `getDoc` rejects, no local key, and `localStorage.getItem` throws.
  - `markTutorialSeen` resolves when `setDoc` rejects, and the local key is set.
- [ ] **Step 2:** `cd app && npx vitest run src/data/profile.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `profile.ts` using the existing `db` export from `@/firebase`.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat: tutorial done flag with local fallback` (rules + profile + tests + PROGRESS.md).

## Task A2: TutorialScreen and demo stage (MUST, UI: `frontend-design:frontend-design` + `apple-design`, read `DESIGN.md`)

**Files:**
- Create: `app/src/screens/TutorialScreen.tsx`
- Create: `app/src/components/tutorial/Stage.tsx`
- Create: `app/src/components/tutorial/assets.ts`
- Create: `app/src/assets/tutorial/.gitkeep`
- Create: `app/src/screens/TutorialScreen.test.tsx`

**Interfaces:**
- Produces:
  - `TutorialScreen({ onDone, initialStep = 0 }: { onDone: () => void; initialStep?: number })`
  - `Stage({ step }: { step: number })`: renders the scene for steps 0..5 per spec section 3 table.
  - `tutorialAsset(name: string): string | undefined` in `assets.ts`, from `import.meta.glob('/src/assets/tutorial/*.{svg,png}', { eager: true, query: '?url', import: 'default' })`, keyed by file name (`'sticky-note.svg'`, falling back to `'sticky-note.png'`).
  - Exported `STEPS: { heading: string; body: string }[]` (length 6) from `TutorialScreen.tsx`, headings exactly as the spec table.

- [ ] **Step 1: Write failing tests** (`TutorialScreen.test.tsx`, wrap in `MemoryRouter` only if a Link is used):
  - renders heading "Snap a page" and "1 of 6".
  - clicking Next shows "Read in the cloud" and "2 of 6"; Back returns to "Snap a page".
  - ArrowRight advances, ArrowLeft goes back, Escape calls `onDone` once.
  - Skip calls `onDone` once.
  - with `initialStep={5}`, the primary button reads "Open my library" and clicking it calls `onDone`.
  - Back is disabled on step 1.
  - `Stage` renders an `img` with the asset URL when `tutorialAsset('sticky-note.svg')` returns one, else an element with `data-testid="note-placeholder"` (mock `assets.ts`).
- [ ] **Step 2:** `npx vitest run src/screens/TutorialScreen.test.tsx` → FAIL.
- [ ] **Step 3:** Implement. Layout, steps, keyboard, reduced motion, aria-live and phone bottom bar exactly per spec section 3. Placeholder note: square `bg-accent border border-border rounded-[6px]` with three Optima lines. Stage scenes use `motion/react` and `useReducedMotion()` (final frame when reduced). Reuse `WhereLabel`, `Button`, `TagList`; mock the Straightened/Original pair and prompt bar as static markup (do not import `PromptBar`, it has side effects). Run `no-ai-slop` once on the final `STEPS` copy.
- [ ] **Step 4:** Same command → PASS; then full verification command.
- [ ] **Step 5:** Visual check happens at the end of A3 via `/wireframes/tutorial`: 1280px and 375px, reduced motion on and off; dial check against `DESIGN.md`.
- [ ] **Step 6:** Commit `feat: first-run tutorial screen with sticky-note demo`.

## Task A3: Wire tutorial into routes and menus (MUST)

**Files:**
- Modify: `app/src/App.tsx` (routes `/tutorial` and `/wireframes/tutorial`; gate in `LiveDocs`)
- Modify: `app/src/components/AccountMenu.tsx` (item "Tutorial" linking to `/tutorial`, between Home and Sign out, same classes)
- Modify: `app/src/screens/LibraryScreen.tsx` (empty state: "Take the tour" link to `/tutorial` under "Add your first document")
- Modify: `app/src/screens/HomeScreen.tsx` + `app/src/pages/SignIn.tsx` (when `signedIn`, "How it works" navigates to `/tutorial`; signed-out behaviour unchanged)
- Test: `app/src/components/AccountMenu.test.tsx`, `app/src/screens/HomeScreen.test.tsx`, new `app/src/App.tutorial.test.tsx`

**Interfaces:**
- Consumes: `tutorialSeen`, `markTutorialSeen` (A1); `TutorialScreen` (A2).
- Produces: `LiveDocs` renders `null` while `tutorialSeen` is pending, `<Navigate to="/tutorial" replace />` when false, Library when true. `LiveTutorial` renders `TutorialScreen` with `onDone = () => { void markTutorialSeen(uid); navigate('/docs') }`; it navigates without awaiting the write. `/wireframes/tutorial` renders `TutorialScreen` with `onDone` = navigate to `/wireframes`.

- [ ] **Step 1: Write failing tests:** AccountMenu shows a "Tutorial" item with `href="/tutorial"`; HomeScreen with `signedIn` and an `onTutorial` mock calls it on "How it works" (add prop `onTutorial?: () => void`); `App.tutorial.test.tsx` mocks `@/auth` and `@/data/profile`: at `/docs` with `tutorialSeen → false` the tutorial heading "Snap a page" renders; with `true` it does not; after Skip, `markTutorialSeen` was called with the uid.
- [ ] **Step 2:** Run those three files → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS; full verification command.
- [ ] **Step 5:** Commit `feat: show tutorial on first sign-in, replay from menu and home`.

## Task B1: View mode hook (SHOULD)

**Files:**
- Create: `app/src/lib/docView.ts`, `app/src/lib/docView.test.ts`

**Interfaces:**
- Produces:
  - `type DocView = 'table' | 'concise'`
  - `tableAvailable(): boolean`: `matchMedia('(pointer: fine)')` and not `(prefers-reduced-motion: reduce)` and `(min-width: 1024px)`; false when `matchMedia` is missing.
  - `useDocView(): { view: DocView; available: boolean; setView: (v: DocView) => void }`: subscribes to the three media queries (`change` events); `view` is `'concise'` whenever not available; otherwise the stored `ksnap.docView` value, default `'table'`; `setView` stores in try/catch and keeps in-memory state if storage throws.

- [ ] **Step 1: Write failing tests** with a `matchMedia` stub: available + no stored value → `table`; stored `concise` → `concise`; coarse pointer → `concise` and `available` false; a `change` event to reduced motion flips to `concise`; `setView('concise')` works when `localStorage.setItem` throws.
- [ ] **Step 2:** `npx vitest run src/lib/docView.test.ts` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** Commit `feat: per-device document view preference`.

## Task B2: Table view and toggle (SHOULD, UI: `frontend-design:frontend-design` + `apple-design`, read `DESIGN.md`)

**Files:**
- Create: `app/src/components/TableView.tsx`, `app/src/components/TableView.test.tsx`
- Modify: `app/src/screens/DocumentScreen.tsx` (toggle in `AppHeader` children before Preview print; render `TableView` instead of `<main>` when `view === 'table'`; Preview print forces Concise)
- Test: add toggle cases to `app/src/components/TypeView.test.tsx` (existing DocumentScreen tests live there)

**Interfaces:**
- Consumes: `useDocView` (B1); existing `TypeView`, `Photo`, `useStraightened`, `WhereLabel`, `TagList`, `LineView` (read-only render of text), `effectiveType`.
- Produces: `TableView({ doc, pages, photos, type, masked, onOpen }: { doc: Doc; pages: Page[]; photos: Record<string, string>; type: DocType; masked: boolean; onOpen: (pageId?: string) => void })`. `DocumentScreen`'s `onOpen` handler calls `setView('concise')` then, after render, `document.getElementById(pageId)?.scrollIntoView()` (top of page when undefined).

Effect values (spec section 4): layers surface / sheets / labels move up to 4 / 10 / 16px opposite the pointer via `useMotionValue` + `useSpring` (stiffness 120, damping 20); sheet hover/focus `y: -4` and `zIndex` raised; paper edge = absolutely positioned `bg-border` rectangle offset 2px right and down behind each sheet; surface grain = data-URI SVG `feTurbulence` (fractalNoise, baseFrequency 0.8, numOctaves 2) + `feColorMatrix saturate 0`, 256px tile, `mix-blend-multiply opacity-10` over `bg-background`; if `import.meta.glob('/src/assets/table-texture.{webp,jpg}', { eager: true, query: '?url', import: 'default' })` finds a file, use it instead with the same blend. Toggle: two 6px outline buttons "Table" / "Concise", `aria-pressed`, hidden when `!available`. Root `data-print="hide"` and `print:hidden`.

- [ ] **Step 1: Write failing tests:**
  - TableView renders one button per page named `Page N, open in Concise view` and calls `onOpen(page.id)` on click and on Enter.
  - shows at most 12 lines per transcript sheet and "+3 more lines" for a 15-line page.
  - `masked` true renders page photos with the blurred class used by `Photo` in Concise, and long numbers masked (reuse `LineView`'s `masked`).
  - zero pages renders the type card and label without error; a `reading` page shows "Reading", an `error` page shows "Error".
  - DocumentScreen with `useDocView` mocked to `{ view: 'table', available: true }` renders TableView and a pressed "Table" button; clicking "Concise" calls `setView('concise')`; with `available: false` no toggle renders and Concise content (Title input) is shown.
- [ ] **Step 2:** Run `TableView.test.tsx` and `TypeView.test.tsx` → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** → PASS; full verification command (existing Document and print tests must still pass).
- [ ] **Step 5:** Visual check at 1280px with a real document (sticky note, homework, gift card), reduced motion on (Concise forced), print preview unaffected; dial check against `DESIGN.md` and anti-patterns (no shadow, gradient, glow, rotation).
- [ ] **Step 6:** Commit `feat: Table view with parallax tabletop, existing view becomes Concise`.

## Group C: STRETCH (only if A and B are done with time left)

- **C1:** Tutorial step 6 secondary "Add a photo now": `TutorialScreen` prop `onAddPhoto?: () => void`; LiveTutorial marks done and navigates to `/docs?add=1`, LibraryScreen opens its file picker once when `add=1`. Test: prop called on click.
- **C2:** `ticket_or_pass` card on the table wrapped in `TearTicket` (`app/src/components/ui/tear-ticket.tsx`) with `tilt`, tokens for `background`/`color`/`borderColor`, tear cosmetic (state not saved). Test: card still renders its fields inside TearTicket. `interactive-light.tsx` stays unused.

## End of work

Orchestrator: `graphify update .` (files added), `ponytail-review` + `superpowers:requesting-code-review` on the diff, `superpowers:verification-before-completion`, PROGRESS.md end entry. Rules and hosting deploy only when the user asks (`firebase deploy --only firestore:rules,hosting`).
