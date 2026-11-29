# kSnap Home Slats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the home page as one centered column (headline, sentence, Get started + quiet How it works, three steps) over a React Bits MicroSlats background, replacing CursorGrid and removing the before-and-after sample.

**Architecture:** `HomeScreen.tsx` keeps its header, copy, SignInDialog state and `inert` handling; the CursorGrid wrapper becomes a MicroSlats wrapper with the same `data-testid="home-grid"`, `pointer-events-none`, `aria-hidden`. The sample panel is deleted, not hidden. MicroSlats is a vendor file installed from the shadcn registry; tests mock it like they mock CursorGrid today.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn, React Bits MicroSlats (`ogl`, WebGL2), Vitest + Testing Library.

**Spec:** No separate spec; the user's decisions are recorded in `DESIGN.md` (sections 1, 2, 5, 6: home content, `MOTION_INTENSITY`, the MicroSlats background line, anti-patterns). Read those sections before starting. Prior home work: `docs/superpowers/plans/2026-11-28-ksnap-home-signin.md`.

## Global Constraints

- All commands run in `app/`. Every task ends green on: `npm test && npx tsc -b && npm run build && npm run lint`.
- Before reading any non-exempt source file, run `graphify query "<question>"` from the repo root (AGENTS.md point 8). Run `graphify update .` at the end of Task 1 (files added and removed).
- One new dependency only: `ogl`, approved by the user. Any other dependency the install pulls in: stop and report.
- Install from the registry, never from memory: `npx shadcn@latest view @react-bits/MicroSlats-TS-TW`, then `npx shadcn@latest add @react-bits/MicroSlats-TS-TW` (MCP server preferred if connected). Keep the `@react-bits` entry in `app/components.json`. If no TS-TW entry exists, port the registry's JS+CSS variant into one `app/src/components/MicroSlats.tsx` using Tailwind classes; no CSS file. The only stylesheet is `app/src/index.css`.
- Copy unchanged: headline "Paper pages, typed up."; sentence "Photograph a paper page on your phone. The text appears on your laptop, ready to edit and save as a PDF."; existing button, step and label copy. No eyebrow or label above the headline. No em-dashes in UI strings. No new copy, so no `no-ai-slop` pass is needed unless a string changes.
- Colors only from DESIGN.md: slats `#d6e6c3`, glints toward `#e9ffe1`, `backgroundColor="transparent"`. No gradients, glows, or added sections.
- `frontend-design:frontend-design` and `apple-design` apply to Tasks 1 and 2.
- Commits: Conventional Commits, no AI co-author trailer or attribution. Agents do NOT write `PROGRESS.md`; the orchestrator does.

## Review Focus

1. No WebGL2 (old browser, jsdom) → page renders fully, background is simply empty. Test in Task 1: `renders without the background` (MicroSlats mocked to return null).
2. Card open → background and page content are inert, the card is usable. Keep the existing `inert` test green in Task 1.
3. Reduced motion or coarse pointer → slats static, no pointer tracking. Checked in Task 2 with DevTools emulation (the component handles it; the wrapper must not override it).
4. Headline over the brightest glint → still readable (≥ 4.5:1 for ink `#1b2117`). Checked in Task 2 with a pixel sample of the brightest area behind the headline.
5. Tab hidden or hero scrolled offscreen → render loop paused, no runaway GPU. Checked in Task 2 (Performance panel or rAF count); if the vendor file does not pause, set `paused` from an IntersectionObserver + `visibilitychange` in `HomeScreen.tsx`.

---

### Task 1: Install MicroSlats and rebuild HomeScreen (TDD for structure)

**Files:**
- Create: `app/src/components/MicroSlats.tsx` (registry install)
- Modify: `app/src/screens/HomeScreen.tsx`, `app/src/screens/HomeScreen.test.tsx`, `app/src/pages/SignIn.test.tsx` (mock path `CursorGrid` → `MicroSlats`), `app/package.json` + lockfile (`ogl`)
- Delete: `app/src/components/CursorGrid.tsx`, only after `graphify query "who imports CursorGrid"` and a grep show no importer besides HomeScreen and its tests (wireframes in `app/src/App.tsx` WireHome and Index/Board render HomeScreen, so they follow automatically; fix any direct import)

**Interfaces:**
- Produces: `HomeScreen` with the same props as today; background wrapper `data-testid="home-grid"` kept so tests and wireframes need no rename.

- [ ] **Step 1: Update tests first.** In `HomeScreen.test.tsx`: mock `@/components/MicroSlats` to render `null`; keep tests for h1 name, both Get started buttons opening the card, `home-grid` wrapper `pointer-events-none` + `aria-hidden`, content `inert` while the card is open. Add `does not render the sample` (no worksheet image: `queryByRole('img', { name: /worksheet/i })` is null, and no sample-lines panel test id/text from the old panel), `has no eyebrow above the headline` (the h1 is the first text element in the hero column), `How it works scrolls to the steps` (button/link targets the steps section id). Update `SignIn.test.tsx` mock path.
- [ ] **Step 2: Run** `npm test` → new tests fail (sample still present, mock path missing).
- [ ] **Step 3: Install** MicroSlats per Global Constraints; confirm `ogl` is the only added dependency.
- [ ] **Step 4: Rebuild `HomeScreen.tsx`.** Delete the sample panel and its assets import (delete the worksheet image file only if nothing else uses it). One centered column: header unchanged; headline, sentence, then a row with Get started (filled primary) and How it works (quiet outlined/ghost secondary, smooth scroll to steps, instant under reduced motion); the three steps below. Phone: Get started stays in the fixed bottom bar. Background: `<div data-testid="home-grid" aria-hidden className="pointer-events-none absolute inset-0 ...">` containing `<MicroSlats preset="swell" color="#d6e6c3" glintColor="#e9ffe1" backgroundColor="transparent" />`, starting values only; Task 2 tunes them.
- [ ] **Step 5: Run** the full task command → all green. `graphify update .`
- [ ] **Step 6: Commit** `feat: home page on micro slats, no sample page`.

### Task 2: Visual tuning at five sizes, dial check (visual, verified by running the app)

**Files:** Modify `app/src/screens/HomeScreen.tsx` only (prop values, layout classes). Vendor file untouched unless a pause fix needs it (Review Focus 5).

- [ ] **Step 1: Run the app** (`npm run dev`, or the `.claude/launch.json` config) and screenshot `/` at 375, 768, 1024, 1280, 1440 wide, pointer still and pointer moving over the hero.
- [ ] **Step 2: Tune props by looking**, not by guessing: `slatWidth`, `slatHeight`, `gap`, `scale`, `contrast`, `glint`, `fog`, `perspective`, `speed`, `cursorStrength`, `cursorSize`, keeping `color`/`glintColor` as set. Target: calm, fine texture that reads as designed paper, not a demo; motion slow enough to ignore while reading. If the headline area gets busy, lower `glint`/`contrast` or raise `fog` first; a flat (non-gradient) paper-colored backing behind the text column is the last resort.
- [ ] **Step 3: Contrast check.** Sample the brightest pixel behind the headline and sentence while a glint passes; ink `#1b2117` must be ≥ 4.5:1 against it. Fix by props, never by changing colors.
- [ ] **Step 4: Behavior checks.** DevTools: emulate `prefers-reduced-motion: reduce` and a touch device → static slats, no pointer response. Hide the tab / scroll the hero away → render loop paused (Review Focus 5). Check DPR is capped (the component's pixel budget) and no console errors.
- [ ] **Step 5: Dial check** against DESIGN.md dials and anti-patterns (no eyebrow, no sample, no added sections, no gradients, centered column only on home). `apple-design` checklist: 44px targets, focus rings visible over slats, text scaling.
- [ ] **Step 6: Run** the full task command → green. **Commit** `fix: tune home slat background`.

### Task 3: Final review (orchestrator-run)

- [ ] `superpowers:requesting-code-review` and `ponytail-review` on the branch diff for Tasks 1-2 (reviewer repeats the dial check); fix findings via `superpowers:receiving-code-review`.
- [ ] `superpowers:verification-before-completion`: full task command green, screenshots at the five sizes reviewed.
- [ ] Deploy only when the user asks.
