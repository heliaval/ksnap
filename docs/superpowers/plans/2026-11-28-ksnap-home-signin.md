# kSnap Home Page and Sign-in Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the one-button sign-in page at `/` with a home page (headline, before and after, three steps, cursor grid) whose sign-in card offers Google and email/password.

**Architecture:** `auth.tsx` gains email functions and one error-to-message map. A presentational `SignInDialog` takes an `AuthActions` object, so the live page passes Firebase and the wireframe passes stubs. `HomeScreen` replaces `SignInScreen` and owns the dialog state. `pages/SignIn.tsx` keeps its redirect logic.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn (base-nova), Firebase Auth, Vitest + Testing Library, Phosphor icons, React Bits CursorGrid (shadcn registry).

**Spec:** `docs/superpowers/specs/2026-11-28-ksnap-home-signin-design.md`. Visual direction: `DESIGN.md`.

## Global Constraints

- All commands run in `app/`: `npm test`, `npm run build`, `npm run lint`.
- Before reading any non-exempt source file, run `graphify query "<question>"` from the repo root (AGENTS.md point 8).
- No new npm dependency. If a `shadcn add` tries to add one, stop and report.
- shadcn and React Bits components come from the shadcn MCP server or the `npx shadcn@latest` CLI, never from memory. No CSS files; the only stylesheet is `app/src/index.css`.
- Colors only from DESIGN.md tokens. Radius 6px. No gradients, glows, or em-dashes in UI strings.
- UI copy is exactly the spec's copy. Run `no-ai-slop` once on the finished copy in Task 3 and keep facts unchanged.
- `frontend-design:frontend-design` and `apple-design` apply to Tasks 2, 3, 5.
- No secrets in code. Never create accounts or type passwords into the live app.
- Commits: Conventional Commits (`feat:`, `fix:`, `test:`), no AI co-author trailer or attribution. Each task appends its own `PROGRESS.md` line (`YYYY-MM-DD HH:MM ±HH:MM`, from `date "+%Y-%m-%d %H:%M %:z"`, `[agent: general-purpose/execution]`) in the same commit.
- `app/src/wireframes/Board.tsx` has uncommitted edits from before this plan. Change only the lines named in Task 4 and never revert the rest.

## Review Focus

1. Double Enter or a double click on submit → one request. Test in Task 2: `submits once while pending`.
2. Email typed with spaces around it → trimmed before the call. Test in Task 2: `trims the email`.
3. The user closes the Google popup → the card stays open with no message. Test in Task 2: `stays quiet when the popup is closed`.
4. Switching Sign in / Create account keeps the typed email and clears the message. Test in Task 2: `keeps email and clears message on mode switch`.
5. The background grid takes no clicks and stays out of the accessibility tree → the wrapper is `pointer-events-none` and `aria-hidden`. Test in Task 4: `grid wrapper is inert`.

---

### Task 0: DESIGN.md update (orchestrator, inline)

**Files:** Modify `DESIGN.md`.

- [ ] Apply every replacement in the spec's "DESIGN.md changes" section word for word. No token changes, so `index.css` is untouched.
- [ ] Append the PROGRESS.md line (`[inline]`).

### Task 1: Email auth functions and error messages (TDD)

**Files:**
- Modify: `app/src/auth.tsx`
- Create: `app/src/auth.test.tsx`

**Interfaces:**
- Produces: `signInWithEmail(email: string, password: string): Promise<void>`, `signUpWithEmail(email: string, password: string): Promise<void>`, `resetPassword(email: string): Promise<void>`, `authMessage(code: string | undefined): string | null`. Existing `useUser`, `signIn`, `signOut` are unchanged.

- [ ] **Step 1: Write failing tests.** Mock `firebase/auth` (`signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `sendPasswordResetEmail`, plus the names auth.tsx already imports) and `@/firebase` (`auth: {}`).
  - `signInWithEmail calls Firebase with auth, email, password`: `expect(signInWithEmailAndPassword).toHaveBeenCalledWith(auth, 'a@b.co', 'secret1')`.
  - Same pattern for `signUpWithEmail` and `createUserWithEmailAndPassword`, and for `resetPassword` and `sendPasswordResetEmail(auth, 'a@b.co')`.
  - `authMessage returns null for a closed or cancelled popup`: `auth/popup-closed-by-user`, `auth/cancelled-popup-request` → `null`.
  - `authMessage maps every listed code`: an `it.each` over every row of the spec's message table, asserting the exact message string.
  - `authMessage falls back`: `'auth/xyz'` and `undefined` → `"Sign-in didn't work. Try again."`.
- [ ] **Step 2:** `npx vitest run src/auth.test.tsx` → FAIL (exports missing).
- [ ] **Step 3: Implement** in `auth.tsx`: three one-line wrappers like the existing `signIn`, and `authMessage` as a `Record<string, string>` lookup plus the null set and the fallback. Messages are copied verbatim from the spec table.
- [ ] **Step 4:** `npx vitest run src/auth.test.tsx` → PASS. Then `npm test` → all pass (SignIn.test still passes; it mocks `@/auth`).
- [ ] **Step 5:** Commit `feat: email sign-in, sign-up, reset and plain auth messages`.

### Task 2: Sign-in card (TDD for behavior, visual per DESIGN.md)

**Files:**
- Install: `dialog`, `label` via the shadcn MCP (`get_add_command_for_items`) or `npx shadcn@latest add dialog label`. `input` and `button` already exist.
- Create: `app/src/components/SignInDialog.tsx`, `app/src/components/SignInDialog.test.tsx`

**Interfaces:**
- Consumes: `authMessage` from Task 1.
- Produces: `export type AuthActions = { google(): Promise<void>; signIn(email: string, password: string): Promise<void>; signUp(email: string, password: string): Promise<void>; reset(email: string): Promise<void> }` and `export default function SignInDialog(props: { open: boolean; onOpenChange(open: boolean): void; actions: AuthActions })`.

- [ ] **Step 1: Install** dialog and label. Confirm `git diff app/package.json` adds no dependency. Restyle the pulled files only where DESIGN.md requires (radius 6px, tokens, small tinted shadow, no default look).
- [ ] **Step 2: Write failing tests.** Render with `open` and `vi.fn()` actions:
  - `labels the dialog and fields`: `getByRole('dialog', { name: 'Sign in to kSnap' })`, `getByLabelText('Email')` has `autocomplete="email"`, `getByLabelText('Password')` has `autocomplete="current-password"`.
  - `signs in with trimmed email`, which also covers "trims the email": type `'  a@b.co '` and `'secret1'`, submit → `actions.signIn` called with `('a@b.co', 'secret1')`.
  - `submits once while pending`: `signIn` returns a never-resolving promise; click submit twice → called once, button disabled.
  - `create account mode`: click "Create an account" → title "Create your kSnap account", password `autocomplete="new-password"`, submit calls `actions.signUp`.
  - `keeps email and clears message on mode switch`: a failed sign-in shows an alert, then switching modes leaves the email value and removes the alert.
  - `shows the plain message`: `signIn` rejects `{ code: 'auth/operation-not-allowed' }` → `getByRole('alert')` text "Email sign-in isn't available yet. Use Google for now.".
  - `tells the user a popup was blocked`: `google` rejects `{ code: 'auth/popup-blocked' }` → alert with the blocked-popup message.
  - `stays quiet when the popup is closed`: `google` rejects `{ code: 'auth/popup-closed-by-user' }` → `queryByRole('alert')` is null and the dialog is still present.
  - `reset needs an email`: click "Forgot password?" with an empty email → "Enter your email first, then tap Forgot password." and `reset` not called.
  - `reset reply is the same either way`: `reset` resolves, and in a second case rejects `{ code: 'auth/user-not-found' }` → both show "If that email has an account, a reset link is on its way.".
  - `Escape closes`: keyDown Escape → `onOpenChange(false)`.
- [ ] **Step 3:** `npx vitest run src/components/SignInDialog.test.tsx` → FAIL.
- [ ] **Step 4: Implement** `SignInDialog` per the spec's "Sign-in card" section: contents, field attributes, `minLength={6}` in sign-up mode, `pointer-coarse:` 44px controls, the bottom sheet below 768px with the safe-area inset. Mode, pending, and message live in local `useState`.
- [ ] **Step 5:** Rerun the test file → PASS. Then `npm test`, `npm run lint` → pass.
- [ ] **Step 6:** Commit `feat: sign-in card with Google and email`.

### Task 3: Cursor grid and home screen (visual)

**Files:**
- Install: `npx shadcn@latest add @react-bits/CursorGrid-TS-TW`. Expected file `app/src/components/CursorGrid/CursorGrid.tsx`; use the path the CLI reports. Verified 2026-11-28: one file, `dependencies: []`, no CSS. If the add fails or brings a CSS file, port the JS+TW variant (`npx shadcn@latest view @react-bits/CursorGrid-JS-TW`) into that one TSX, typed, Tailwind only.
- Create: `app/src/screens/HomeScreen.tsx`

**Interfaces:**
- Consumes: `SignInDialog`, `AuthActions` (Task 2); existing `LineView`, `WhereLabel`, `Button`, brand SVGs in `app/src/assets/brand`, `chemLines` from `app/src/fixtures.ts`. Read `LineView` and `WhereLabel` props after a graphify query.
- Produces: `export default function HomeScreen(props: { actions: AuthActions; defaultOpen?: boolean })`.

- [ ] **Step 1:** Install CursorGrid. Confirm no `package.json` change and no new `.css` file (`git status`).
- [ ] **Step 2: Build** `HomeScreen` per the spec's "Home screen" section: the exact CursorGrid props; the coarse-pointer and reduced-motion check via `window.matchMedia?.(...)?.matches` (`maxOpacity={0} fillOpacity={0}`); the wrapper `fixed inset-0 -z-10 pointer-events-none` with `aria-hidden` and `data-testid="home-grid"`; header; the laptop offset columns; the phone column with Get started in the bottom bar (match the existing phone bottom bars); the three steps with `WhereLabel`; both buttons open the dialog. Copy is verbatim from the spec.
- [ ] **Step 3:** Run `no-ai-slop` once on the finished copy. Facts, product names, and the user-approved headline and sentence stay unchanged. No em-dashes.
- [ ] **Step 4:** `npm run build`, `npm run lint` → pass.
- [ ] **Step 5:** Commit `feat: home page with cursor grid`.

### Task 4: Wire the page, routes and wireframes

**Files:**
- Modify: `app/src/pages/SignIn.tsx`, `app/src/pages/SignIn.test.tsx`, `app/src/App.tsx`, `app/src/wireframes/Index.tsx`, `app/src/wireframes/Board.tsx` (the `phone` set only)
- Delete: `app/src/screens/SignInScreen.tsx`

**Interfaces:**
- Consumes: `HomeScreen` (Task 3); `signIn`, `signInWithEmail`, `signUpWithEmail`, `resetPassword` (Task 1).

- [ ] **Step 1: Rewrite `SignIn.test.tsx`.** Mock `@/auth` (all four functions plus `useUser: () => null`) and the CursorGrid module (a component that renders `null`).
  - `names the page`: `getByRole('heading', { level: 1, name: 'Paper pages, typed up.' })`.
  - `both buttons open the card`: clicking "Sign in" and, after closing, "Get started" each show `getByRole('dialog', { name: 'Sign in to kSnap' })`.
  - `passes Firebase to the card`: open, click "Continue with Google" → the mocked `signIn` was called.
  - `grid wrapper is inert`: `getByTestId('home-grid')` has class `pointer-events-none` and `aria-hidden="true"`.
  - Keep a redirect case: with `useUser: () => ({ uid: 'u' })`, rendering under `MemoryRouter` with routes `/` and `/docs` lands on `/docs`.
- [ ] **Step 2:** `npx vitest run src/pages/SignIn.test.tsx` → FAIL.
- [ ] **Step 3:** In `SignIn.tsx`, render `<HomeScreen actions={{ google: signIn, signIn: signInWithEmail, signUp: signUpWithEmail, reset: resetPassword }} />` and drop the toast `.catch` (the card handles errors). In `App.tsx`, replace the `/wireframes/sign-in` route with `/wireframes/home`, a small `WireHome` that reads `?dialog=open` for `defaultOpen` and passes stubs resolving after 600 ms. In `Index.tsx`, the "Sign in" group becomes "Home" with links `/wireframes/home` ("Home. Open at 375 px and 1280 px.") and `/wireframes/home?dialog=open` ("Sign-in card open."). In `Board.tsx`, replace `'/wireframes/sign-in'` in `phone` with those two paths. Delete `SignInScreen.tsx`.
- [ ] **Step 4:** `npm test`, `npm run build`, `npm run lint` → pass. `graphify update .` from the repo root.
- [ ] **Step 5:** Commit `feat: home page at / and home wireframes`.

### Task 5: Check in the browser at 375 and 1280, dial check

**Files:** fixes only, in `HomeScreen.tsx` or `SignInDialog.tsx`.

- [ ] Start the dev server (`.claude/launch.json`). Check `/wireframes/home` and `/wireframes/home?dialog=open` at 375×812 and 1280×800. Pass means:
  - no horizontal scroll;
  - the grid lights under the mouse at 1280 and stays static at 375;
  - the card is centered at 1280 and a bottom sheet at 375;
  - Tab cycles inside the card and Escape closes it, returning focus to the trigger;
  - targets are 44px at 375;
  - focus rings show;
  - the photo and lines panel overlap as specified.
- [ ] Turn on reduced motion (DevTools rendering emulation) → static grid.
- [ ] Dial check against DESIGN.md (VARIANCE 6, MOTION 4, DENSITY 5) and its anti-patterns; run the apple-design review checklist. Fix every mismatch, rerun `npm test` and `npm run build`.
- [ ] Commit `fix: home page review fixes` (only if anything changed).

### Task 6: Final review

- [ ] `superpowers:requesting-code-review` and `ponytail-review` on `git diff 08fba0f..HEAD`. Fixes go through `superpowers:receiving-code-review` on the execution tier. Orchestrator runs `superpowers:verification-before-completion`.

### Task 7: Deploy (user-triggered only)

- [ ] Waits for the user to say deploy. Before testing email sign-in, the user enables Email/Password in Firebase console → Authentication → Sign-in method. Then `npm run build` and `firebase deploy --only hosting` per the repo's existing deploy steps, then check https://ksnap-29e78.web.app signed out at 375 and 1280.
