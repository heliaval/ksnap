# Library proximity cards, tutorial sample and How it works gate: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Non-sheet Library cards lean toward a nearby pointer in a 3-column grid with a faint neutral light. The fixture samples go, and the Library tutorial forms the single sticky-note sample. How it works must finish before Home opens the Library.

**Architecture:** One pure tilt function plus a Motion spring hook drive `DocCard`. `TearTicket` keeps its built-in tilt with a proximity reach. A small device-only storage module decides whether the sample card shows. `SampleNote` and `LibraryScreen` stage the simulated add and hand the card to the grid with a shared `layoutId`. `useWalkthrough` reports whether a viewing finished, so Home can gate on a finished viewing.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn, Motion (`motion/react`), Vitest + Testing Library, react-router.

**Spec:** `docs/superpowers/specs/2026-11-29-library-proximity-cards-and-tutorial-sample.md`. Read it and `DESIGN.md` before every task.

## Global Constraints

- Working tree is intentionally dirty (uncommitted library-card-finish Task 1/2, Delete UI, auth, tutorial asset). Never stash, reset, discard, or switch branches. Do not commit: leave changes in the tree for the orchestrator, and touch only the files listed in your task. No PROGRESS.md edits (the orchestrator logs). No deploys.
- graphify-first: from the repo root, run `graphify query "<question>"` before opening any file not listed in your task and not created in this session.
- Ponytail ladder (AGENTS.md point 2): reuse `TILT_SPRING` values, `useCursorLight`, `tutorialAsset`, `LIFTED`, `useWalkthrough` and `DocCard`. No new dependencies. Motion only from `motion/react`. No new CSS files.
- TDD for logic (Tasks 1, 3, 4 storage and visibility, and the pure parts of 2). UI passes run `frontend-design:frontend-design` + `apple-design` against `DESIGN.md` and end with the dial check (MOTION_INTENSITY 4, anti-slop list).
- Copy: any new user-facing text gets one `no-ai-slop` pass. The fixed strings below are already final: "Add a page with the + button.", "Sample", "Integral equation", the seven read lines.
- Tilt maxima: `ticket_or_pass` 12, `sticky_note` 6, `receipt` 6, `gift_card` 6, `homework` 0, `other` 0. Reach 120px. Spring `{ stiffness: 220, damping: 24, mass: 0.6 }`. Perspective 800.
- Light: `radial-gradient(140px circle at var(--lx, 50%) var(--ly, 50%), rgb(255 255 255 / 0.12), rgb(255 255 255 / 0) 65%)` with `mix-blend-mode: soft-light`.
- Fine pointer only. Touch, coarse pointer and reduced motion get no tilt and no light. Gift cards stay masked.
- Gate per test file: `cd app && npx vitest run <files>`. Final gate: `cd app && npm test && npm run build && npm run lint`.
- Report only: files changed, verification command and pass/fail (failing output verbatim), open questions.

## Review Focus

1. A library of 60+ cards: pointer moves must not jank. Tilt work is rAF-throttled and skipped entirely on coarse pointers (Task 1 test: no listener added when `(pointer: fine)` is false).
2. Escape during a gated How it works must leave the user on Home, and the next Open library must play it again (Task 3 test).
3. `localStorage` throwing (private mode): the Library still renders, with no sample and no crash (Task 4 test).
4. Deleting the last real document brings the sample back; adding the first real document hides it (Task 4 test).
5. Phone width 360px: the seven read lines wrap without horizontal scroll, and the 3-column grid collapses to one (Task 4 and Task 5 browser checks).

---

### Task 0 (orchestrator, inline): apply DESIGN.md text

- [ ] Apply the seven replacements in the spec's "DESIGN.md changes" section verbatim. This is a design update the user requested through this spec. Then log it.

### Task 1: Proximity tilt hook

**Files:**
- Create: `app/src/lib/useProximityTilt.ts`
- Test: `app/src/lib/useProximityTilt.test.tsx`

**Interfaces:**
- Produces: `export type Rect = { left: number; top: number; width: number; height: number }`
- Produces: `export function tiltFor(r: Rect, x: number, y: number, reach: number, max: number): { rx: number; ry: number }`
- Produces: `export function useProximityTilt<T extends HTMLElement>(max: number, reach?: number): { ref: (el: T | null) => void; rotateX: MotionValue<number>; rotateY: MotionValue<number> }`

- [ ] **Step 1: Write failing tests** in `useProximityTilt.test.tsx`

```ts
const r = { left: 0, top: 0, width: 200, height: 100 }
it('centre is flat', () => expect(tiltFor(r, 100, 50, 120, 12)).toEqual({ rx: 0, ry: 0 }))
it('right edge leans right, top edge leans back', () => {
  expect(tiltFor(r, 200, 50, 120, 12).ry).toBeCloseTo(12 * 100 / 220)
  expect(tiltFor(r, 100, 0, 120, 12).rx).toBeCloseTo(12 * 50 / 170)
})
it('fades to zero at reach beyond the nearest edge', () => {
  const half = tiltFor(r, 260, 50, 120, 12).ry       // 60px outside
  expect(half).toBeCloseTo((12 * 160 / 220) * 0.5)
  expect(tiltFor(r, 321, 50, 120, 12)).toEqual({ rx: 0, ry: 0 })
})
it('max 0 never leans', () => expect(tiltFor(r, 200, 0, 120, 0)).toEqual({ rx: 0, ry: 0 }))
it('adds no pointermove listener on coarse pointers or reduced motion', () => { /* stub matchMedia false for (pointer: fine); spy window.addEventListener; render a component using the hook; expect no 'pointermove' */ })
it('adds no listener when max is 0', () => { /* same spy */ })
```

The sign convention matches tear-ticket: `ry = nx * max`, `rx = -ny * max`. The normalised offset is clamped to [-1, 1]. Outside the rect, multiply by `1 - dist / reach`, where `dist` is the Euclidean distance to the rect.

- [ ] **Step 2:** `cd app && npx vitest run src/lib/useProximityTilt.test.tsx`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `tiltFor` and `useProximityTilt`:
  - Springs come from `useSpring(0, { stiffness: 220, damping: 24, mass: 0.6 })`.
  - The effect runs only when `max > 0`, `(pointer: fine)` matches and reduced motion does not. It adds a window `pointermove` handler (ignoring `pointerType === 'touch'`, coalesced with `requestAnimationFrame`) and a `document.documentElement` `pointerleave` handler that sets 0.
  - Read the rect from the element passed to `ref`.
  - Add the `ponytail:` comment from the spec about one listener per card.
- [ ] **Step 4:** Rerun. Expected: PASS.

### Task 2: Cards: tilt, three per row, softer light, no fixture samples

**Files:**
- Modify: `app/src/components/DocCard.tsx`, `app/src/components/TicketCard.tsx`, `app/src/components/DocGrid.tsx`
- Test: `app/src/components/DocGrid.test.tsx`, `app/src/components/TicketCard.test.tsx`

**Interfaces:**
- Consumes: `useProximityTilt` (Task 1), `useCursorLight` (`app/src/lib/useCursorLight.ts`)
- Produces: `DocGrid` props gain `sample?: Doc`, rendered first as `<motion.div layoutId="tutorial-sample"><DocCard doc={sample} sample /></motion.div>` with `data-testid="tutorial-sample"`. `export const TILT: Record<DocType, number>` from `DocCard.tsx`.

- [ ] **Step 1: Update and write failing tests** in `DocGrid.test.tsx`:
  - Replace "a ticket spans two columns" with "a ticket takes one column": `expect(shape('ticket_or_pass').className).not.toContain('col-span-2')`.
  - "three per row on desktop": `expect(screen.getByTestId('doc-grid').className).toContain('lg:grid-cols-3')`.
  - Replace "no documents: three inert sample cards" with "no documents and no sample renders no cards": `expect(document.querySelector('[data-shape]')).toBeNull(); expect(screen.queryByText('Sample')).toBeNull()`.
  - "a sample renders first, inert, without a link or menu": `show` with `sample` plus one doc. The first `[data-shape]` sits inside `[data-testid="tutorial-sample"]`, `getAllByText('Sample').length === 1`, and that card has no `a`.
  - "TILT leans only non-sheets": `expect(TILT).toEqual({ ticket_or_pass: 12, sticky_note: 6, receipt: 6, gift_card: 6, homework: 0, other: 0 })`.
  - "every card shape carries the neutral light": for receipt, homework and sticky, `card.querySelector('[data-cursor-light]').style.background` contains `rgb(255 255 255 / 0.12)` and not `0.28`.
  - In `TicketCard.test.tsx`, "the ticket spans one column and has a light": no `col-span-2` on `[data-shape="ticket_or_pass"]`, and a `[data-cursor-light]` exists.
- [ ] **Step 2:** `cd app && npx vitest run src/components/DocGrid.test.tsx src/components/TicketCard.test.tsx`. Expected: the new cases FAIL.
- [ ] **Step 3: Implement**:
  - `DocGrid.tsx`: grid `grid grid-cols-1 gap-5 pb-2 sm:grid-cols-2 lg:grid-cols-3`. Delete `SAMPLES` and the `docs.length === 0` branch. Render `sample` first when given, with the `TicketCard` 4-cap unchanged.
  - `DocCard.tsx`:
    - Remove `ticket_or_pass` from `SPAN`; the ticket's `SIZE` becomes `aspect-[2.2/1]`.
    - Export `TILT`.
    - Wrap the `edge` div's contents in `motion.div` with `style={{ rotateX, rotateY, transformPerspective: 800 }}` from `useProximityTilt(TILT[shape])`, the hook's `ref` on the outer `data-shape` div. Move `edge` onto the motion.div so the offset frame tilts with the body.
    - Put the light span on the sample body too (attach `useCursorLight` to whichever element renders).
    - Apply the spec's gradient and `mixBlendMode: 'soft-light'`.
  - `TicketCard.tsx`: remove `sm:col-span-2 lg:col-span-2`, set `tiltReach={120}`, and put the same light span inside the TearTicket children wrapper (`relative size-full`), with `useCursorLight` on that wrapper.
- [ ] **Step 4:** Rerun Step 2. Expected: PASS.
- [ ] **Step 5: UI pass:** `frontend-design:frontend-design` + `apple-design` against `DESIGN.md`. Run the wireframes (`npm run dev`, `/wireframes/library`) at 1280px and 375px. Check:
  - three per row at 1280px, one at 375px;
  - a sticky or receipt card leans as the pointer approaches from 100px away, a homework card stays flat;
  - the ticket fits one column with a readable stub;
  - the light is faint and neutral on cream, yellow and kraft tints;
  - the More menu still works and focus rings are visible.

  Then run the dial check.

### Task 3: How it works gate

**Files:**
- Modify: `app/src/components/Walkthrough.tsx`, `app/src/screens/HomeScreen.tsx`, `app/src/pages/SignIn.tsx`
- Test: `app/src/components/Walkthrough.test.tsx`, `app/src/screens/HomeScreen.test.tsx`, `app/src/App.walkthrough.test.tsx` (update existing expectations that Skip or Escape continue into the Library)

**Interfaces:**
- Produces: `useWalkthrough(count: number, onClose: (finished: boolean) => void)`. `WalkthroughChrome` gains `skippable?: boolean` (default `true`). Existing callers compile unchanged: `LibraryScreen` ignores the argument.

- [ ] **Step 1: Failing tests**:
  - Walkthrough: "continue on the last typed step closes with finished=true" (`expect(onClose).toHaveBeenCalledWith(true)`); "Escape closes with finished=false"; "skippable=false hides Skip" (`queryByRole('button', { name: 'Close walkthrough' })` is null).
  - HomeScreen, signed in with `onOpenLibrary` spy:
    - "first Open library plays How it works with no Skip";
    - "Escape during it stays on Home and does not open the library" (`onOpenLibrary` not called);
    - "Open library again plays it again";
    - "finishing it opens the library once".
  - HomeScreen, signed out: "Get started plays How it works without Skip; finishing opens the sign-in card" (dialog present).
  - HomeScreen: "the How it works button keeps Skip, and a skipped viewing does not count": after Skip, Open library starts the walkthrough.
  - SignIn: "a successful sign-in opens /docs?tour=1 on the first open of the load" (MemoryRouter, assert location).
- [ ] **Step 2:** `cd app && npx vitest run src/components/Walkthrough.test.tsx src/screens/HomeScreen.test.tsx src/App.walkthrough.test.tsx`. Expected: new cases FAIL.
- [ ] **Step 3: Implement**:
  - `Walkthrough.tsx`: `close(finished = false)`; `cont` on the last step calls `close(true)`; Escape calls `close(false)`. `WalkthroughChrome` renders Skip only when `skippable`.
  - `HomeScreen.tsx`:
    - Add `gated` state, set when `getStartedAction` starts the walkthrough because it has not been seen. Signed-out Get started and the header Sign in now go through the same check before `openSignIn`.
    - In the `useWalkthrough` callback, set `seenWalkthrough.current = true` only when `finished`. When `finished && gated`, continue to the pending action (`onOpenLibrary` or `openSignIn`). Clear `gated` on any close.
    - The `finish` button counts as finished.
    - Pass `skippable={!gated}`.
  - `SignIn.tsx`: `then` calls `openLibrary()` instead of `navigate('/docs')`.
- [ ] **Step 4:** Rerun. Expected: PASS.

### Task 4: Tutorial forms the one sample

**Files:**
- Create: `app/src/lib/tutorialSample.ts`, `app/src/lib/tutorialSample.test.ts`
- Modify: `app/src/components/walkthrough/SampleNote.tsx`, `app/src/screens/LibraryScreen.tsx`
- Test: `app/src/components/walkthrough/SampleNote.test.tsx`, `app/src/screens/LibraryScreen.test.tsx`

**Interfaces:**
- Consumes: `DocGrid` `sample` prop and `layoutId="tutorial-sample"` (Task 2), `tutorialAsset` (`app/src/components/tutorial/assets.ts`).
- Produces: `readSample(scope: string): Date | null`, `formSample(scope: string): Date`, `sampleDoc(at: Date): Doc`, and `READ_LINES: string[]`, all from `tutorialSample.ts`. `SamplePhase = 'drop' | 'arrive' | 'read' | 'filed' | 'open'`.

- [ ] **Step 1: Failing tests**:
  - `tutorialSample.test.ts`:
    - round trip `formSample('u1')` then `readSample('u1')` returns a Date, and `readSample('u2')` returns null;
    - a throwing `localStorage` (stub `getItem`/`setItem` to throw) makes `readSample` return null and `formSample` not throw;
    - `sampleDoc(at)` has `id: 'tutorial-sample'`, `docTypeUser: 'sticky_note'`, `title: 'Integral equation'`, `tags: ['math', 'calculus']`, `paper: { color: 'green', ruling: 'lined' }`, `pageCount: 1`, `updatedAt: at`, and a truthy `thumb`;
    - `READ_LINES` equals the spec's seven lines exactly.
  - `SampleNote.test.tsx`:
    - phase `read` renders all seven `READ_LINES` and "Read in cloud";
    - phase `filed` shows "Integral equation", `math`, `calculus` and "Filed on device";
    - the photo `img` uses the `sticky-note.jpg` asset (mock `tutorialAsset` as the existing tests do).
  - `LibraryScreen.test.tsx`:
    - "empty library before the tour: no Sample, shows the + line";
    - "closing the tour (Escape) forms the sample: one Sample card in the grid";
    - "finishing the tour forms it too";
    - "with real documents the sample never shows in the grid, even after the tour";
    - "docs going from 1 to 0 brings the sample back" (rerender);
    - "during the tour the Cards view shows even when List is saved", with `useLibraryView` stored as list;
    - "step 0 shows the dropping photo near +" (`data-testid="note-drop"`).

    Update the existing step-2-to-4 expectations to the new lines.
- [ ] **Step 2:** `cd app && npx vitest run src/lib/tutorialSample.test.ts src/components/walkthrough/SampleNote.test.tsx src/screens/LibraryScreen.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement**:
  - `tutorialSample.ts`: key `ksnap.sample.${scope}`, ISO string value, everything in try/catch. Add no other API.
  - `SampleNote.tsx`:
    - Rebuild around the photo. Phase `drop` renders a fixed-position `motion.img` (`data-testid="note-drop"`, 96px, 6px radius, 1px border). It measures `[data-walk="add"]` on mount, starts 140px above and right of it at rotate −8°, and animates to the button centre at scale 0.15 and opacity 0. It is `aria-hidden`.
    - Other phases render a square sticky card frame using the same classes as `DocCard`'s sticky face (border, offset edge, green tint `#e9ffe1`). Its photo is a `motion.img layoutId="tutorial-sample"`: `arrive` animates from `{ rotateX: 18, rotate: -6, scale: 0.9 }` to flat.
    - The read panel (`w-60 sm:w-72`) shows the skeleton in `arrive` and `READ_LINES` from `read` on.
    - Keep the reduced-motion end-state behaviour.
    - No pointer or hand graphic.
  - `LibraryScreen.tsx`:
    - Phase map: step 0 → `'drop'`, step 1 → `'arrive'`/`'read'`, 2 → `'filed'`, 3 → `'open'`.
    - Render `SampleNote` for `drop` outside the lifted stage. The stage stays as today for steps 1–3.
    - Hold `const [formed, setFormed] = useState(() => readSample(uid ?? 'local'))`. In the walkthrough close callback, `setFormed(formSample(uid ?? 'local'))` before `done.current?.()`.
    - Empty idle branch: `<DocGrid docs={[]} sample={formed ? sampleDoc(formed) : undefined} />` plus the existing line.
    - Force the Cards view while `walking`.
    - Wrap the screen in `<LayoutGroup>` and `<MotionConfig reducedMotion="user">`.
  - The `+` press (scale 0.92 → 1 after the drop) is optional: add it only if `PromptBar` can take it without a new prop. Otherwise leave it out (spec, "Left to the builder").
- [ ] **Step 4:** Rerun. Expected: PASS.
- [ ] **Step 5: UI pass:** `frontend-design:frontend-design` + `apple-design` against `DESIGN.md`. Check `/wireframes/library?state=empty&tour=1` at 1280px and 375px through all six steps:
  - the photo flies into `+` (on phones, into the bottom-docked bar);
  - the card lands and straightens;
  - the seven lines wrap with no horizontal scroll at 360px;
  - on close the card settles into the first grid slot;
  - with reduced motion emulated, each step shows its end state.

  Then run the dial check.

### Task 5: Verification (orchestrator)

- [ ] `cd app && npm test && npm run build && npm run lint`. Expected: all pass, no new lint warnings.
- [ ] Remove the temporary `app/card-check.html` and `app/src/card-check.tsx` if no task needed them, then rerun the focused card tests.
- [ ] `graphify update .` (new files: `useProximityTilt.ts`, `tutorialSample.ts`).
- [ ] Browser check on the local build:
  - signed in: reload → Open library → How it works has no Skip, Escape stays on Home, finishing opens the Library tutorial, the sample forms;
  - 3-column grid with tilt on non-sheets, a faint neutral light, and a flat touch emulation at 375px.
- [ ] `superpowers:requesting-code-review` + `ponytail-review` on the diff, then `superpowers:verification-before-completion`, then the PROGRESS end entry.
