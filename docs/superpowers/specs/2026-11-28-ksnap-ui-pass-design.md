# kSnap UI pass: design

Date: 2026-11-28. Branch: `ksnap-v1`. Deadline: deployed by 2026-11-29 evening (hackathon closes 2026-11-30 14:00 PT).
Direction source: `DESIGN.md` (palette #460, light only, dials VARIANCE 6 / MOTION 4 / DENSITY 5). This spec changes DESIGN.md sections 4 and 5 only, with the replacement text below; everything else in DESIGN.md stands.
Parent spec: `docs/superpowers/specs/2026-11-26-ksnap-design.md` (its section 8, per-type cards, is out of scope here).

## User decisions (2026-11-28, "Yes to all")

1. UI sans: **Satoshi** (from fontshare.com, the official source), confirmed against a one-page specimen of Optima + Satoshi vs Optima + Mona Sans before the swap is built. The user may switch to Mona Sans at that stop.
2. Optima for transcribed lines (screen and print) and document titles. Printed lines: Optima Regular, muted ink. Handwritten lines: Optima Medium, full ink. Geist Mono stays for line labels, page numbers, prices, timings.
3. Primary size per screen: adding pages phone-first; library, search, document review, print laptop-first; sign-in both. No separate wireframe pass: the live board (`/wireframes/board`) is reviewed at both sizes after the build.
4. Phone: bottom action bar for the main action, tap a line to edit it, 44 px minimum tap targets.
5. Logo: large K mark + KSNAP wordmark on sign-in; small mark + wordmark in every header. Favicon and app icons unchanged until the user says.
6. Scope: fonts, logo in the app, phone changes, Apple-guidelines fixes across Sign in, Library, Document, print. Light mode only. Out: per-type cards, dark mode.

Licensing note (user's call, recorded): the Optima files came with no license and the site is public on Firebase Hosting. Satoshi's Fontshare license allows free use. Belleza (OFL) is the named fallback face if Optima has to come out.

## Goals

- The app reads as kSnap at first sight: the K mark in the chrome, Optima on the paper, a sans with character on the controls.
- The transcription looks like a clean copy of the page: Optima lines on screen and in print, the printed/handwritten split kept by weight and ink.
- A phone user can do the phone job (open a document, add pages, check a line, fix it) one-handed: main action at the bottom, every target at least 44 px, editing by tap.
- The apple-design review checklist passes on every screen at 375 px and 1280 px.

## Non-goals

- Per-type document cards, dark mode, new pages or routes, data or AI changes, favicon/app icon swap, a new wireframe pass, any new animation beyond what DESIGN.md already lists.

## Audit of today's screens (code level)

- Type: Geist everywhere (`index.css` `--font-sans`), so the app looks like every Vercel-template app. Product name is plain "kSnap" text in `AppHeader.tsx` and an `h1` in `SignInScreen.tsx`.
- Phone: "New document" sits in the header top right (`LibraryScreen.tsx`); "Add page" is a 5.25rem tile at the end of the thumbnail strip at the top of the document (`DocumentScreen.tsx`); Preview print and Export crowd the phone header.
- Touch: shadcn sizes are 24 to 36 px tall (`ui/button.tsx` `xs` h-6, `sm` h-7, default h-8). "Show photo" is `xs`. The line edit pencil is `icon-xs` (24 px) and only shows on hover, and editing otherwise needs a double-click (`LineView.tsx`), so a phone cannot edit a line.
- Header back link "Library" is 13 px text with no padded target.
- Good and kept: hairline library rows, offset photo/lines grid, mono gutter, skeleton lines, reduced-motion handling, AA contrast tokens.
- `index.html` points at `/favicon.svg`, which `app/public` does not contain (404 today). Left alone: the favicon is out of scope until the user says.

## Approaches considered

**A. Token-level swap plus targeted component edits (chosen).** Fonts as `@font-face` in the one global stylesheet, a new `--font-page` token next to `--font-sans` and `--font-mono`, applied to the four places that show page text (LineView, PrintView, document title, library row title). Touch sizes added to the existing `ui/button.tsx` variants with Tailwind's `pointer-coarse:` variant. Bottom bars as a few classes inside the two existing screens. Smallest diff, nothing new to maintain, works with the board for free because the board renders the same screens.

**B. A shared phone layout shell component** (header, bottom bar, safe-area handling) used by every screen. Cleaner if there were many screens; with two screens that have a bottom bar it is an abstraction with two callers and moves code that works. Rejected under the ponytail ladder.

**C. Global CSS rule for 44 px on every interactive element under `pointer: coarse`.** One line, but it also inflates tag chips, inline links and the textarea, and breaks the thumbnail strip. Rejected for per-variant sizing in A.

## Design

### Fonts

- Self-hosted, files under `app/src/assets/fonts/` so Vite fingerprints them; `@font-face` rules in `app/src/index.css` (no new CSS file). `font-display: swap`.
- Family `kSnap Optima`: 400 (`OPTIMA.TTF`), 500 (`Optima Medium.ttf`), 700 (`OPTIMA_B.TTF`), 400 italic (`Optima_Italic.ttf`). TTF kept unless a woff2 conversion is available without adding a repo dependency.
- Family `Satoshi`: the variable woff2 from the official fontshare.com download (weights 300 to 900). The fontke.com mirror file is not used.
- Tokens: `--font-sans: "Satoshi", ui-sans-serif, system-ui, sans-serif`; `--font-page: "kSnap Optima", Optima, Candara, "Segoe UI", sans-serif` (Tailwind utility `font-page`); `--font-mono` unchanged. `@fontsource-variable/geist` import and dependency removed; `@fontsource-variable/geist-mono` stays.
- If the user picks Mona Sans at the specimen stop: the variable woff2 from the official github.com/github/mona-sans release replaces Satoshi in the same slot; nothing else changes.

### Logo

- Copy `ksnap-mark.svg` and `ksnap-wordmark.svg` (dark variants) from the brand scratchpad into `app/src/assets/brand/`. The white variants are not needed (light only).
- Sign-in: mark at 56 px tall above the wordmark (wordmark about 20 px cap height), then the existing sentence and button, in the existing left-ruled block. The `h1` stays for screen readers ("kSnap") with the images `alt=""` beside it, or the image carries `alt="kSnap"` inside the `h1`.
- Header: mark 20 px + wordmark at 12 px cap height, one link to `/docs` with accessible name "kSnap, Library".

### Phone (below `md`, 768 px)

- Library: "New document" moves from the header into a fixed bottom bar (full-width primary button, 48 px tall). Header keeps it at `md` and up. Sign out stays in the header.
- Document: fixed bottom bar with "Add page" (camera, primary, flex-1) and "Export" (outline). Header on phone shows back + logo only; "Preview print" is laptop only (print preview is laptop-first). The Add page tile leaves the thumbnail strip.
- Bottom bars: `--card` background, 1px top `--border`, padding includes `env(safe-area-inset-bottom)`; `index.html` viewport gets `viewport-fit=cover`. Page content gets bottom padding so the last row is never under the bar.
- Tap-to-edit: a click/tap on a line's text opens the editor, unless the user has a text selection inside that line (so laptop users can still select and copy). Double-click no longer needed. The pencil shows always on `hover: none` devices and is 44 px there.
- Touch sizes: on `pointer: coarse`, every `Button` size is at least 44 px tall (icon sizes 44 x 44). Desktop sizes unchanged. The header back link gets a 44 px padded hit area on coarse pointers.

### Apple-guidelines review

Run the apple-design review checklist on Sign in, Library (empty, list, searching, results, none), Document (reading, done, error, editing, fix), print preview, at 375 x 812 and 1280 x 800 via the board. Fix: contrast below AA, targets below 44 px on coarse pointers, missing focus rings, text that does not scale with browser zoom to 200%, motion not honoring reduced motion. Its dark-mode and system-font suggestions are skipped (DESIGN.md wins). Ends with the DESIGN.md dial check and anti-slop list.

## Proposed replacement for DESIGN.md section 4 (Typography)

```markdown
## 4. Typography

- Page text, Optima: **kSnap Optima** (self-hosted from the user's Optima files; fallback Optima, Candara, Segoe UI). Used for transcribed lines on screen and in print, document titles (document page, library rows, print). Tailwind `font-page`.
- Interface, Satoshi: **Satoshi** variable (self-hosted, fontshare.com). Buttons, labels, menus, metadata, search, toasts, sign-in sentence. Tailwind `font-sans`.
- Aligned numbers and labels: **Geist Mono** (`@fontsource-variable/geist-mono`): line labels in the gutter, page numbers, prices and quantities (tabular figures), timings, the line editor textarea.
- Math: KaTeX's own fonts, at 1.05em of the surrounding text.
- Scale (rem): 0.8125 metadata · 0.9375 UI body · 1 transcription lines (Optima runs small) · 1.125 page headings · 1.75 document title · sign-in has no text heading (the logo is the heading).
- Weights: Satoshi 400 body, 500 labels and buttons, 700 page headings. Optima 400 printed lines, 500 handwritten lines and library row titles, 700 document title.
- Printed lines: Optima 400, muted-foreground. Handwritten lines: Optima 500, foreground. Line height 1.6. The weight and ink difference is how the two kinds read apart, on screen and in print.
- Logo: the K mark and the KSNAP wordmark (tracked 0.2em) are images, never set in a font in the UI.
```

## Proposed additions to DESIGN.md section 5 (Layout approach)

```markdown
- Primary size per screen: adding pages phone-first; library, search, document review and print laptop-first; sign-in both.
- Phone (below 768 px): the main action sits in a fixed bottom bar (Library: New document; Document: Add page + Export), on --card with a 1px top border and the safe-area inset. Preview print is laptop only.
- Touch: on coarse pointers every button and link target is at least 44 x 44 px. A tap on a line opens its editor unless text inside it is selected; the edit pencil is always visible on touch devices.
- Logo: large K mark + wordmark on sign-in; small mark + wordmark at the left of every header, linking to the library.
```

## Verification

- Logic (tap-to-edit, selection guard): vitest, TDD.
- Visual: `npm run dev`, board at 375 and 1280 px, apple-design checklist, DESIGN.md dial check; print preview in Chrome.
- `npm test`, `npx tsc -b`, `npm run build` clean before each task is reviewed.
