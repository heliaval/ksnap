# kSnap Library Chat Layout and Account Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Library read like a familiar chat app: a Google profile picture account menu top right, a calm "What are you looking for?" prompt with example chips, the latest question and answer as a two-message thread, the phone prompt bar docked at the bottom, and no separate New document buttons (the prompt bar plus button adds documents).

**Architecture:** `AppHeader` gains an optional `account` prop and renders a new `AccountMenu` (shadcn `avatar` + `dropdown-menu`). Pages pass the real Firebase user and `signOut`; screens and wireframes pass a stub, so `AppHeader` never calls `useUser()`. `LibraryScreen` keeps all search state, texts and result rows; only the layout around them changes (idle view, thread view, phone docking). No new search logic.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn (base-nova, `@base-ui/react`), Phosphor icons, Vitest + Testing Library.

**Spec:** none separate; the orchestrator's decisions (dispatch brief of 2026-11-29) plus `C:\Users\Albert\3D Objects\firebase\DESIGN.md` (Library content, section 5) are the spec.

**Deadline:** Nov 30 2026 2:00 PM PT. Scope stays at the four tasks below.

## Orchestrator steps (inline, not agent tasks)

- [ ] **Wait:** Task 1 starts only after the in-flight PromptBar commit (rotating status line, plus/add-document button, test-mock fix; touches `PromptBar.tsx`, `LibraryScreen.tsx`, `Library.tsx`, `ai/status*`, tests) has landed. Check `git log -1` shows it and `git status` is clean for those files.
- [ ] **Before Task 1:** update `DESIGN.md` inline: Library content describes the chat flow (idle heading + prompt bar + example chips + Your documents; after a question, the user message right, kSnap answer left with K mark; phone bar docked at bottom), the avatar account menu (name, email, Home, Sign out), and that there is no New document button (the prompt bar plus adds documents). Section 5: round avatar (36px, 44px hit area on touch) and the 16px message-bubble radius exception. Sitemap unchanged. Write the PROGRESS.md line.

## Global Constraints

- Every executor reads the CURRENT `PromptBar.tsx`, `LibraryScreen.tsx`, `pages/Library.tsx` first (they changed after this plan was written). graphify-first: `graphify query "<question>"` before opening any source file not named in this plan.
- New components only through the shadcn MCP server (search/view/add `avatar` and `dropdown-menu` for base-nova); CLI fallback `npx shadcn@latest add avatar dropdown-menu`, stating the MCP was unavailable. Never written from memory. No other new dependency.
- Icons: `@phosphor-icons/react` only. No CSS files; Tailwind utilities and DESIGN.md tokens only (palette #92). Satoshi for UI, Optima (`font-display` or whatever token DESIGN.md names) for the heading.
- 6px radius except the documented exceptions (prompt bar 16px, message bubble 16px, avatar and chips round). No gradients, no shadows (shadcn defaults on the dropdown included: strip the shadow, use `border-border bg-card`).
- Touch: every control at least 44px (`pointer-coarse:min-h-11` / `size-11`), text inputs 16px on coarse pointers.
- Copy, exact: heading `What are you looking for?`; chips `receipts from last week over $30`, `my chemistry notes`, `anything about derivatives`; avatar `aria-label="Account menu"`; menu items `Home`, `Sign out`; empty state action `Add your first document`. Existing result/no-match/cloud/on-device sentences are reused verbatim. No em-dashes. `no-ai-slop` pass once on the new copy (Task 2 owner).
- Removed: `New document` and `Sign out` buttons in the Library header; the phone bottom `New document` bar.
- Every task ends with `cd app && npm test && npx tsc -b && npm run build && npm run lint`, all exit 0, no unhandled errors.
- Commits: Conventional Commits, no AI attribution, no Co-Authored-By trailer. Agents never write PROGRESS.md.
- Out of scope: custom forms for parsed documents, dark mode, multi-turn history, new search logic, Document screen changes beyond the avatar.

## Review Focus

- Google photo URL that 403s or is blocked (common for `lh3.googleusercontent.com` without `referrerPolicy="no-referrer"`): initials must show, never a broken image. Task 1 test fires `error` on the img.
- User with no displayName (email-only sign-in): initials come from the email's first letter, uppercase. Task 1 test.
- Clicking an example chip while a previous search is still running: the latest search wins (existing "latest search wins" test in `Library.test.tsx` stays green; Task 2 adds a chip-click case).
- Phone docked bar covering the last document row or the iOS home indicator: content has bottom padding and the bar uses `pb-[env(safe-area-inset-bottom)]`. Task 2 class assertion plus Task 3 visual check at 375.
- Empty library: the plus/file picker still works without the header button (Task 2 test that `Add your first document` opens the same file input / calls `onAddFiles`).

---

### Task 1: Account menu in the header (TDD)

**Files:**
- Add via shadcn: `app/src/components/ui/avatar.tsx`, `app/src/components/ui/dropdown-menu.tsx`
- Create: `app/src/components/AccountMenu.tsx`, `app/src/components/AccountMenu.test.tsx`
- Modify: `app/src/components/AppHeader.tsx` (new optional prop; render `AccountMenu` rightmost, after `children`)
- Modify: `app/src/screens/LibraryScreen.tsx` (remove header New document + Sign out, remove phone bottom New document bar; accept and forward `account`)
- Modify: `app/src/screens/DocumentScreen.tsx` (accept and forward `account`; avatar after Preview print / Export)
- Modify: `app/src/pages/Library.tsx`, `app/src/pages/Document.tsx` (build `account` from `useUser()` + `signOut` from `app/src/auth.tsx`; `Document.tsx` line ~135 bare `<AppHeader />` gets it too)
- Modify: `app/src/wireframes/Index.tsx`, `app/src/wireframes/Board.tsx` (pass stub account) and any test that looked for the removed buttons (update to the new contract, never weaken other assertions)

**Interfaces:**
- Produces: `export type Account = { name: string | null; email: string | null; photoURL: string | null; onSignOut: () => void }`, exported from `AccountMenu.tsx`.
- Produces: `export default function AccountMenu({ account }: { account: Account }): JSX.Element` and `export function initials(name: string | null, email: string | null): string` (first letters of the first two words of name, else first letter of email, uppercase, else `?`).
- Produces: `AppHeader` prop `account?: Account`; `LibraryScreen` and `DocumentScreen` prop `account?: Account`. Absent account means no avatar (keeps old tests mountable).
- Stub for wireframes: `{ name: 'Albert B', email: 'albert@example.com', photoURL: null, onSignOut: () => {} }` (renders `AB`).

- [ ] **Step 1: Install** `avatar` and `dropdown-menu` through the shadcn MCP (base-nova); confirm files land in `components/ui`.
- [ ] **Step 2: Write failing tests** in `AccountMenu.test.tsx`:
  - `initials('Albert Bell', null) === 'AB'`, `initials(null, 'zoe@x.com') === 'Z'`, `initials(null, null) === '?'`.
  - with `photoURL` set, the img renders with `referrerPolicy="no-referrer"`; after `fireEvent.error(img)` the text `AB` is shown (use whatever the shadcn Avatar fallback does; assert on visible initials).
  - with `photoURL: null` the initials show; trigger has accessible name `Account menu`.
  - clicking the trigger shows name, email, menu items `Home` and `Sign out`; clicking `Sign out` calls `onSignOut` once; clicking `Home` navigates to `/` (render inside `MemoryRouter` with a `/` route and assert its content).
  - In a LibraryScreen render test (existing file or `LibraryScreen.test.tsx`): no button named `New document`, no header button named `Sign out`, and the trigger `Account menu` exists when `account` is passed.
- [ ] **Step 3: Run** `cd app && npx vitest run src/components/AccountMenu.test.tsx` and expect FAIL (module missing).
- [ ] **Step 4: Implement** `AccountMenu`: trigger is a round button `size-9 pointer-coarse:size-11` with the Avatar inside; menu content `border-border bg-card`, no shadow, 6px radius; name in Satoshi medium, email quiet `text-muted-foreground`; `Home` is a router link item. Wire `AppHeader`, screens, pages, wireframes as listed; delete the removed buttons and bar.
- [ ] **Step 5: Run** the full gate `cd app && npm test && npx tsc -b && npm run build && npm run lint`, all pass.
- [ ] **Step 6: Commit** `feat: account menu with profile picture in the header`.

### Task 2: Library chat layout (TDD for behavior)

**Files:**
- Modify: `app/src/screens/LibraryScreen.tsx`, `app/src/pages/Library.tsx` (only if a new prop must be passed)
- Test: `app/src/pages/Library.test.tsx` (extend), `app/src/screens/LibraryScreen.test.tsx` (create if absent)
- Modify: `app/src/wireframes/Index.tsx` / `Board.tsx` descriptions only where wording is stale

**Interfaces:**
- Consumes: Task 1's `account` prop (just forwarded). Existing `PromptBar` props including `onAddFiles` (read current file for exact names).
- Produces: no new exported API. Internal: `const EXAMPLES = ['receipts from last week over $30', 'my chemistry notes', 'anything about derivatives']`.

**Behavior:**
- Idle (documents exist, no active query): `h1` `What are you looking for?` in Optima, small and calm (no eyebrow, no hero size); PromptBar centered below; the three chips as quiet pill buttons (`rounded-full border-border`, 44px on touch); then the existing `Your documents` list unchanged; grouping suggestion strip stays where it is today.
- Active query: chips hidden; under the heading area, the question as a right-aligned message (`ml-auto max-w-[80%] rounded-2xl bg-secondary` or `bg-muted` per DESIGN.md, `data-testid="question"`); then the answer on the left: K mark image (`ksnap-mark.svg`, `alt=""`) beside the existing summary sentence (reuse the current result/none/cloud/on-device texts) and the existing result rows with why-it-matched; while searching, the existing skeleton is the answer. Only the latest question and answer. `Clear` returns to idle (chips back, thread gone).
- Chip click: sets the bar text and runs the same search handler as submit.
- Phone (below md): the PromptBar wrapper is `fixed inset-x-0 bottom-0 md:static` with `bg-background border-t border-border md:border-0 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]`; the scroll content gets bottom padding (`pb-32 md:pb-0` or measured equivalent) so nothing hides under it. Laptop: the bar stays in place under the heading in both states, no docking.
- Empty library: keep today's empty state text; add a button `Add your first document` that triggers the same file-picker flow as the PromptBar plus (reuse its handler / `onAddFiles`; do not duplicate upload logic).

- [ ] **Step 1: Write failing tests:**
  - idle with documents: heading `What are you looking for?` and three buttons with the exact chip texts; `Your documents` still rendered.
  - clicking `my chemistry notes` calls the search with `'my chemistry notes'` and the bar shows that text; then the `question` element shows it and the chips are gone.
  - after results: summary sentence (existing text) and result rows render in the answer; after `Clear`: heading + chips back, no `question` element.
  - chip clicked while an earlier search is pending: only the chip's results show (latest wins).
  - phone docking: the PromptBar wrapper has classes `fixed` and `md:static` and a safe-area padding class.
  - empty library: `Add your first document` exists and clicking it calls the add-files flow (same spy the plus button test uses).
  - existing on-device off/unavailable, searching, none, results and grouping tests stay green unchanged.
- [ ] **Step 2: Run** `cd app && npx vitest run src/pages/Library.test.tsx src/screens` and expect the new cases to FAIL.
- [ ] **Step 3: Implement** the layout in `LibraryScreen.tsx` as described; `frontend-design:frontend-design` + `apple-design` lens; `no-ai-slop` once on the new copy.
- [ ] **Step 4: Run** the full gate, all pass.
- [ ] **Step 5: Commit** `feat: chat-style library with example prompts and docked phone prompt bar`.

### Task 3: Visual tuning at four sizes (VISUAL, verified by running the app)

**Files:** `app/src/screens/LibraryScreen.tsx`, `app/src/components/AccountMenu.tsx`, `app/src/components/AppHeader.tsx` (class changes only).

- [ ] **Step 1:** Run the app (`cd app && npm run dev`) and the wireframes board; check Library idle, thread (searching, results, none), empty, grouping, open account menu, and the Document header at 375, 768, 1280, 1440.
- [ ] **Step 2:** Dial check against DESIGN.md (VARIANCE 6, MOTION 4, DENSITY 5) and the anti-slop list: heading not hero-sized, chips quiet, bubble not a stock chat-app blue, no shadows, avatar aligned to the header's 48px row. apple-design checklist: visible focus on avatar, chips, menu items; AA contrast of email and chip text; 44px targets on touch; 200% text scaling does not break the docked bar; reduced motion respected if anything animates.
- [ ] **Step 3:** Fix every mismatch with class changes only; no behavior change. Run the full gate, all pass.
- [ ] **Step 4: Commit** `style: tune the library chat layout and account menu`.

### Task 4: Review and final verification

- [ ] **Step 1:** `superpowers:requesting-code-review` and `ponytail-review` on the branch diff since the PromptBar commit; reviewer repeats the dial check. Fixes via `superpowers:receiving-code-review` by an execution-tier agent.
- [ ] **Step 2:** Orchestrator runs `superpowers:verification-before-completion`: full gate plus a manual run at 375 and 1440. `graphify update .` (new files added).
- [ ] **Step 3:** Deploy only when the user asks.
