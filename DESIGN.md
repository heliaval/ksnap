# DESIGN.md: kSnap

Single source of visual direction for every UI pass. Specs and plans reference this file; they do not copy it.
Spec: `docs/superpowers/specs/2026-11-26-ksnap-design.md`.

## 1. Overview

**Purpose and audience.** Anyone with paper to turn into clean digital text: homework and worksheets (the origin case, often cursive with math), notes, receipts, forms. They snap pages on the phone and finish on the laptop: check the transcription, fix a line, save as PDF or copy. It must be understandable at first sight with no homework-specific wording, calm, legible, and fast to scan.

**Sitemap.**
- `/` Home for everyone: what kSnap does in a headline and one sentence, three steps, and a sign-in card opened from the corner "Sign in" button or "Get started" (Google, or email and password). Signed-in users see the same page with "Open library" in place of "Sign in" and "Get started"; the top-left logo on every screen returns here.
- `/docs` Library: the user's documents, newest first, and "New document".
- `/docs/:id` Document: pages in order; each page shows its photo and its transcribed lines; Add page; Export.
- Print layout: the document page under print media (title, subject, lines; no chrome, no photos).

Links: Home → sign-in card → Library → Document; Document has a back link to Library; Export opens the browser print dialog.

**Key user flows.**
0. First visit: Home → Get started (or Sign in) → sign-in card → Continue with Google, or email and password (Sign in, or Create account; Forgot password sends a reset email) → Library.
1. Phone capture: Library → New document → Add page → camera → page appears as "Reading" → lines appear → Add page again.
2. Laptop review: Library → open the same document → pages and lines arrive live → edit a line inline → Export → Save as PDF.
3. On-device turn-on (once per laptop): Document → "Turn on on-device AI" → download progress → done.
4. Fix a line: a line that won't render shows the error → Fix LaTeX → fixed line, labelled "Fixed on device" or "Fixed in cloud".

**Content per page.**
- Home: small K mark and wordmark top left, Sign in top right; centered headline "Snap!" and a sentence naming what to photograph and that it becomes clean, readable, typeset text (which AI runs where is said by the steps, not a separate line); Get started and a quiet "How it works" button that starts a short walkthrough (the page blurs except the active step box; the boxes keep their size and the step's longer explanation types out once as big plain text above all three, no box; plain "Click or tab to continue" text at the bottom ("Tap to continue" on touch); a click or Tab moves to the next step and the last one closes; Escape closes; the step boxes never change size); three steps (Snap, Read in cloud, Finish on device) with where-it-ran labels; a MicroSlats background. No sample page, no label above the headline.
- Sign-in card: K mark, title, Continue with Google, email and password, Sign in / Create account toggle, Forgot password, one inline message line.
- Library: a chat-style flow. A profile picture button top right (the Google photo, initials as fallback) opens a small menu (name and email, Home, Sign out); there is no New document button. Idle: a short heading "What are you looking for?", the centered prompt bar (Gemini Nano on the device does the finding; a plus button adds a new document from a photo or file; a rotating one-line status with a dot says whether the model is on this device or the cloud), two or three example prompt chips, then "Your documents" (title, subject, page count, last edited). After a question: the latest question as a message on the right and kSnap's answer on the left (the existing result texts and rows with why they matched); Clear returns to idle. On phones the prompt bar is docked at the bottom like a chat app. Empty library: an "Add your first document" action (no bar until there are documents).
- Document: title and subject (editable), a "Show as" menu beside the type, the document-type view (below), per-page block: photo, status, lines (each line: label, text with rendered math, kind marker printed/handwritten, where-it-ran label when AI touched it); Add page; Export; on-device status. Document-type views: sticky note (a square mint note card with the text and tags), homework (a ruled strip with subject, assignment and questions answered above the typeset page), gift card, pass or ticket, and receipt (the photo cropped to the item and shown at its shape, a few editable fields beside it). Gift card photos are blurred and long numbers masked until Show. Page photos: when the cloud read found the paper's outline, the photo is shown straightened on this device with a "Straightened | Original" switch under it (default Straightened, two 44px outline buttons, caption "Outline found in the cloud, straightened on this device" while Straightened is shown); no switch when no outline was found. The photo box keeps its size while the straightening computes, and gift card blur applies to both views.
- Print: title, type, date, lines in order grouped by label. Printed lines in the muted ink, handwritten lines in full ink. Table rows (receipt items) print as aligned columns. Sticky notes print as their note card; homework adds its strip; gift cards, passes and receipts print the cropped image and fields above the lines (gift card blurred and masked).

**Scope.** First version: everything above. Later: sharing, offline reading, diagrams converted, dark mode, native apps.

## 2. Dials

- `DESIGN_VARIANCE: 6`: considered, offset layout (photo and text side by side with unequal widths), never experimental; it is a weekly tool.
- `MOTION_INTENSITY: 4`: motion only where it says something: lines arriving live, status changes, the download progress, and on the home page only, the slat background rippling and lighting under a fine pointer, and the How it works walkthrough (blur overlay and a one-shot typewriter caption; no typing under reduced motion). Everything else still. Brand marks (Firebase in its official colours, Gemini in the foreground colour) are an exception to the no-colour-outside-palette rule and appear only inline in the walkthrough caption.
- `VISUAL_DENSITY: 5`: daily-app spacing; a transcription page carries a lot of text and must stay readable next to the photo.

## 3. Color scheme

Palette: nice-color-palettes **#92**, original colors `#fcfef5` `#e9ffe1` `#cdcfb7` `#d6e6c3` `#fafbe3` (warm white, mint, khaki grey, sage, cream), chosen by the user from the palette draw on 2026-11-28 for a clean near-white background. It replaces #460 ("460 with more contrast"). The palette has no dark colors, so the ink and the one accent are added neutrals derived from its green hue; every addition is listed below.

Mode: **light only** (the product imitates paper and prints to paper).

| Token | Value | Source | Use |
|---|---|---|---|
| `--background` | `#fefffa` | `#fcfef5` lightened toward white (user: cleaner, more like an Apple site) | page background |
| `--foreground` | `#1b2117` | added dark green-black ink | body text, handwritten answers |
| `--card` | `#ffffff` | added neutral | page panels |
| `--card-foreground` | `#1b2117` | as foreground | |
| `--popover` | `#ffffff` | added neutral | menus, dialogs |
| `--popover-foreground` | `#1b2117` | | |
| `--primary` | `#2f4a2e` | added deep green (hue of `#d6e6c3`, darkened) | primary button, focus, "on device" label |
| `--primary-foreground` | `#fefffa` | as background | text on primary |
| `--secondary` | `#d6e6c3` | palette, unchanged | "in cloud" label fill, selected row |
| `--secondary-foreground` | `#1b2117` | as foreground | text on sage |
| `--accent` | `#e9ffe1` | palette, unchanged | hover rows |
| `--accent-foreground` | `#1b2117` | | |
| `--muted` | `#e4e6cf` | added tint between `#cdcfb7` and the paper | skeletons, inactive fills |
| `--muted-foreground` | `#565d4b` | `#cdcfb7` hue, deepened | printed question text, metadata |
| `--khaki` | `#5f6445` | `#cdcfb7` hue, deepened | "printed" kind marker, secondary icons |
| `--border` | `#cdcfb7` | palette, unchanged | dividers |
| `--input` | `#8b9078` | `#cdcfb7` hue, deepened | input outlines (3:1 UI contrast) |
| `--ring` | `#2f4a2e` | as primary | focus ring |
| `--destructive` | `#a3352b` | added functional red | render errors, delete |
| `--destructive-foreground` | `#fefffa` | as background | |

Adjusted and added colors (original → used): `#cdcfb7` → `#565d4b` (text), `#5f6445` (markers), `#8b9078` (input outline); the tint `#e4e6cf` between `#cdcfb7` and `#fcfef5`; `#fafbe3` is kept in the palette record but not used as a token; ink `#1b2117`, primary `#2f4a2e`, white card `#ffffff` and red `#a3352b` are additions. `#fcfef5` is lightened to `#fefffa` for the background and text-on-color; `#e9ffe1`, `#d6e6c3` and `#cdcfb7` are used unchanged.

Contrast pairs (WCAG AA, computed): foreground on background 16.37:1, on card 16.45:1; muted-foreground on background 6.82:1, on card 6.86:1, on muted 5.39:1; primary-foreground on primary 9.77:1; secondary-foreground on secondary 12.51:1; foreground on accent 15.55:1; khaki on background 6.16:1; destructive on background 6.74:1; destructive-foreground on destructive 6.74:1; input outline on background 3.29:1 (UI, needs 3:1); primary on background 9.77:1.

How colors are used: the screen is mostly near-white and dark green-black ink. Deep green means "on device"; pale sage means "in cloud" (the two are told apart by lightness and by their text labels); red means "won't render". No gradients. No color used for decoration.
The sticky note is the one filled surface: `--accent` `#e9ffe1` with a 1px `--border` `#cdcfb7`; no yellow.

## 4. Typography

- Page text, Optima: **kSnap Optima** (self-hosted from the user's Optima files; fallback Optima, Candara, Segoe UI). Used for transcribed lines on screen and in print and for document titles (document page, library rows, print) and the home headline and sentence. Tailwind `font-page`. Optima Regular has no `²` glyph; printed math falls back to the fallback stack for those characters.
- Interface, Satoshi: **Satoshi** (self-hosted, fontshare.com, ITF Free Font License). Buttons, labels, menus, metadata, search, toasts, the sign-in card. Tailwind `font-sans`. Chosen by the user on 2026-11-28 over Mona Sans.
- Aligned numbers and labels: **Geist Mono** (`@fontsource-variable/geist-mono`): line labels in the gutter, page numbers, prices and quantities (tabular figures), timings, the line editor textarea.
- Math: KaTeX's own fonts, at 1.05em of the surrounding text.
- Scale (rem): 0.8125 metadata · 0.9375 UI body · 1 transcription lines (Optima runs small) · 1.125 page headings · 1.75 document title · 2.25 home headline on laptop, 1.75 on phone (Optima 500).
- Weights: Satoshi 400 body, 500 labels and buttons, 700 page headings. Optima 400 printed lines, 500 handwritten lines and library row titles, 700 document title.
- Printed lines: Optima 400, muted-foreground. Handwritten lines: Optima 500, foreground. Line height 1.6. The weight and ink difference is how the two kinds read apart, on screen and in print.
- Logo: small mark + wordmark at the left of the home page and of every header (linking to the library once signed in); K mark at the top of the sign-in card.
- Home: one centered column on laptop and phone: headline, sentence, Get started and a quiet "How it works" link; the three steps as a hairline-ruled ordered list below; Get started also sits in the bottom bar on phone. The background fills the page behind the content.
- Sign-in card: shadcn Dialog, centered, max 400px on laptop; bottom sheet, full width, below 768 px.

## 5. Layout approach

- Desktop document: a two-column page per sheet, photo in a narrower left column (about 5/12, sticky while its lines scroll), lines in the wider right column. Mobile: single column, photo collapsed to a thumbnail strip that expands on tap.
- Document-type views sit between the title block and the pages. Scanned shapes: cropped image about 7/12 and fields 5/12 on laptop, stacked on phone; the image is stretched to the item's shape (gift card 1.586:1, ticket long, receipt tall and narrow). Sticky notes: square, max 22rem, wrapping in a row.
- Library: rows separated by hairlines, not cards. Each row: title, subject, page count, last edited.
- One radius: 6px for everything (buttons, inputs, panels, labels). No pills, with one exception by the user's choice: the buttons on the home page and in its sign-in card are fully rounded (pills; the home page's How it works button is a specular edge-light pill, an exception to the plain outline pill, and falls back to the outline without WebGL), and the Library prompt bar and message bubbles have a 16px radius (the bar is a borderless `--muted` fill; the focus ring shows only while the field has focus), the example prompt chips under the bar are pills, and the profile picture is a circle; everything else inside the app stays 6px.
- Elevation: panels are flat `--card` on `--background` with a 1px `--border`; no drop shadows except the popover/dialog default, tinted, small.
- Line labels (problem numbers like "15", "18b") sit in a narrow mono gutter to the left of the line text, like a margin note.
- Print: single column, generous margins, no labels about where AI ran. Photos only in the scanned-shape views (gift card, pass or ticket, receipt), cropped to the item.
- Motion (Motion, `motion/react`): new lines fade and rise 6px with a 40ms stagger when a page turns from Reading to done; status label crossfades; download progress bar. All collapse to instant under `prefers-reduced-motion`. No Magic UI components needed. Home background: React Bits MicroSlats (`ogl`, WebGL2), swell preset in sage `#d6e6c3` with glints toward mint `#e9ffe1` on a transparent background so the page shows through; ripples and lights under a fine pointer; static on coarse pointers and reduced motion; draws nothing without WebGL2.
- Icons: Phosphor (`@phosphor-icons/react`), stroke weight "regular", one family.
- Primary size per screen: adding pages phone-first; library, search, document review and print laptop-first; home and sign-in card both.
- Phone (below 768 px): the main action sits in a fixed bottom bar (Library: New document; Document: Add page + Export), on --card with a 1px top border and the safe-area inset. Preview print is laptop only.
- Touch: on coarse pointers every button and link target is at least 44 x 44 px. A tap on a line opens its editor unless text inside it is selected; the edit pencil is always visible on touch devices.
- Logo: large K mark + wordmark on sign-in; small mark + wordmark at the left of every header, linking to the library.

## 6. Anti-patterns to avoid

- Hero sections, marketing blocks, or feature grids anywhere except the one home page, which has exactly: headline, sentence, Get started with a quiet "How it works" link, and the three steps, over the slat background. No sample page, no label above the headline, and no more sections get added to it.
- Cards on a grid for the library.
- Purple/blue gradients, glows, glassmorphism. Two exceptions, by the user's choice: the three-steps panel on the home page is frosted (translucent near-white, background blur, 1px border, 6px radius, no glow, gradient or shadow), and gift card photos carry a CSS blur until Show, for privacy, not decoration.
- Spinners for page reading; use a skeleton shaped like lines.
- Colored status dots; the where-it-ran label is a small text label on sand or slate. One exception, by the user's choice: the Library prompt bar's connection line has a small dot (deep green `--primary` when connected to the device model, muted when on the cloud model or offline).
- Eyebrow labels above headings.
- Em-dashes in any UI string.
- Default shadcn look: change radius, tokens, and spacing on every pulled component.
- Changing the student's words in any UI path (the editor never auto-rewrites; see the spec's anti-goals).
- Adding colors outside this file.
