# DESIGN.md: kSnap

Single source of visual direction for every UI pass. Specs and plans reference this file; they do not copy it.
Spec: `docs/superpowers/specs/2026-11-26-ksnap-design.md`.

## 1. Overview

**Purpose and audience.** Anyone with paper to turn into clean digital text: homework and worksheets (the origin case, often cursive with math), notes, receipts, forms. They snap pages on the phone and finish on the laptop: check the transcription, fix a line, save as PDF or copy. It must be understandable at first sight with no homework-specific wording, calm, legible, and fast to scan.

**Sitemap.**
- `/` Sign in (Google). Signed-in users go straight to `/docs`.
- `/docs` Library: the user's documents, newest first, and "New document".
- `/docs/:id` Document: pages in order; each page shows its photo and its transcribed lines; Add page; Export.
- Print layout: the document page under print media (title, subject, lines; no chrome, no photos).

Links: Sign in → Library → Document; Document has a back link to Library; Export opens the browser print dialog.

**Key user flows.**
1. Phone capture: Library → New document → Add page → camera → page appears as "Reading" → lines appear → Add page again.
2. Laptop review: Library → open the same document → pages and lines arrive live → edit a line inline → Export → Save as PDF.
3. On-device turn-on (once per laptop): Document → "Turn on on-device AI" → download progress → done.
4. Fix a line: a line that won't render shows the error → Fix LaTeX → fixed line, labelled "Fixed on device" or "Fixed in cloud".

**Content per page.**
- Sign in: product name, one sentence on what it does, Google sign-in button.
- Library: document rows (title, subject, page count, last edited); empty state inviting the first document.
- Document: title and subject (editable), per-page block: photo, status, lines (each line: label, text with rendered math, kind marker printed/handwritten, where-it-ran label when AI touched it); Add page; Export; on-device status.
- Print: title, type, date, lines in order grouped by label. Printed lines in the muted ink, handwritten lines in full ink. Table rows (receipt items) print as aligned columns.

**Scope.** First version: everything above. Later: sharing, offline reading, diagrams converted, dark mode, native apps.

## 2. Dials

- `DESIGN_VARIANCE: 6`: considered, offset layout (photo and text side by side with unequal widths), never experimental; it is a weekly tool.
- `MOTION_INTENSITY: 4`: motion only where it says something: lines arriving live, status changes, the download progress. Everything else still.
- `VISUAL_DENSITY: 5`: daily-app spacing; a transcription page carries a lot of text and must stay readable next to the photo.

## 3. Color scheme

Palette: nice-color-palettes **#460**, original colors `#353437` `#53576b` `#7a7b7c` `#a39b7e` `#e2c99f` (charcoal, slate, grey, khaki, sand).
User direction: "460 with more contrast". The darker palette colors are deepened, and the paper is a cool near-white so the charcoal ink reads at high contrast.

Mode: **light only** (the product imitates paper and prints to paper).

| Token | Value | Source | Use |
|---|---|---|---|
| `--background` | `#f3f3f1` | added neutral | page paper |
| `--foreground` | `#1f1e21` | `#353437` deepened | body text, handwritten answers |
| `--card` | `#fbfbfa` | added neutral | page panels |
| `--card-foreground` | `#1f1e21` | as foreground | |
| `--popover` | `#fbfbfa` | added neutral | menus, dialogs |
| `--popover-foreground` | `#1f1e21` | | |
| `--primary` | `#3d4154` | `#53576b` deepened | primary button, focus, "on device" label |
| `--primary-foreground` | `#f3f3f1` | | text on primary |
| `--secondary` | `#e2c99f` | palette, unchanged | "in cloud" label fill, selected row |
| `--secondary-foreground` | `#2a2620` | added | text on sand |
| `--accent` | `#ebe9e3` | added neutral tint | hover rows |
| `--accent-foreground` | `#1f1e21` | | |
| `--muted` | `#e7e6e2` | added neutral | skeletons, inactive fills |
| `--muted-foreground` | `#5b5c5d` | `#7a7b7c` deepened | printed question text, metadata |
| `--khaki` | `#6b6449` | `#a39b7e` deepened | "printed" kind marker, secondary icons |
| `--border` | `#d3d1ca` | added neutral | dividers |
| `--input` | `#7a7b7c` | palette, unchanged | input outlines (3:1 UI contrast) |
| `--ring` | `#3d4154` | as primary | focus ring |
| `--destructive` | `#a3352b` | added functional red | render errors, delete |
| `--destructive-foreground` | `#fbfbfa` | | |

Adjusted colors (original → used): `#353437` → `#1f1e21`; `#53576b` → `#3d4154`; `#7a7b7c` → `#5b5c5d` (text only; the original stays for `--input`); `#a39b7e` → `#6b6449` (text and markers only). `#e2c99f` is used unchanged as a fill.

Contrast pairs (WCAG AA, computed): foreground on background 14.93:1, on card 16.02:1; muted-foreground on background 6.03:1, on muted 5.37:1; primary-foreground on primary 9.08:1; secondary-foreground on secondary 9.37:1; khaki on background 5.33:1; destructive on background 6.09:1; destructive-foreground on destructive 6.54:1; input outline on background 3.82:1 (UI, needs 3:1).

How colors are used: the screen is mostly paper and charcoal ink. Slate means "on device"; sand means "in cloud"; red means "won't render". No gradients. No color used for decoration.

## 4. Typography

- UI and transcription text: **Geist** (variable, self-hosted via `@fontsource-variable/geist`). Labels and numbers that align (page numbers, timings): **Geist Mono** (`@fontsource-variable/geist-mono`).
- Math: KaTeX's own fonts, at 1.05em of the surrounding text.
- Scale (rem): 0.8125 metadata · 0.9375 lines and body · 1.125 page headings · 1.5 document title · 2 sign-in heading. Line height 1.6 for transcription lines.
- Weights: 400 body, 500 labels and headings, 600 document title only.
- Printed lines: muted-foreground, 400. Handwritten lines: foreground, 500. Numbers in table rows (prices, quantities) use Geist Mono with tabular figures. The weight and ink difference is how the two kinds read apart, on screen and in print.

## 5. Layout approach

- Desktop document: a two-column page per sheet, photo in a narrower left column (about 5/12, sticky while its lines scroll), lines in the wider right column. Mobile: single column, photo collapsed to a thumbnail strip that expands on tap.
- Library: rows separated by hairlines, not cards. Each row: title, subject, page count, last edited.
- One radius: 6px for everything (buttons, inputs, panels, labels). No pills.
- Elevation: panels are flat `--card` on `--background` with a 1px `--border`; no drop shadows except the popover/dialog default, tinted, small.
- Line labels (problem numbers like "15", "18b") sit in a narrow mono gutter to the left of the line text, like a margin note.
- Print: single column, generous margins, no photos, no labels about where AI ran.
- Motion (Motion, `motion/react`): new lines fade and rise 6px with a 40ms stagger when a page turns from Reading to done; status label crossfades; download progress bar. All collapse to instant under `prefers-reduced-motion`. No Magic UI components needed.
- Icons: Phosphor (`@phosphor-icons/react`), stroke weight "regular", one family.

## 6. Anti-patterns to avoid

- Hero sections, marketing blocks, or feature grids anywhere; the sign-in page is one heading, one sentence, one button.
- Cards on a grid for the library.
- Purple/blue gradients, glows, glassmorphism.
- Spinners for page reading; use a skeleton shaped like lines.
- Colored status dots; the where-it-ran label is a small text label on sand or slate.
- Eyebrow labels above headings.
- Em-dashes in any UI string.
- Default shadcn look: change radius, tokens, and spacing on every pulled component.
- Changing the student's words in any UI path (the editor never auto-rewrites; see the spec's anti-goals).
- Adding colors outside this file.
