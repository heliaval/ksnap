# kSnap home page and sign-in card: design

Date: 2026-11-28. Branch `ksnap-v1`. Visual direction: `DESIGN.md` (updated per section 6 below). Deadline Nov 30 2026 2:00 PM PT.

## User decisions (2026-11-28, "Yes to all")

1. Sign-in methods: Google + email/password. The card has a Sign in / Create account toggle and a "Forgot password?" link (Firebase reset email). No email verification, no guest. The user enables the Email/Password provider in the Firebase console.
2. The card opens from the corner "Sign in" button and the main "Get started" button. Centered dialog on laptop, full-width sheet on phone, light palette.
3. Cursor grid behind the home page only: `@react-bits/CursorGrid-TS-TW` from the shadcn registry, WebGL, `lines` style, ink `#1b2117` at about 6%, lit cells deep green `#2f4a2e`, spotlight/click pulse/ambient/intro off, static faint grid on phone, touch, and reduced motion.
4. Home content: K mark top-left, Sign in top-right, Optima headline and one sentence, before/after with `/fixtures/chem.jpg` and its typeset text, three-step strip naming what runs where, Get started. No demo-video slot yet, no feature grid, testimonials, or long footer.
5. Headline "Paper pages, typed up." with the sentence "Photograph a paper page on your phone. The text appears on your laptop, ready to edit and save as a PDF."
6. Assumptions accepted: `/` shows the home page to signed-out visitors and signed-in users still go to `/docs`; the home screen replaces the sign-in wireframe on the board and index; DESIGN.md is updated; SignIn tests are rewritten for the dialog, keeping "closed popup shows nothing" and "blocked popup tells the user".

## Goals

- A first impression for judges: the product's point visible in one screen (real page in, clean text out).
- Sign-in moves into a compact card; Google and email/password both work.
- Every Firebase auth error reads as a plain sentence with a next step.
- The page stays fast and accessible: the grid never blocks input, never runs offscreen, and degrades to nothing without WebGL2.

## Non-goals

Guest/anonymous auth, email verification, account settings, password change, the demo-video slot, dark mode, marketing sections beyond the four content blocks, any change to `/docs` or `/docs/:id`.

## Approaches considered

- **A. One shadcn Dialog styled as a bottom sheet below 768 px (chosen).** One component, one focus trap, one test surface. The phone sheet comes from responsive Tailwind classes on `DialogContent`.
- B. Dialog on laptop and shadcn Sheet on phone, switched by a media query. Two components rendering the same form, two sets of tests. Rejected as double work for a visual difference.
- C. Popover anchored to the corner button. A popover can't be the target of the main button, and it's cramped on phone. Rejected.

Grid: install the TS+Tailwind registry item (verified 2026-11-28 with `npx shadcn@latest view @react-bits/CursorGrid-TS-TW`: one file `CursorGrid/CursorGrid.tsx`, `dependencies: []`, no CSS file). It already caps dpr at 2, pauses offscreen (IntersectionObserver) and on hidden tabs, stops its frame loop when idle, renders a blank canvas when WebGL2 or shader compile fails, and skips intro/pulses/ambient under reduced motion. Fallback if the registry add fails: port the JS+TW variant into the same single TSX with Tailwind classes, no CSS file.

## Design

### Auth (`app/src/auth.tsx`)

Add beside the existing `useUser`, `signIn` (Google popup), `signOut`:

- `signInWithEmail(email: string, password: string): Promise<void>` → `signInWithEmailAndPassword`.
- `signUpWithEmail(email: string, password: string): Promise<void>` → `createUserWithEmailAndPassword`.
- `resetPassword(email: string): Promise<void>` → `sendPasswordResetEmail`.
- `authMessage(code: string | undefined): string | null`: plain message per Firebase code; `null` means show nothing.

| Code(s) | Message |
|---|---|
| `auth/popup-closed-by-user`, `auth/cancelled-popup-request` | `null` |
| `auth/invalid-credential`, `auth/wrong-password`, `auth/user-not-found` | That email and password don't match. Check them or reset your password. |
| `auth/email-already-in-use` | That email already has an account. Sign in instead. |
| `auth/weak-password` | Use a password with at least 6 characters. |
| `auth/invalid-email`, `auth/missing-email` | Enter a valid email address. |
| `auth/missing-password` | Enter your password. |
| `auth/too-many-requests` | Too many tries. Wait a few minutes and try again. |
| `auth/network-request-failed` | You're offline or the connection dropped. Check your network and try again. |
| `auth/operation-not-allowed` | Email sign-in isn't available yet. Use Google for now. |
| `auth/popup-blocked` | Your browser blocked the Google window. Allow pop-ups for this site and try again. |
| anything else | Sign-in didn't work. Try again. |

After a successful sign-in or sign-up, `onAuthStateChanged` fires and `pages/SignIn.tsx` already redirects to `/docs`. No extra navigation code.

### Sign-in card (`app/src/components/SignInDialog.tsx`)

Props: `{ open: boolean; onOpenChange(open: boolean): void; actions: AuthActions }`, where `AuthActions = { google(): Promise<void>; signIn(email, password): Promise<void>; signUp(email, password): Promise<void>; reset(email): Promise<void> }` (exported type). The page passes the real auth functions; the wireframe passes stubs.

Contents, top to bottom: K mark, title "Sign in to kSnap" (or "Create your kSnap account" in sign-up mode), "Continue with Google" (outline, Phosphor `GoogleLogoIcon`), a hairline with the word "or", Email field, Password field, primary submit ("Sign in" or "Create account"), "Forgot password?" text button (sign-in mode only), toggle line ("New here? Create an account" or "Have an account? Sign in"), and one inline message line (`role="alert"`) for errors and the reset confirmation.

- Fields: `<Label>` bound to each `<Input>`; email `type="email" autoComplete="email" required`; password `type="password"`, `autoComplete="current-password"` or `"new-password"` by mode, `minLength={6}` in sign-up mode.
- Submit disables while a request is pending; the message clears on each new attempt.
- Reset: empty email → "Enter your email first, then tap Forgot password."; after the call resolves, or fails with `auth/user-not-found`, → "If that email has an account, a reset link is on its way." The reply is the same either way, so the form never reveals which emails have accounts.
- Errors: `authMessage(e.code)`; `null` shows nothing. All errors go to the inline line inside the card, including a blocked popup, which used to be a toast. The toast would sit outside the dialog's focus trap.
- Accessibility: shadcn Dialog (focus trap, Escape and overlay close, focus returns to the trigger), `DialogTitle` labels the dialog, every control at least 44 px tall on coarse pointers (`pointer-coarse:` sizing like the existing buttons), visible `--ring` focus.
- Look: `--popover` white, 1px `--border`, radius 6px, no shadow beyond a small tinted one, 24px padding, max width 400px on laptop. Below 768 px: pinned to the bottom, full width, top corners 6px, bottom padding includes `env(safe-area-inset-bottom)`.

### Home screen (`app/src/screens/HomeScreen.tsx`, replaces `SignInScreen.tsx`)

Props: `{ actions: AuthActions; defaultOpen?: boolean }`. Owns the dialog's open state.

- **Background:** `CursorGrid` in a `fixed inset-0 -z-10 pointer-events-none` wrapper (`aria-hidden`). Props: `cellSize={40} gridColor="#1b2117" gridOpacity={0.06} color="#2f4a2e" maxOpacity={0.35} fillOpacity={0.06} radius={120} spotlight={0} clickPulse={false} ambient={0} intro={false} edgeFade={0.15} dpr={Math.min(window.devicePixelRatio || 1, 1.5)}`. When `(pointer: coarse)` or `(prefers-reduced-motion: reduce)` matches, also pass `maxOpacity={0} fillOpacity={0}`, leaving a static grid. The hex values mirror `--foreground` and `--primary`; a comment says so.
- **Header:** small K mark and wordmark at the left (the same images as the app header), ghost "Sign in" button at the right; both 44 px targets.
- **Laptop (≥768 px), offset two columns (VARIANCE 6):** left 5/12: `h1` "Paper pages, typed up." (Optima 500, 2.25rem), the sentence (Optima 400, 1.125rem, muted-foreground), "Get started" primary button. Right 7/12: the before and after, `/fixtures/chem.jpg` in a bordered 6px frame, overlapped by an offset white `--card` panel with the first six `chemLines` rendered through the existing `LineView` (Optima, so it reads as typeset). Below both, full width: the three-step strip as an ordered list with hairline separators (no cards):
  1. "Snap" / "Photograph a page with your phone."
  2. "Read" / "Handwriting, cursive, and math are read in the cloud." with the existing "In cloud" `WhereLabel`.
  3. "Finish" / "On your laptop, on-device AI names the document and fixes lines. Then edit and save a PDF." with the "On device" `WhereLabel`.
- **Phone (<768 px):** one column: header, headline (1.75rem), sentence, before and after stacked (photo cropped to 4:3, lines panel below), steps. "Get started" sits in the fixed bottom bar (`--card`, 1px top border, safe-area inset), as on the other phone screens.
- Copy goes through `no-ai-slop` once, finished; no em-dashes.

### Routes and wireframes

- `pages/SignIn.tsx`: same redirect logic, renders `<HomeScreen actions={{ google: signIn, signIn: signInWithEmail, signUp: signUpWithEmail, reset: resetPassword }} />`. The `.catch` and toast move into the dialog.
- `App.tsx`: `/wireframes/sign-in` becomes `/wireframes/home` (HomeScreen with stub actions that resolve after 600 ms; `?dialog=open` sets `defaultOpen`).
- `wireframes/Index.tsx`: the "Sign in" group becomes "Home" with two links: `/wireframes/home` and `/wireframes/home?dialog=open`. `wireframes/Board.tsx`: the phone set uses both new paths. Board.tsx has uncommitted edits in the working tree; change only the set entries.
- Delete `screens/SignInScreen.tsx` once nothing imports it.

## Security

No keys or credentials in code; Firebase config stays in env. The orchestrator never creates accounts or enters passwords; the user tests email sign-in with their own account after enabling the provider. Firestore rules are unchanged (per-uid). The reset reply never says whether an email is registered.

## Verification

- `npm test`, `npm run build`, `npm run lint` in `app/`.
- Run the dev server; check `/` signed out and `/wireframes/home?dialog=open` at 375×812 and 1280×800: layout, the grid lighting on mouse move at 1280 and staying static at 375, the dialog as a bottom sheet at 375, Tab order and Escape, 44 px targets. Then the dial check against `DESIGN.md` and the apple-design review checklist.

## DESIGN.md changes (exact replacement text)

Section 1, sitemap, replace the `/` line:
> - `/` Home for signed-out visitors: what kSnap does, a before and after of a real page, three steps, and a sign-in card opened from the corner "Sign in" button or "Get started" (Google, or email and password). Signed-in users go straight to `/docs`.

Section 1, replace the Links line:
> Links: Home → sign-in card → Library → Document; Document has a back link to Library; Export opens the browser print dialog.

Section 1, key user flows, insert before flow 1:
> 0. First visit: Home → Get started (or Sign in) → sign-in card → Continue with Google, or email and password (Sign in, or Create account; Forgot password sends a reset email) → Library.

Section 1, content per page, replace the Sign in line:
> - Home: small K mark and wordmark top left, Sign in top right; headline "Paper pages, typed up." and one sentence; Get started; a before and after (the sample worksheet photo beside its typeset lines); three steps (Snap, Read in cloud, Finish on device) with where-it-ran labels; a faint cursor grid behind the page.
> - Sign-in card: K mark, title, Continue with Google, email and password, Sign in / Create account toggle, Forgot password, one inline message line.

Section 2, replace the MOTION line:
> - `MOTION_INTENSITY: 4`: motion only where it says something: lines arriving live, status changes, the download progress, and on the home page only, grid cells lighting under a fine pointer. Everything else still.

Section 4, Optima bullet, replace "and for document titles (document page, library rows, print)" with:
> and for document titles (document page, library rows, print) and the home headline and sentence

Section 4, Satoshi bullet, replace "sign-in sentence" with "the sign-in card".

Section 4, scale bullet, replace "· sign-in has no text heading (the logo is the heading)" with:
> · 2.25 home headline on laptop, 1.75 on phone (Optima 500)

Section 5, replace the Motion bullet:
> - Motion (Motion, `motion/react`): new lines fade and rise 6px with a 40ms stagger when a page turns from Reading to done; status label crossfades; download progress bar. All collapse to instant under `prefers-reduced-motion`. No Magic UI components needed. Home background: React Bits CursorGrid (`@react-bits/CursorGrid-TS-TW`, WebGL), lines style, ink at 6%, cells under a fine pointer lit in primary, no spotlight, pulses, ambient or intro; static on coarse pointers and reduced motion; renders nothing without WebGL2.

Section 5, replace "sign-in both" in the primary-size bullet with "home and sign-in card both".

Section 5, replace the Logo bullet and add two bullets after it:
> - Logo: small mark + wordmark at the left of the home page and of every header (linking to the library once signed in); K mark at the top of the sign-in card.
> - Home: offset two columns on laptop (text 5/12, before and after 7/12 with the typeset panel overlapping the photo), steps as a hairline-ruled ordered list below; one column on phone with Get started in the bottom bar.
> - Sign-in card: shadcn Dialog, centered, max 400px on laptop; bottom sheet, full width, below 768 px.

Section 6, replace the first bullet:
> - Hero sections, marketing blocks, or feature grids anywhere except the one home page, which has exactly: headline, sentence, Get started, the before and after, and the three steps. No more sections get added to it.
