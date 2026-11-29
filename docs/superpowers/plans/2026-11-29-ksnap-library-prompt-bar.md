# kSnap Library Prompt Bar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Library search row with a centered, slim prompt bar (auto-growing textarea, round send button, quiet "Gemini Nano" indicator) that runs the existing library search unchanged.

**Architecture:** A new `app/src/components/PromptBar.tsx` replaces `app/src/components/SearchBar.tsx` (deleted; LibraryScreen is its only caller). `LibraryScreen` keeps all search state and texts and only swaps the component, the layout around it and one new optional prop `onDevice`. `pages/Library.tsx` passes its existing `nanoOn` as `onDevice`. Auto-grow uses native CSS `field-sizing: content` (Tailwind `field-sizing-content`) capped by `max-h`, no JS measuring.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn (base-nova), Phosphor icons, Vitest + Testing Library.

**Spec:** none separate; the orchestrator's decisions in the dispatch brief plus `DESIGN.md` (Library content, section 5) are the spec. Design: `C:\Users\Albert\3D Objects\firebase\DESIGN.md`.

## Orchestrator step before Task 1 (inline, not an agent task)

- [ ] Update `DESIGN.md`: Library content says the top of the Library is a centered prompt bar that runs the search; section 5 records the 16px radius (`rounded-2xl`) exception for the prompt bar, like the home page buttons, and "no gradients, no shadow". Write the PROGRESS.md line for it.

## Global Constraints

- No new dependency. Icons: `@phosphor-icons/react` only (`ArrowUpIcon`, `XIcon`). No Hugeicons, no pasted React Bits code, no CSS file.
- Out of scope: model picker, effort slider, sparks, @ sources, / commands, attachments, dictation, arrow-to-square morph, Motion on the bar.
- Texts unchanged except the placeholder: `Ask your documents, like "receipts from last week over $30"`. No em-dashes in any copy.
- Accessible names kept so existing tests and screen readers keep working: textarea `aria-label="Find a document"`, send button accessible name `Search`, clear button text `Clear`.
- Bar: max width 640px (`max-w-[640px]`), `rounded-2xl`, `bg-card`, 1px `border-border`, no shadow, no gradient, focus ring from the global rule (`focus-within` on the field wrapper). Send button 44px (`size-11`), `rounded-full`, primary when armed, muted/disabled when empty or busy.
- Coarse pointers: textarea font at least 16px (`pointer-coarse:text-base`); all controls 44px+.
- Colors only from DESIGN.md tokens (palette #92). Satoshi UI type.
- Every task ends with: `cd app && npm test && npx tsc -b && npm run build && npm run lint` (all pass).
- graphify-first reading: `graphify query "<question>"` before opening any source file not named in this plan.
- Commits: Conventional Commits, no AI attribution, no Co-Authored-By trailer. Agents do not write PROGRESS.md; the orchestrator does.
- `no-ai-slop` pass on the one new piece of user-facing copy (placeholder) and the Nano label.

## Review Focus

- Clear while a search is still running: the "latest search wins" logic must still drop the stale result (existing test in `Library.test.tsx` "the latest search wins" covers it; must stay green unchanged).
- Whitespace-only input: Enter and the send button do nothing (Task 1 test).
- IME composition (Japanese/Chinese input): Enter that confirms a composition must not submit (`e.nativeEvent.isComposing` guard; Task 1 test).
- Long pasted text: the bar grows to 4 lines then scrolls inside, never pushes the list off screen (visual, Task 2).
- Nano off or unavailable: no "Gemini Nano" label is shown; search still runs and the results line still says "Searched in the cloud" (Task 1 test).

---

### Task 1: PromptBar component (TDD) and LibraryScreen integration

**Files:**
- Create: `app/src/components/PromptBar.tsx`
- Create: `app/src/components/PromptBar.test.tsx`
- Delete: `app/src/components/SearchBar.tsx`
- Modify: `app/src/screens/LibraryScreen.tsx` (import, props, lines 97-111 layout)
- Modify: `app/src/pages/Library.tsx` (pass `onDevice={nanoOn}` at the `<LibraryScreen` call, ~line 66)
- Check (expect no edits): `app/src/pages/Library.test.tsx` (uses `getByLabelText('Find a document')`, button names `Search` and `Clear`), `app/src/wireframes/Board.test.tsx`, `app/src/wireframes/Index.test.tsx`. Run `graphify query "tests that query the Library search field or Search button"` first; edit a test only if it fails because of the component swap, never to weaken an assertion.

**Interfaces:**
- Produces: `export default function PromptBar(props: { value: string; busy?: boolean; onDevice?: boolean; onSearch: (q: string) => void; onClear: () => void }): JSX.Element`
  - Same `value`/`onSearch`/`onClear` contract as `SearchBar`: internal `text` state seeded from `value`; the parent keeps remounting it with `key` as today.
- Produces: `LibraryScreen` gains optional prop `onDevice?: boolean` (default `true`, so wireframes show the label).

**Behavior (PromptBar):**
- `<form role="search">` wrapping a `<textarea rows={1}>` and the buttons. Submit = trimmed non-empty text and not busy, calls `onSearch(trimmed)`.
- Enter submits (via `form.requestSubmit()`), Shift+Enter inserts a newline, Enter during IME composition does nothing.
- Send button: `type="submit"`, `aria-label="Search"`, `ArrowUpIcon`, disabled when trimmed text is empty or `busy`; when `busy` it carries `aria-busy="true"` and a Tailwind `animate-pulse` on the icon (no Motion, no morph).
- Clear: when `value` is non-empty (search active, including while busy), a ghost `Clear` button with `XIcon` shows to the left of send; click sets text to `''` and calls `onClear`. No Escape shortcut (the current search has none).
- Nano label: when `onDevice` is true, a quiet `text-[0.8125rem] text-muted-foreground` label `Gemini Nano` sits inside the bar on the left of the button row (text only, no dot, no pill); hidden otherwise.
- Auto-grow: `field-sizing-content resize-none overflow-y-auto` with `max-h-[4lh]` on the textarea's content box (padding on the wrapper, not the textarea, so 4lh is exactly 4 rows). Browsers without `field-sizing` (Firefox today) keep a fixed 1-row textarea that scrolls; acceptable, since Nano is Chrome-only; first-line height keeps the bar at 44px+ total. Layout below the textarea: one row with the Nano label left and Clear + send right.

- [ ] **Step 1: Write the failing tests** in `PromptBar.test.tsx`:
  - `submits trimmed text on Enter`: type `"  receipts  "`, press Enter, `expect(onSearch).toHaveBeenCalledWith('receipts')`.
  - `Shift+Enter does not submit`: `expect(onSearch).not.toHaveBeenCalled()`.
  - `Enter while composing does not submit`: `fireEvent.keyDown(box, { key: 'Enter', isComposing: true })` → not called.
  - `empty or whitespace does not submit and send is disabled`: value `'   '` → `getByRole('button', { name: 'Search' })` has `disabled`; Enter → not called.
  - `busy disables send`: render with `busy`, text `'tax'` → send disabled and `aria-busy="true"`; Enter → not called.
  - `clear shows only for an active search and calls onClear`: `value=''` → `queryByRole('button', { name: 'Clear' })` is null; `value='tax'` → click Clear → `onClear` called once and textarea value `''`.
  - `labels`: `getByLabelText('Find a document')` is a `TEXTAREA` with `rows === 1` and the exact placeholder `Ask your documents, like "receipts from last week over $30"`.
  - `Nano label follows onDevice`: `onDevice` → `getByText('Gemini Nano')`; without → `queryByText('Gemini Nano')` null.
  - `touch rules`: send button class contains `size-11`; textarea class contains `pointer-coarse:text-base` (a class check is the only jsdom-visible proof; real sizes are checked in Task 2).
- [ ] **Step 2: Run** `cd app && npx vitest run src/components/PromptBar.test.tsx` → FAIL (module not found).
- [ ] **Step 3: Implement `PromptBar`** per the behavior above.
- [ ] **Step 4: Run** the same command → PASS.
- [ ] **Step 5: Integrate.** In `LibraryScreen`: replace `SearchBar` with `<PromptBar key={...same key...} value={...same...} busy={phase === 'searching'} onDevice={onDevice} onSearch={search} onClear={clear} />`; delete `SearchBar.tsx`. Arrangement (decided): when `docs.length > 0`, the bar comes first in `<main>`, centered (`mx-auto w-full max-w-[640px]`), with top spacing `pt-16 md:pt-24` and `pb-10 md:pb-14`; then the `Documents` `<h1>` stays as the list heading, left-aligned, quieter: `pb-3 text-[0.9375rem] font-semibold`, followed by the existing results line, hairline list, skeleton, no-match block, all unchanged. When `docs.length === 0`, no bar (as today) and the h1 keeps its current size and `pt-10`. In `Library.tsx` pass `onDevice={nanoOn}`.
- [ ] **Step 6: Run** `cd app && npm test && npx tsc -b && npm run build && npm run lint` → all pass, including `Library.test.tsx` "Searched on device", "Nothing matches that", "the latest search wins", and the unmount tests.
- [ ] **Step 7: Commit** `feat: centered prompt bar for library search` (PromptBar.tsx, PromptBar.test.tsx, SearchBar.tsx deletion, LibraryScreen.tsx, Library.tsx, any test file touched).

### Task 2: Visual tuning at four sizes (visual; verified by running the app)

**Files:**
- Modify: `app/src/components/PromptBar.tsx`, `app/src/screens/LibraryScreen.tsx` (Tailwind classes only; no behavior change)

**Interfaces:** Consumes Task 1's `PromptBar` props unchanged. Produces nothing new.

This task is visual: no new tests; Task 1's tests must stay green. Skills: `frontend-design:frontend-design` and `apple-design`, reading `DESIGN.md` first.

- [ ] **Step 1:** Run the app (`cd app && npm run dev`) and open the wireframe Library states from `app/src/wireframes/Index.tsx` (list, search idle, searching, results, none, grouping, empty) at 375, 768, 1280 and 1440 widths.
- [ ] **Step 2:** Tune so that: the bar is the calm first thing on the page, centered, with the list heading clearly below it; the bar's left text edge, the h1 and the row text read as one composition at 1280/1440 (the bar is narrower than the list on purpose; check it does not look orphaned); at 375 the bar is full width inside the 16px gutter and the fixed bottom New document bar does not cover the last row; 4-line cap then inner scroll with a long pasted query; the Nano label, Clear and send align on one baseline row; the busy pulse is subtle.
- [ ] **Step 3: Dial check** against DESIGN.md (VARIANCE 6, MOTION 4, DENSITY 5) and the anti-slop list: no shadow, no gradient, no glow, no default shadcn input look, no chat-app clichés (no sparkle icon, no "Ask AI" headline). Fix every mismatch.
- [ ] **Step 4: apple-design checklist:** visible focus ring on the bar (focus-within) and on send/Clear; contrast AA for placeholder, Nano label and disabled send against `--card`; 44px targets measured in devtools at 375; no zoom on focus with a coarse pointer (devtools touch emulation, font 16px); text scaled to 200% keeps the bar usable.
- [ ] **Step 5: Run** `cd app && npm test && npx tsc -b && npm run build && npm run lint` → all pass.
- [ ] **Step 6: Commit** `fix: tune the library prompt bar layout`.

### Task 3: Review and final verification

**Files:** none expected; fixes from review go to the file the finding names.

- [ ] **Step 1:** Run `superpowers:requesting-code-review` and `ponytail-review` on `git diff main...HEAD -- app/src/components/PromptBar.tsx app/src/components/PromptBar.test.tsx app/src/components/SearchBar.tsx app/src/screens/LibraryScreen.tsx app/src/pages/Library.tsx`. The reviewer repeats the Task 2 dial check.
- [ ] **Step 2:** Apply accepted findings via `superpowers:receiving-code-review`; commit each as `fix: ...`.
- [ ] **Step 3:** `cd app && npm test && npx tsc -b && npm run build && npm run lint` → all pass; `graphify update .` (SearchBar removed, PromptBar added).
- [ ] **Step 4:** Orchestrator runs `superpowers:verification-before-completion` and writes the PROGRESS.md end entry. No deploy unless the user asks.
