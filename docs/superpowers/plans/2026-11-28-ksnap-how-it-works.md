# kSnap "How it works" Walkthrough Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The hero's "How it works" button opens a guided walkthrough of the three-step panel: everything but the active step cell is blurred, and that step's longer explanation types out once under it.

**Architecture:** Walkthrough state (`walk: number | null`) lives in `HomeScreen`. A fixed full-screen overlay (`fixed inset-0 z-40`, backdrop blur + slight dim) is rendered in `HomeScreen` as a sibling of `home-content`, outside it. While walking, the whole `ol#steps` gets `relative z-50` so it sits above the overlay; the inactive `li` cells get a CSS `blur` filter and lower opacity, and the active `li` stays sharp. Caption and controls render inside the active `li`. A one-shot `Typewriter` component reveals the caption text.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn `Button`, Vitest + Testing Library. No Motion needed (Tailwind transitions and `starting:` cover the fades). No new dependency.

**Spec:** No separate spec file. The design decisions come from the orchestrator's brief and are recorded under Global Constraints. Visual direction: `C:\Users\Albert\3D Objects\firebase\DESIGN.md` (the orchestrator updates it inline before Task 1: home page content gains the walkthrough; the motion note covers the typewriter and blur overlay, home page only).

## Why this stacking works (read before Task 2)

- `ol#steps` has `backdrop-blur-md`, which makes it a stacking context. A `z-index` on a single `li` is trapped inside the `ol` and cannot rise above an overlay outside it. So lift the whole `ol`, never just one `li`.
- `home-content` and the root `min-h-svh` div have no position, z-index, filter or transform, so they create no stacking context. `ol.relative.z-50` therefore competes in the root context with the overlay's `z-40` and wins. Do not add `relative`, `z-*`, `transform`, `filter` or `opacity < 1` to `home-content` or the root div. That would trap the `ol` under the overlay. Task 2 has a test that guards the class names.
- The overlay must render outside `home-content`. When `inert` or a filter lands on `home-content`, the overlay must not be affected.
- The slats canvas (`home-grid`, `fixed -z-10`) is painted under the overlay, so it gets blurred too.

## Global Constraints

- Explanations (verbatim, no em-dashes), added as a `more` field on each entry of the `steps` array in `HomeScreen.tsx`:
  1 Snap: `Open kSnap on your phone and photograph a page. Homework, a receipt, a sticky note: anything on paper.`
  2 Read: `The photo goes to Gemini in the cloud, which reads handwriting, cursive and math and sends back the text.`
  3 Finish: `Back on your laptop, Gemini Nano runs on your device. It names the document, files it, groups related pages and repairs broken math. Then you edit, print or save a PDF.`
- The existing short `text` of each step stays exactly as it is in the current file. Another agent shortens the panel first, so read the current `HomeScreen.tsx` before editing and do not revert its changes.
- Typing speed is 25 ms per character. Text types once, with no loop and no deleting. A blinking cursor shows while typing. Auto-advance runs 1500 ms after typing finishes. Step 3 does not advance and shows Done.
- Reduced motion (`(prefers-reduced-motion: reduce)` via the existing `matches` helper): full text appears at once, there is no auto-advance, blur transitions are instant (`motion-safe:` on every transition), and `scrollIntoView` uses `behavior: 'auto'`.
- Controls are real `<button>`s via shadcn `Button`: Back (disabled at step 1), Next (label `Done` at step 3), Close (`aria-label="Close walkthrough"`). Touch targets are at least 44 px (`pointer-coarse:min-h-11 pointer-coarse:min-w-11`, as the header button does). Escape closes. ArrowRight/ArrowLeft step (clamped, never close). Clicking the overlay closes.
- Focus moves to Next on open and returns to the "How it works" button on close.
- Screen readers: the caption is `role="status" aria-live="polite"` and contains the full text in an `sr-only` span from the first render. The typed text and the cursor are `aria-hidden`.
- While walking, `header`, the hero block and the phone bottom bar get `inert`, and the bottom bar is also `hidden`. That way it never covers the caption, and there is no geometry math. `home-content` keeps its existing `inert={open}` for the sign-in card unchanged. The two compose because the sign-in card cannot open while the overlay covers the page.
- The active `li` gets `scrollIntoView({ block: 'center', behavior })` on every step change.
- Colors come only from DESIGN.md tokens (Tailwind theme classes). No CSS files, no hex values in classes, no new dependency, no Motion unless Task 3 shows a clear need.
- Every task ends with: `cd app && npm test && npx tsc -b && npm run build && npm run lint`. All four must pass.
- Commits use Conventional Commits with no AI attribution (no Co-Authored-By, no "Generated with"). Agents do not write `PROGRESS.md`; the orchestrator does.
- Read with graphify first (`graphify query "..."`) before opening any non-exempt file.

## Review Focus

1. Clicking "How it works" twice fast, or pressing Next while text is still typing: the step changes, the old timers die, and onDone fires only for the new text (no skipped steps from a stale 1500 ms timer). Test in Task 2.
2. Closing mid-typing, or unmounting the page: no timer fires after close (no setState-after-unmount, no ghost advance). Test in Task 2.
3. Next pressed during the 1500 ms auto-advance wait: exactly one advance, not two. Test in Task 2.
4. Opening the walkthrough from the keyboard: after Close, Escape, overlay click or Done, focus is on "How it works" and the page is not inert (the header Sign in button can be clicked). Test in Task 2.
5. Phone width: the caption and controls of step 3 are not hidden behind the bottom bar or off-screen. Verified visually in Task 3 at 375 px.

---

### Task 1: One-shot Typewriter (logic, TDD)

**Files:**
- Create: `app/src/components/Typewriter.tsx`
- Test: `app/src/components/Typewriter.test.tsx`

**Interfaces:**
- Produces: `export default function Typewriter({ text, speed = 25, onDone, instant = false }: { text: string; speed?: number; onDone?: () => void; instant?: boolean })`. It renders inline content:
  - an `sr-only` span with the full `text`;
  - an `aria-hidden` wrapper that is a one-cell CSS grid: an `invisible` full copy of `text` reserves the final height (no layout jump), and in the same grid cell sit the typed prefix and the cursor span (`data-testid="typewriter-cursor"`, present only while typing, blinking via Tailwind `motion-safe:animate-pulse` or a similar existing utility).

  `onDone` is held in a ref, so a new callback identity does not restart typing. It is called exactly once per `text` value, and immediately when `instant` is set. Timers are cleared on unmount and when `text` changes, and typing restarts from zero on a new `text`.

- [ ] **Step 1: Write the failing tests** (`vi.useFakeTimers()`):
  - `reveals the text once`: render `text="abc"`. The visible typed span (query inside the aria-hidden wrapper, excluding the invisible copy, by a `data-testid="typewriter-typed"` span) is `''`. After `advanceTimersByTime(25)` it is `'a'`. After 75 ms in total it is `'abc'` and the cursor is gone. After another 1000 ms it is still `'abc'`.
  - `calls onDone once`: `onDone` spy, advance 1000 ms, `toHaveBeenCalledTimes(1)`. Rerender with a new inline `onDone` arrow for the same text: still once in total.
  - `restarts on new text`: after `'abc'` is done, rerender `text="xy"`. The typed span is `''`, then `'xy'` after 50 ms, and `onDone` has been called twice in total.
  - `clears timers on unmount`: unmount mid-typing, then `vi.getTimerCount()` is `0` and `onDone` was not called.
  - `instant`: `instant` shows `'abc'` immediately with no cursor, and `onDone` is called once with no timers advanced.
  - `full text for screen readers from the start`: the `sr-only` span has `'abc'` at time 0.
- [ ] **Step 2: Run** `cd app && npx vitest run src/components/Typewriter.test.tsx`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** with one `useEffect` keyed on `[text, speed, instant]`, a chained `setTimeout` (or one `setInterval`) whose id lives in the effect closure and is cleared in the cleanup.
- [ ] **Step 4: Run** the same command. Expected: PASS. Then run the full task-end command from Global Constraints.
- [ ] **Step 5: Commit** `feat: one-shot typewriter component`.

### Task 2: Walkthrough behavior in HomeScreen (logic, TDD; baseline classes only)

**Files:**
- Modify: `app/src/screens/HomeScreen.tsx` (the `steps` array, the `toSteps` handler, the `ol#steps`/`li` markup, header, hero block, bottom bar; a new overlay sibling after `home-content`, before `SignInDialog`)
- Modify: `app/src/screens/HomeScreen.test.tsx`

**Interfaces:**
- Consumes: `Typewriter` from Task 1 (`text`, `onDone`, `instant`).
- Produces (Task 3 tunes these classes and never changes the behavior):
  - Each `li` has `data-active="true" | "false"` while walking, and no attribute when closed.
  - Overlay `div` with `data-testid="walkthrough-overlay"`, `aria-hidden`, `onClick` close.
  - Caption `div` with `role="status"`, `aria-live="polite"`, holding `<Typewriter>`, then a control row (Back, Next/Done, Close) inside the active `li`.
  - `ol` gets `relative z-50` only while walking.

  State: `const [walk, setWalk] = useState<number | null>(null)`. A trigger ref goes on "How it works" and a next ref on Next. The 1500 ms auto-advance timer is a `useEffect` keyed on `[walk, typed]`, where `typed` is a boolean reset on each step. It is cleared in the cleanup and skipped when reduced motion is on or at step 3. One `useEffect` adds the window `keydown` listener only while `walk !== null`. A `useEffect` on `walk` calls `scrollIntoView` on the active `li` and focuses Next when the walkthrough opens. On close, focus goes to the trigger.

- [ ] **Step 1: Replace the existing "How it works" scrollIntoView test.** It currently spies `scrollIntoView` on `#steps`. Instead, stub `Element.prototype.scrollIntoView = vi.fn()` in `beforeEach`. Assert that clicking "How it works" makes the first `li` `data-active="true"`, and that `scrollIntoView` was called on that `li` with `{ block: 'center', behavior: 'smooth' }` (`'auto'` under the reduced-motion `matchMedia` mock).
- [ ] **Step 2: Write the new failing tests** (fake timers; existing MicroSlats and matchMedia mocks):
  - `opens with step 1 typing`: the status region contains the full Snap explanation at once (sr-only), and the typed span starts empty. Only `li[0]` has `data-active="true"`, the other two `"false"`. The overlay is present. Next has focus.
  - `auto-advances after typing`: advance the time to type the text plus 1500 ms, and step 2 becomes active. Advance just short of 1500 ms after typing, and it is still step 1.
  - `Next during the wait advances once`: finish typing, click Next, advance 1500 ms. The active step is 2 (index 1), not 3.
  - `Next mid-typing`: click Next while typing. Step 2 is active, and advancing step 1's remaining time does not skip to step 3.
  - `step 3 stops`: reach step 3. The button reads `Done`, and advancing 10 s keeps step 3. Clicking Done closes.
  - `Back, arrows and clamping`: Back is disabled at step 1. ArrowRight goes to 2, ArrowLeft goes to 1, ArrowLeft at 1 stays at 1, and ArrowRight at 3 stays open at 3.
  - `closes and restores`: separate cases for Escape, Close, overlay click and Done. Each removes the overlay and all `data-active` attributes, puts focus on "How it works", leaves `home-content` and the header not inert, and lets the header Sign in button open the sign-in dialog afterwards.
  - `close stops timers`: close mid-typing, advance 10 s, and nothing reopens. `vi.getTimerCount()` is `0`.
  - `inert while walking`: `header`, the hero block and the bottom bar have the `inert` attribute while walking and lose it on close. `home-content` is not inert while walking.
  - `reduced motion`: with the reduced-motion mock, the typed text is complete immediately and advancing 10 s stays at step 1. Next still advances.
  - `stacking guard`: while walking, `ol#steps` has classes `relative` and `z-50`, and the overlay is not a descendant of `home-content`. `home-content`'s className contains none of `relative`, `z-`, `transform`, `filter`.
- [ ] **Step 3: Run** `cd app && npx vitest run src/screens/HomeScreen.test.tsx`. Expected: the new tests FAIL.
- [ ] **Step 4: Implement** the state, effects and markup above, with baseline classes:
  - overlay: `fixed inset-0 z-40 bg-foreground/10 backdrop-blur-sm`;
  - inactive `li`: `blur-[2px] opacity-50 motion-safe:transition-[filter,opacity]`;
  - active `li`: no filter.

  Add the three `more` strings verbatim. Pass `instant={reducedMotion}` to `Typewriter`.
- [ ] **Step 5: Run** the same command, expect PASS, then the full task-end command.
- [ ] **Step 6: Commit** `feat: guided how-it-works walkthrough on the home page`.

### Task 3: Visual tuning (visual, verified by running the app, no TDD)

**Files:**
- Modify: `app/src/screens/HomeScreen.tsx` (classes only)
- Modify: `app/src/components/Typewriter.tsx` (cursor classes only)

Tune classes only, never behavior. Task 2's tests must stay green unchanged.

**Interfaces:**
- Consumes: the markup and `data-*` hooks from Task 2.

Skills: `frontend-design:frontend-design` and `apple-design`, following `C:\Users\Albert\3D Objects\firebase\DESIGN.md`. Run `no-ai-slop` only on wording, never on facts. The explanation strings are fixed, so normally there is nothing to change.

- [ ] **Step 1: Run the app** (`cd app && npm run dev`) and open the walkthrough at 375, 768, 1280 and 1440 px wide, in light mode (and dark mode, if DESIGN.md defines it).
- [ ] **Step 2: Tune and check each of these:**
  - blur strength and dim of the overlay (slats visibly soft, page still recognizable);
  - inactive-cell blur and opacity versus the sharp active cell;
  - the lifted panel reads as raised (a border or shadow token from DESIGN.md, no stock shadcn shadow);
  - the caption is Optima (`font-page`) at 1rem on a frosted-card look or a solid near-white chip token, so it reads clearly over the blur (WCAG AA 4.5:1);
  - cursor weight and blink;
  - the overlay fades in with `motion-safe:transition-opacity starting:opacity-0` (Tailwind v4), instant under reduced motion;
  - no layout jump when the caption appears (the reserved height from Typewriter works; the panel does not shift neighbors more than the caption block itself);
  - at 375 px: the bottom bar is hidden while walking, and step 3's caption and controls are fully visible after `scrollIntoView`;
  - focus rings visible on Back, Next and Close;
  - 44 px targets on touch.
- [ ] **Step 3: Dial check against DESIGN.md.** MOTION_INTENSITY 4: the typewriter and overlay fade are the only extra home-page motion. Then the anti-slop list (no gradients, no glow, no default shadcn shadow), then the apple-design review checklist. Fix every mismatch.
- [ ] **Step 4: Run** the full task-end command and expect all four to pass.
- [ ] **Step 5: Commit** `style: tune how-it-works walkthrough visuals`.

After Task 3, the orchestrator runs the whole-branch review (`superpowers:requesting-code-review` + `ponytail-review`) and the final `superpowers:verification-before-completion`. It deploys only when the user asks.
