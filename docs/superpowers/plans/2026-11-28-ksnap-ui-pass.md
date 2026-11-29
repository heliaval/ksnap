# kSnap UI pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give kSnap its own type (Optima page text, Satoshi UI), the K mark in the chrome, a one-handed phone layout, and Apple-guidelines fixes across every screen, light mode only.

**Architecture:** Token-level font swap in the single global stylesheet (`app/src/index.css`) plus a new `--font-page` token; touch sizes added to the existing `ui/button.tsx` variants with `pointer-coarse:`; phone bottom bars and tap-to-edit inside the existing screen and line components. The wireframe board renders the same screens, so it updates with no extra work.

**Tech Stack:** React 19 + TypeScript + Vite, Tailwind v4, shadcn (base-nova, `@base-ui/react`), Motion (`motion/react`), Phosphor icons, vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-28-ksnap-ui-pass-design.md`. Direction: `DESIGN.md` (read it; do not copy it).

## Global Constraints

- Every UI task: `frontend-design:frontend-design` + `apple-design` (principles and review only; DESIGN.md and the stack win), ends with the DESIGN.md dial check (VARIANCE 6, MOTION 4, DENSITY 5) and its section 6 anti-patterns.
- Colors only from DESIGN.md section 3. Light mode only. Radius 6px. No gradients, no shadows beyond popover default.
- No new CSS files, no CSS modules, no CSS-in-JS. Only `app/src/index.css` changes for fonts and tokens.
- shadcn components only via the shadcn MCP server (CLI fallback `npx shadcn@latest add`), never from memory. Motion is the only animation library; no new animation in this pass.
- No new npm dependency. `@fontsource-variable/geist` is removed in Task 2; `@fontsource-variable/geist-mono` stays.
- TDD (`superpowers:test-driven-development`) for logic: Task 5. Visual tasks are verified by running the app at 375 x 812 and 1280 x 800.
- User-facing copy goes through `no-ai-slop` once, finished. No em-dashes in UI strings.
- graphify-first reading (`graphify query "<question>"` before opening a non-exempt file). `graphify update .` at the end of any task that adds, removes or moves a file.
- Every task ends with: `cd app && npm test && npx tsc -b && npm run build` all clean. The orchestrator writes the PROGRESS.md entry after review; agents do not.
- Commits: Conventional Commits style as in `git log` (`feat:`, `fix:`, `docs:`), no AI co-author trailer, no AI attribution anywhere.
- Favicon and app icons are not touched. No deploy without the user asking.

## Review Focus

- A laptop user drags to select a line's text to copy it: the editor must not open (Task 5 test `does not open the editor when text inside the line is selected`).
- A tap on a rendered KaTeX formula inside a line opens the editor like plain text does (Task 5 test `opens the editor when the tap lands on rendered math`).
- The last library row or last line on a phone is not hidden under the fixed bottom bar (Task 6 visual check: scroll to bottom at 375 x 812, last row fully visible above the bar).
- Optima fails to load (slow network, blocked file): page text falls back to a readable sans, not Times (Task 2 check: devtools block `*.ttf`, lines render in the fallback chain).
- Print output keeps Optima and the printed/handwritten weight split, and the bottom bars never print (Task 6 extends `Document.print.test.tsx`: bottom bar has `print:hidden`; Task 2 visual print preview).

---

### Task 1: Font specimen, then STOP for the user's pick

Not repo code. The output is one self-contained HTML file in the orchestrator's scratchpad that the orchestrator publishes as a private Artifact for the user.

**Files:**
- Create: `<scratchpad>/specimen/specimen.html` (path given in the brief)
- Read: `C:\Users\Albert\Downloads\optima.zip`, the Satoshi download, `app/src/fixtures.ts` (real sample lines and docs)

- [ ] **Step 1:** Unzip `optima.zip` into a new empty folder under the scratchpad. Get Satoshi from the official fontshare.com download (`https://www.fontshare.com/fonts/satoshi`, "Download family"); unzip into its own empty folder; keep `Satoshi-Variable.woff2`. Do not use the fontke.com mirror file.
- [ ] **Step 2:** Write `specimen.html`: Optima (400, 500, 700) and Satoshi embedded as base64 `@font-face` data URIs; Mona Sans loaded from Google Fonts (`https://fonts.googleapis.com/css2?family=Mona+Sans:wght@200..900`). Tokens copied from DESIGN.md section 3 as `:root` variables; light only with explicit `body` background.
- [ ] **Step 3:** Two columns (stacked under 700 px), headed "Optima + Satoshi" and "Optima + Mona Sans". Each column shows, from fixture data: a header bar (text "kSnap" placeholder for the logo, "New document" button, "Sign out"), three library rows (Optima 500 title, sans metadata, Geist Mono page count), and one document page block with six lines mixing printed (Optima 400 muted) and handwritten (Optima 500 foreground), one line with inline math as plain text, the mono gutter labels, a "Read in cloud" label and "Fix LaTeX" / "Save line" buttons in the sans. Sizes and weights from the spec's proposed DESIGN.md section 4.
- [ ] **Step 4:** Open it in a browser at 1280 and 375 px, confirm all three families render (no fallback) and report the file path and size (must be under 16 MB).
- [ ] **Step 5 (orchestrator):** Publish the file as an Artifact (icon `type`), relay the link, and ask the user: Satoshi or Mona Sans. **Hard stop: Task 2 does not start until the user answers.** If the user picks Mona Sans, Task 2 uses Mona Sans in the Satoshi slot (official woff2 from `https://github.com/github/mona-sans/releases`).
- [ ] **Step 6 (orchestrator, inline):** Apply the spec's proposed DESIGN.md section 4 replacement and section 5 additions to `DESIGN.md`, with the picked sans name. This is a user-requested DESIGN.md update (small, inline).

### Task 2: Self-host fonts and swap the type tokens

**Files:**
- Create: `app/src/assets/fonts/` with `optima-400.ttf`, `optima-500.ttf`, `optima-700.ttf`, `optima-400-italic.ttf` (renamed copies of `OPTIMA.TTF`, `Optima Medium.ttf`, `OPTIMA_B.TTF`, `Optima_Italic.ttf`) and `satoshi-variable.woff2` (or `mona-sans-variable.woff2`)
- Modify: `app/src/index.css` (imports, `@theme inline`, `@font-face`)
- Modify: `app/package.json`, lockfile (remove `@fontsource-variable/geist` via `npm uninstall`)
- Modify: `app/src/components/LineView.tsx` (line text `<p>`), `app/src/components/PrintView.tsx` (title and lines), `app/src/screens/DocumentScreen.tsx` (title `Input`), `app/src/components/DocRow.tsx` (title span)

**Interfaces:**
- Produces: Tailwind utility `font-page` (from `--font-page` in `@theme inline`); `font-sans` now Satoshi; `font-mono` unchanged.

- [ ] **Step 1:** Copy the font files (Task 1 folders) into `app/src/assets/fonts/` with the names above. Convert TTF to woff2 only if a converter is already available without adding a dependency; else keep TTF.
- [ ] **Step 2:** In `index.css`: remove `@import "@fontsource-variable/geist";`; add `@font-face` blocks (`font-family: "kSnap Optima"` for 400/500/700/400 italic; `font-family: "Satoshi"` with `font-weight: 300 900`), relative `url("./assets/fonts/...")`, `font-display: swap`. Set `--font-sans: "Satoshi", ui-sans-serif, system-ui, sans-serif;` and add `--font-page: "kSnap Optima", Optima, Candara, "Segoe UI", sans-serif;` in `@theme inline`.
- [ ] **Step 3:** `npm uninstall @fontsource-variable/geist` in `app/`.
- [ ] **Step 4:** Apply `font-page` and the spec sizes and weights: LineView text `<p>` gets `font-page text-[1rem]` (printed `font-normal text-muted-foreground`, handwritten `font-medium text-foreground`, unchanged logic); PrintView `h1` `font-page text-[1.75rem] font-bold` and line `<p>` `font-page text-[1rem]` with the same printed/handwritten split; DocumentScreen title `Input` `font-page text-[1.75rem] md:text-[1.75rem] font-bold`; DocRow title `font-page font-medium`. Gutter labels, page numbers, editor textarea stay `font-mono`.
- [ ] **Step 5:** Run `cd app && npm test && npx tsc -b && npm run build`. Expected: all pass; `dist/assets` contains the hashed font files; no `geist-latin` (sans) file in `dist`.
- [ ] **Step 6:** `npm run dev`, open `/wireframes/board` at Both: lines in Optima, UI in Satoshi, mono labels unchanged. Block `*.ttf` in devtools and reload a document wireframe: lines fall back to a sans, not serif. Chrome print preview of a document: Optima title and lines, printed grey vs handwritten black.
- [ ] **Step 7:** Dial check + apple-design typography checks (text scales at 200% zoom). Commit `feat: Optima page text and Satoshi interface type`. `graphify update .`

### Task 3: Logo in sign-in and headers

**Files:**
- Create: `app/src/assets/brand/ksnap-mark.svg`, `app/src/assets/brand/ksnap-wordmark.svg` (copied from `C:\Users\Albert\AppData\Local\Temp\claude\b006212f6f6c7700\8bb31371-08b5-40dd-a173-ad823ae44942\scratchpad\brand\`, dark variants only)
- Modify: `app/src/components/AppHeader.tsx`, `app/src/screens/SignInScreen.tsx`
- Test: `app/src/pages/SignIn.test.tsx` (existing; update any query that finds the "kSnap" heading by text)

**Interfaces:**
- Consumes: nothing new. Produces: header link with accessible name `kSnap, Library`; sign-in `h1` with accessible name `kSnap`.

- [ ] **Step 1:** Copy the two SVGs; check they render on `--background` `#f3f3f1` (dark fill). Do not touch `index.html` icons or `app/public`.
- [ ] **Step 2:** AppHeader: replace the "kSnap" text link with `<Link to="/docs" aria-label="kSnap, Library">` containing the mark (`h-5`) and wordmark (`h-3`), both `<img alt="">`, `gap-2`, 44 px hit area on coarse pointers (`pointer-coarse:min-h-11`).
- [ ] **Step 3:** SignInScreen: `h1` contains the mark (`h-14`) above the wordmark (`h-5`) as `<img>`s, with `<span className="sr-only">kSnap</span>`; keep the sentence and button and the left-ruled block.
- [ ] **Step 4:** Run `cd app && npm test && npx tsc -b && npm run build`. Expected: pass (update SignIn/Library tests that queried the old text to use `getByRole('heading', { name: 'kSnap' })` / `getByRole('link', { name: 'kSnap, Library' })`).
- [ ] **Step 5:** Board at 375 and 1280: logo crisp, aligned to the header baseline, not crowding the back link. Dial check. Commit `feat: K mark and wordmark in sign-in and headers`. `graphify update .`

### Task 4: 44 px touch targets on coarse pointers

**Files:**
- Modify: `app/src/components/ui/button.tsx` (size variants), `app/src/components/AppHeader.tsx` (back link), `app/src/components/PageBlock.tsx` ("Show photo" button)

- [ ] **Step 1:** In `buttonVariants` sizes add `pointer-coarse:h-11` to `default`, `xs`, `sm`, `lg` (keep desktop heights) and `pointer-coarse:size-11` to `icon`, `icon-xs`, `icon-sm`, `icon-lg`.
- [ ] **Step 2:** AppHeader back link: add `pointer-coarse:min-h-11 pointer-coarse:px-2` and `-mx-2`-style offset so its look is unchanged on desktop.
- [ ] **Step 3:** Run `cd app && npm test && npx tsc -b && npm run build`. Expected: pass.
- [ ] **Step 4:** At 375 x 812 with touch emulation (mobile preset), measure in devtools: every button and the back link at least 44 px tall (icons 44 x 44); at 1280 desktop, sizes unchanged. Commit `fix: 44 px tap targets on touch screens`.

### Task 5: Tap a line to edit it (TDD)

**Files:**
- Modify: `app/src/components/LineView.tsx`
- Test: `app/src/components/LineView.test.tsx`

**Interfaces:**
- Produces: `LineView` opens its editor on `click` of the line text unless `window.getSelection()` holds a non-collapsed range whose text lies inside that line. Props unchanged.

- [ ] **Step 1: Write the failing tests** in `LineView.test.tsx`:
  - `opens the editor when the line text is clicked`: render a done line `{ label: '15', text: 'the saturated molecule', kind: 'handwritten' }`, `fireEvent.click(screen.getByText('the saturated molecule'))`, expect `screen.getByRole('textbox', { name: 'Edit line 15' })`.
  - `does not open the editor when text inside the line is selected`: select the text node with `document.createRange()` + `window.getSelection().addRange()`, click, expect `queryByRole('textbox')` to be null.
  - `opens the editor when the tap lands on rendered math`: line text `'f(x) = $x^2$'`, click the element with class `katex`, expect the textbox.
- [ ] **Step 2:** Run `cd app && npx vitest run src/components/LineView.test.tsx`. Expected: the three new tests FAIL (no click handler yet).
- [ ] **Step 3:** In LineView: replace `onDoubleClick` on the text `<p>` with an `onClick` that returns early when the selection is non-collapsed and `p.contains(selection.anchorNode)`, else `setEditing(true)`; add `cursor-text`. Pencil button: `[@media(hover:none)]:opacity-100` so it is always visible on touch.
- [ ] **Step 4:** Run `cd app && npm test`. Expected: all pass, including existing LineView tests.
- [ ] **Step 5:** `npx tsc -b && npm run build` clean. On the board at 375 (mobile preset): tap a line opens the editor; at 1280: drag-select a line's text, editor stays closed. Commit `feat: tap a line to edit it`.

### Task 6: Phone bottom action bars

**Files:**
- Modify: `app/src/screens/LibraryScreen.tsx`, `app/src/screens/DocumentScreen.tsx`, `app/src/components/AddPage.tsx` (optional `variant` prop), `app/index.html` (viewport meta only)
- Test: `app/src/pages/Document.print.test.tsx` (bar is hidden in print), `app/src/pages/Library.test.tsx` / `Document.test.tsx` (update queries if a button now appears twice)

**Interfaces:**
- Consumes: `AddPage` (`mode`, `onFile`, `onReject`, `className`), `Button`. No new component.

- [ ] **Step 1:** `index.html` viewport: `width=device-width, initial-scale=1.0, viewport-fit=cover`.
- [ ] **Step 2:** LibraryScreen: header `newButton` gets `hidden md:inline-flex`; add, when `docs.length > 0`, a `div` `fixed inset-x-0 bottom-0 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden print:hidden` holding a full-width `New document` button (`h-12 w-full`); `main` gets `pb-28 md:pb-0`. The empty state keeps its inline button.
- [ ] **Step 3:** DocumentScreen: header Preview/Export get `hidden md:inline-flex`; remove the `AddPage` tile from the phone thumbnail `nav`; add the same bottom bar (`data-print="hide"`, `md:hidden print:hidden`) with `<AddPage mode="camera" className="h-12 flex-1" />` styled primary (pass `variant` through if `AddPage` needs it: add an optional `variant?: 'default' | 'outline'` prop defaulting to `'outline'`) and an outline `Export` button calling `window.print()`. Root keeps `pb-24`, raise to `pb-28` below md.
- [ ] **Step 4:** Extend `Document.print.test.tsx`: the phone bar element carries `print:hidden` and `data-print="hide"`. Update any test that now finds two "New document" or "Export" buttons to pick by container. Run `cd app && npm test && npx tsc -b && npm run build`. Expected: pass.
- [ ] **Step 5:** Board at 375 x 812 (mobile preset): bar sits at the bottom, last library row and last line scroll fully above it, Add page opens the file/camera picker; at 1280 nothing changed. Chrome print preview: no bar. Copy check with `no-ai-slop` for any new string. Dial check. Commit `feat: phone bottom action bars`.

### Task 7: Apple-guidelines review pass across every screen

**Files:** whatever the checklist flags, limited to `app/src/screens/*`, `app/src/components/*` (not `ui/` beyond Task 4), `app/src/index.css` tokens only if a contrast pair fails (colors come from DESIGN.md; flag, do not invent).

- [ ] **Step 1:** Run the apple-design review checklist on the board states at 375 x 812 and 1280 x 800: Sign in; Library empty, list, searching, results, none, grouping suggestion; Document reading, done, error, stuck, editing, fix, device download; print preview. Skip its dark-mode and system-font items (DESIGN.md wins).
- [ ] **Step 2:** Write the findings list into the report (screen, issue, fix) before changing anything.
- [ ] **Step 3:** Fix each finding with the smallest edit: focus rings visible on every interactive element, text usable at 200% browser zoom without horizontal scroll at 375, AA contrast on every text pair, reduced motion honored, labels on icon-only buttons.
- [ ] **Step 4:** Run `cd app && npm test && npx tsc -b && npm run build`. Expected: pass.
- [ ] **Step 5:** DESIGN.md dial check and anti-slop list on the whole app; `no-ai-slop` on any changed UI string. Commit `fix: Apple guidelines review fixes`.

### Task 8: Final review

- [ ] **Step 1 (orchestrator):** `superpowers:requesting-code-review` on the branch diff since the commit before Task 2, with a code-reviewer agent (`model: "sonnet"`) that also repeats the DESIGN.md dial check and the board check at both sizes.
- [ ] **Step 2:** `ponytail-review` on the same diff.
- [ ] **Step 3:** Findings handled through `superpowers:receiving-code-review`; fixes dispatched to an execution-tier agent, then `cd app && npm test && npx tsc -b && npm run build` clean.
- [ ] **Step 4 (orchestrator):** `superpowers:verification-before-completion`; PROGRESS.md end entry.

### Task 9: Deploy (USER-TRIGGERED ONLY)

Runs only when the user asks to deploy.

- [ ] **Step 1:** `cd app && npm run build`; check `dist` has no fixtures and no debug token (as in earlier deploys).
- [ ] **Step 2:** From the repo root: `npx --yes firebase-tools deploy --only hosting,firestore:rules --project ksnap-29e78 --non-interactive`.
- [ ] **Step 3:** Open https://ksnap-29e78.web.app on the laptop and phone (registered debug tokens): fonts and logo load, bottom bars on the phone, tap-to-edit works. PROGRESS.md entry.
