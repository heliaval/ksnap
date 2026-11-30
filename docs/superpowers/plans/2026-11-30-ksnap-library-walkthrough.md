# kSnap Library Walkthrough Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/tutorial` screen with a Home-style blur walkthrough on the real Library, remove the document Table view, and (should-have) show documents as parallax paper objects around the prompt bar.

**Architecture:** Extract Home's walkthrough state and chrome into one shared component used by `HomeScreen` and `LibraryScreen`. `LibraryScreen` gains `walkthrough` / `onWalkthroughDone` props and `data-walk` targets; `LiveDocs` drives it from `tutorialSeen` and `?tour=1`. A new `PaperObjects` component renders around the bar.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind v4, shadcn base-nova, Motion `motion/react`, Firebase, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-30-ksnap-library-walkthrough.md` (visual authority: `DESIGN.md`)

## Global Constraints

- Deadline Nov 30 2026 2:00 PM PT. MUST: Tasks 0 to 3. SHOULD: Task 4. STRETCH: Task 5.
- Tokens from `DESIGN.md` only; no gradients, box-shadow depth, or glow; parallax is translate only.
- 6px radius, except the documented 16px prompt bar and pill chips.
- Motion (`motion/react`) only; reduced motion = final frames, instant caption; coarse pointer = static, 44px targets.
- No new dependencies, no new CSS files.
- Walkthrough writes nothing except `markTutorialSeen`; no AI, upload or Firestore call.
- UI strings: no em dashes; walkthrough captions get one `no-ai-slop` pass by the implementer.
- graphify before reading non-exempt files (AGENTS.md point 8); PROGRESS.md entry per task (point 7); commits without AI attribution (point 11).
- Verify every task: `cd app && npm test && npm run build && npm run lint`.

## Review Focus

1. `tutorialSeen` resolves false while the user already has documents (new device, read failed): the walkthrough runs over the real list without hiding or breaking it, and Skip leaves a usable Library. Test in Task 2.
2. `?tour=1` with walkthrough already seen: it runs, and finishing removes the param so a reload does not restart it. Test in Task 2.
3. Phone width: prompt bar is docked at the bottom with `z-20`; lifted `bar`/`add`/`status` targets must sit above the overlay (`z-50`) and the caption must not cover them. Covered by the Task 2 visual check at 375px.
4. Escape or Skip mid-typing on step 2 (sample note animating): sample slot unmounts, focus returns to the search field, no timers left (no act warnings). Test in Task 2.
5. Document page after Table view removal: print, Preview print, gift-card masking and the existing Document tests still pass; no leftover `localStorage` reads of `ksnap.docView`. Task 1 runs the full suite.

---

## Task 0: DESIGN.md update (orchestrator, inline, MUST)

Apply spec section 5 edits 1 to 7. No stylesheet change. PROGRESS.md line.

## Task 1: Remove Table view and the separate tutorial screen (MUST)

**Files:**
- Delete: `app/src/components/TableView.tsx`, `app/src/components/TableView.test.tsx`, `app/src/lib/docView.ts`, `app/src/lib/docView.test.ts`, `app/src/screens/TutorialScreen.tsx`, `app/src/screens/TutorialScreen.test.tsx`, `app/src/App.tutorial.test.tsx` (replaced in Task 2)
- Create: `app/src/lib/grain.ts` (move the `NOISE` SVG string and the texture override glob out of `TableView.tsx`)
- Create: `app/src/components/walkthrough/SampleNote.tsx` (move the sticky-note placeholder/asset rendering out of `components/tutorial/Stage.tsx`), then delete `Stage.tsx`; keep `components/tutorial/assets.ts`
- Modify: `app/src/screens/DocumentScreen.tsx` (remove toggle group, `useDocView`, TableView branch, any "Concise" text), `app/src/components/TypeView.test.tsx` (remove table/toggle cases), `app/src/App.tsx` (remove `TutorialPage`, `LiveTutorial`, `WireTutorial`, `/wireframes/tutorial`; `/tutorial` becomes `<Navigate to="/docs?tour=1" replace />`), wireframe index links to `/wireframes/tutorial` if any

**Interfaces:**
- Produces: `grainUrl(): string` in `lib/grain.ts` (dropped texture URL if present, else `data:image/svg+xml,` + encoded `NOISE`). `SampleNote({ phase }: { phase: 'arrive' | 'read' | 'filed' | 'open' })`: `arrive` = note slides in 12px with skeleton lines; `read` = three canned lines rise (6px, 40ms stagger) + `WhereLabel where="cloud"` "Read in cloud"; `filed` = adds title "Grocery list", tags via `TagList`, `WhereLabel where="device"` "Filed on device"; `open` = same plus an "Open" outline button (decorative, `tabIndex={-1}`) that pulses once. Reduced motion renders the phase's end state. Shows "Sample" in muted text.

- [ ] **Step 1:** Write `SampleNote.test.tsx`: each phase renders its marker text ("Read in cloud", "Filed on device", "Open"); renders `img` when `tutorialAsset('sticky-note.svg')` is mocked to a URL, else `data-testid="note-placeholder"`. Write `grain.test.ts`: returns a `data:image/svg+xml` URL when no texture file exists.
- [ ] **Step 2:** `npx vitest run src/components/walkthrough src/lib/grain.test.ts` → FAIL.
- [ ] **Step 3:** Move code, delete files, strip DocumentScreen and App as listed. `rg -i "concise|docView|TableView|TutorialScreen|/wireframes/tutorial" app/src` returns nothing.
- [ ] **Step 4:** Full verification command → PASS.
- [ ] **Step 5:** Commit `refactor: remove Table view and tutorial screen ahead of Library walkthrough`.

## Task 2: Shared walkthrough + Library walkthrough (MUST, UI: `frontend-design:frontend-design` + `apple-design`, read `DESIGN.md`)

**Files:**
- Create: `app/src/components/Walkthrough.tsx`, `app/src/components/Walkthrough.test.tsx`
- Modify: `app/src/screens/HomeScreen.tsx` (use the shared piece; behaviour and existing `HomeScreen.test.tsx` unchanged; signed-in "How it works" still calls `onTutorial`)
- Modify: `app/src/screens/LibraryScreen.tsx`, `app/src/components/PromptBar.tsx` (add `data-walk="add"` on the + button, `data-walk="status"` wrapper on `StatusLine`, and a `walkTarget?: 'bar' | 'add' | 'status'` prop that applies the lifted classes to that element)
- Modify: `app/src/App.tsx` (`LiveDocs`; wireframe `Library` honours `?tour=1`)
- Test: `app/src/screens/LibraryScreen.test.tsx`, new `app/src/App.walkthrough.test.tsx`

**Interfaces:**
- Produces:
  - `useWalkthrough(count: number, onClose: () => void): { step: number | null; typed: boolean; start: () => void; go: (n: number) => void; cont: () => void; close: () => void; setTyped: (v: boolean) => void }` with Home's exact key handling (Tab / Shift+Tab / ArrowRight / ArrowLeft / Escape; first continue finishes typing; continue on last typed step closes).
  - `WalkthroughChrome({ step, count, captions, typed, onTyped, onContinue, onClose, label }: { step: number; count: number; captions: string[]; typed: boolean; onTyped: () => void; onContinue: () => void; onClose: () => void; label: string })`: overlay (`z-40`), caption region (`role="status"` `aria-live="polite"`, Typewriter, instant under reduced motion), continue button (focused on open, "Click or tab to continue|finish" / "Tap to ..."), Skip (`aria-label="Close walkthrough"`). Caption placement is a `captionClassName` prop: Home keeps its absolute-above-steps placement; Library uses fixed top (spec section 3).
  - `LibraryScreen` props `walkthrough?: boolean` and `onWalkthroughDone?: () => void`. When `walkthrough` is true on mount it starts at step 0. Steps and captions exactly as spec section 3 table (exported `LIBRARY_STEPS: { target: 'add' | 'sample' | 'status' | 'bar'; caption: string }[]`, length 6). Step-to-`SampleNote` phase (table rows 2, 3, 4; zero-based step 1, 2, 3): row 2 → `arrive`, then `read` once its caption is typed; row 3 → `filed`; row 4 → `open`; rows 1, 5, 6 render no sample. Header and non-target content `inert` while running; on close, focus moves to the search field (`aria-label="Find a document"`).
  - Empty library branch replaced: same heading, PromptBar, chips as the non-empty branch, then `<p className="mt-6 text-center text-[0.9375rem] text-muted-foreground">Add a page with the + button.</p>`; no list. The bar renders in both branches (one code path, list conditional).
  - `LiveDocs`: `const tour = searchParams.get('tour') === '1'`; renders `LiveLibrary` with `walkthrough={tour || seen === false}`; `onWalkthroughDone` calls `void markTutorialSeen(uid)` and `setSearchParams({}, { replace: true })`, and sets local `seen` true. `LiveLibrary` (`pages/Library.tsx`) passes both props through.
  - `AccountMenu` "Tutorial" item links to `/docs?tour=1`; `SignIn.tsx` `onTutorial` navigates to `/docs?tour=1`.

- [ ] **Step 1: Write failing tests.**
  - `Walkthrough.test.tsx`: `useWalkthrough` via a tiny harness: Tab first sets typed, second advances; Shift+Tab goes back; Escape calls `onClose`; continue on the last typed step calls `onClose`.
  - `LibraryScreen.test.tsx`: with `docs=[]`, renders "What are you looking for?", the "Add a document" button, the chips, "Add a page with the + button.", and no "Add your first document" or "Take the tour". With `walkthrough` and `docs=[]`: caption region contains "The + button adds"; the element with `data-walk="add"` has `data-active="true"`; three Tab presses after typing (use `instant` via reduced-motion `matchMedia` stub) reach step 2 and `data-testid="note-placeholder"` is present; Escape calls `onWalkthroughDone` once and the placeholder is gone; Skip calls it once. With `walkthrough` and two fixture docs, the rows still render under the overlay and Skip leaves them visible.
  - `App.walkthrough.test.tsx` (mock `@/auth`, `@/data/profile`, `@/pages/Library` to a probe that prints its `walkthrough` prop): `/docs` with `tutorialSeen → false` gives `walkthrough=true`; with `true` gives `false`; `/docs?tour=1` with `true` gives `true`; calling the probe's `onWalkthroughDone` calls `markTutorialSeen('u1')` and the URL loses `tour`; `/tutorial` redirects to `/docs?tour=1`.
  - `AccountMenu.test.tsx`: "Tutorial" href is `/docs?tour=1`.
- [ ] **Step 2:** Run those files → FAIL.
- [ ] **Step 3:** Implement; then run `HomeScreen.test.tsx` unchanged → PASS (proves the extraction kept Home's behaviour). Run `no-ai-slop` once on `LIBRARY_STEPS` captions.
- [ ] **Step 4:** Full verification command → PASS.
- [ ] **Step 5:** Visual check with `npm run dev` at `/wireframes/library?state=empty&tour=1` and `/wireframes/library?tour=1`, 1280px and 375px, reduced motion on and off: lifted target clear above blur, caption never covers it, bottom-docked bar on phone lifted correctly. Dial check against `DESIGN.md`.
- [ ] **Step 6:** Commit `feat: walkthrough on the Library replaces the tutorial screen`.

## Task 3: Dial check and copy pass on the must-have build (orchestrator verification, MUST)

Orchestrator runs `superpowers:verification-before-completion` on Tasks 1 and 2, confirms PROGRESS.md entries, and the app is shippable here even if Task 4 does not land.

## Task 4: Paper objects around the prompt bar (SHOULD, UI: `frontend-design:frontend-design` + `apple-design`, read `DESIGN.md`)

**Files:**
- Create: `app/src/components/PaperObjects.tsx`, `app/src/components/PaperObjects.test.tsx`
- Modify: `app/src/screens/LibraryScreen.tsx` (render `PaperObjects` in the idle phase around the bar column: laptop slots per spec section 4; phone row under the chips)

**Interfaces:**
- Consumes: `grainUrl()` (Task 1), `detectedType` from `@/lib/doctype`, `Doc` type.
- Produces: `PaperObjects({ docs }: { docs: Doc[] })`. Uses `docs.slice(0, 7)` (input is already newest first). Shape from `doc.docTypeUser ?? detectedType([], doc.subject)`. Angles by index from `[-4, 2, -2, 3, 0, -3, 1]`. Each object is a react-router `Link` to `/docs/${id}` with `aria-label={`Open ${title || 'Untitled'}`}`. Empty `docs` renders three samples (sticky note, receipt, ticket) in an `aria-hidden` container with no links. Parallax per spec section 4 (two layers 6px / 12px, spring 120/20, translate only, lift 4px on hover/focus); `pointer: coarse` or reduced motion → no motion values attached.

- [ ] **Step 1: Write failing tests:** 9 docs → 7 links, first link is `/docs/<docs[0].id>`; a doc with `docTypeUser: 'gift_card'` renders `data-shape="gift_card"` and never its title's digits beyond the mask; a doc with subject "Receipt" and no `docTypeUser` gets `data-shape="receipt"`; `docs=[]` renders no links and three `data-shape` elements inside an `aria-hidden="true"` container; with a coarse-pointer `matchMedia` stub, a `pointermove` on the window leaves every object's inline `transform` unchanged.
- [ ] **Step 2:** `npx vitest run src/components/PaperObjects.test.tsx` → FAIL.
- [ ] **Step 3:** Implement and place in LibraryScreen.
- [ ] **Step 4:** Full verification command → PASS (LibraryScreen tests from Task 2 still pass).
- [ ] **Step 5:** Visual check at 1280px and 375px with fixture docs and empty: objects never overlap the bar, chips or caption; no shadow, gradient or grid look; dial check.
- [ ] **Step 6:** Commit `feat: documents as paper objects around the prompt bar`.

## Task 5: STRETCH

- Walkthrough step 1 lifts the real + button and, after the walkthrough ends, a one-time quiet hint "Try it now" points at it (no auto-open of the picker).
- Real sticky-note SVG from the user: drop at `app/src/assets/tutorial/sticky-note.svg`; no code change; visual check only.

## End of work

Orchestrator: `graphify update .`, `ponytail-review` + `superpowers:requesting-code-review` on the diff, `superpowers:verification-before-completion`, PROGRESS.md end entry. Deploy only when the user asks (`firebase deploy --only firestore:rules,hosting`).
