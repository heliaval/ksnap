# DESIGN.md: kSnap

Single source of visual direction for every UI pass. Specs and plans reference this file; they do not copy it.
Spec: `docs/superpowers/specs/2026-11-26-ksnap-design.md`.

## 1. Overview

**Purpose and audience.** Anyone with paper to turn into clean digital text: homework and worksheets (the origin case, often cursive with math), notes, receipts, forms. They snap pages on the phone and finish on the laptop: check the transcription, fix a line, save as PDF or copy. It must be understandable at first sight with no homework-specific wording, calm, legible, and fast to scan.

**Sitemap.**
- `/` Home for everyone: what kSnap does in a headline and one sentence, three steps, and a sign-in card opened from the corner "Sign in" button or "Get started" (Google, or email and password). Signed-in users see the same page with "Open library" in place of "Sign in" and "Get started"; the top-left logo on every screen returns here.
- `/docs` Library: the user's documents, newest first; the centered prompt bar adds new documents. The first sign-in runs the Library walkthrough; replay it with the header's Tutorial link or Home's How it works (`/docs?tour=1`).
- `/docs/:id` Document: read the parsed document in Overview, check and correct a selected page in Pages, or add a page, preview, export, and delete.
- Print layout: the document page under print media (title, subject, lines; no chrome, no photos).

Links: Home → sign-in card → Library → Document; Document has a back link to Library; Export opens the browser print dialog.

**Key user flows.**
0. First visit: Home → Get started (or Sign in) → How it works plays to the end (no Skip; Escape stays on Home) → sign-in card → Continue with Google, or email and password (Sign in, or Create account; Forgot password sends a reset email) → Library, with its walkthrough running and forming the sample note. A signed-in user's first Open library in a page load also plays How it works to the end first. How it works started from its own button can be skipped; only a finished viewing counts.
1. Phone capture: Library → New document → Add page → camera → page appears as "Reading" → lines appear → Add page again.
2. Laptop review: Library → open the same document → pages and lines arrive live → edit a line inline → Export → Save as PDF.
3. On-device turn-on (once per laptop): Document → "Turn on on-device AI" → download progress → done.
4. Fix a line: a line that won't render shows the error → Fix LaTeX → fixed line, labelled "Fixed on device" or "Fixed in cloud".

**Content per page.**
- Home: small K mark and wordmark top left, Sign in top right; centered headline "Snap!" and a sentence naming what to photograph and that it becomes clean, readable, typeset text (which AI runs where is said by the steps, not a separate line); Get started and a quiet "How it works" button that starts a short walkthrough (the page blurs except the active step box; the boxes keep their size and the step's longer explanation types out once as big plain text above all three, no box; plain "Click or tab to continue" text at the bottom ("Tap to continue" on touch); a click or Tab moves to the next step and the last one closes; Escape closes; the step boxes never change size); a signed-in user's first Open library click after a full reload starts this walkthrough if it has not been seen during that load, then opens the Library tutorial automatically. Reopening the Library via Home during the same load goes straight to the documents; three steps (Snap, Read in cloud, Finish on device) with where-it-ran labels; a MicroSlats background. No sample page, no label above the headline.
- Sign-in card: K mark, title, Continue with Google, email and password, Sign in / Create account toggle, Forgot password, one inline message line.
- Library: a chat-style flow. A profile picture button top right (the Google photo, initials as fallback) opens a small menu (name and email, Home, Sign out); a quiet "Replay tutorial" text link ("Tutorial" on phones) sits left of it in the header. A quiet collapsible App Check line shows only when the device needs registration. Idle: a short heading "What are you looking for?", the centered prompt bar (Gemini Nano on the device does the finding; a plus button adds a new document from a photo or file; a rotating one-line status with a dot says whether the model is on this device or the cloud); the typing placeholder shows example questions, so there are no prompt chips. Below, "Your documents" with a primary "Add a document" button (plus icon and text, laptop and tablet; it opens the same photo or file picker as the prompt bar's +) and a Cards / List toggle (remembered per device; exactly one of the two shows at a time). On phones the + in the docked prompt bar reads "+ Add" instead. Cards (default): three per row on desktop (two on tablets, one on phones), each a square white mat with a 1px front edge and the page-1 picture inset 10px in a hairline frame, with no second sheet behind it: every card has the same height within a row (one square, a card carrying a suggestion spans two columns at 2:1); tickets and passes are the same square with a perforated stub along the bottom holding the date and seat; gift cards are masked. Everything that is not a full sheet (tickets, passes, sticky notes, receipts, gift cards) leans toward a fine pointer as it comes within about 120px and settles flat when it leaves; full sheets stay flat. Every row and card shows a corrected picture of page 1 (straightened with the cloud outline, tightened slightly so only the paper shows, on white; a small thumbnail stored with the document, filled in once as older documents scroll into view); gift cards show a masked placeholder and never a photo, not even blurred. No tag chips on rows or cards (tags stay in the document's Details; tags and hidden labels feed search). List: the hairline rows, picture at the left, then title, subject, page count, last edited. After a question: the latest question as a message on the right and kSnap's answer on the left (the existing result texts and rows with why they matched); Clear returns to idle. On phones the prompt bar is docked at the bottom like a chat app. Empty library: heading, prompt bar and a quiet line "Add a page with the + button"; after the walkthrough has run on this device, one inert sticky-note card marked Sample (the note the walkthrough added) sits above the line until the first real document arrives. Search answers are always rows. Walkthrough: six steps with the Home blur. The first step keeps the whole prompt bar sharp on desktop and in the phone dock, with a deep green outline around +. The form is inert during the tour. The tour simulates adding the real green lined sticky note: its photo glides into + (no pointer graphic), lands as a card and straightens, its lines are read, then titled and tagged, and on close it settles into the grid as the one Sample. The tour shows Cards whatever the saved view. Then the status line and the bar; no AI call.
- Document: one editable title and underlined Overview and Pages tabs. Overview opens first once a page has been read and puts the type-specific transcription first. Details holds the filing subject, Show as, editable fields, a quiet "Show all labels (N)" control that opens the tags and hidden search labels as one muted comma-separated line in a 1px bordered box (6px radius, `--card`, like the on-device box), and one muted text line saying where filing and the read ran, such as "Filed on device · Page 1 read in cloud · 2.1 s" (the timing in Geist Mono). Empty fields for the chosen Show as type are read once in the cloud; typed values are never replaced. On-device setup appears there only while it needs action; once it is on, the "Filed on device" text says enough. Overview never shows a photo, and only one photo of a page is ever on screen. Pages shows a selected page with its status, line corrections, math repair and Retry. Show scan opens one photo area with the Straightened and Original controls when a usable outline exists. Empty and unread documents open Pages, and page links select their target. Adding a page opens it after it has been saved. Gift card Show and Hide apply across the tabs. Preview and export include all current pages in order and keep gift card content masked.
- Print: title, type, date, lines in order grouped by label. Printed lines in the muted ink, handwritten lines in full ink. Table rows (receipt items) print as aligned columns. Sticky notes print as their note card; homework adds its strip; gift cards, passes and receipts print the cropped image and fields above the lines (gift card blurred and masked).
- Delete: a More menu on each real Library card or row offers Delete (no menu on sample cards). The document page header also offers Delete. Both open the same confirmation: "Delete the document <title>? This removes its pages and photos and can't be undone." A confirmed deletion removes the document and its pages and photos; a failure leaves the document and shows an error.

**Scope.** First version: everything above. Later: sharing, offline reading, diagrams converted, dark mode, native apps.

## 2. Dials

- `DESIGN_VARIANCE: 6`: considered, offset layout (photo and text side by side with unequal widths), never experimental; it is a weekly tool.
- `MOTION_INTENSITY: 4`: motion only where it says something: lines arriving live, status changes, the download progress, and on the home page only, the slat background rippling and lighting under a fine pointer and drifting slowly on its own on phones (still under reduced motion), and the How it works walkthrough (blur overlay and a one-shot typewriter caption; no typing under reduced motion), the Library walkthrough (same blur and typewriter as Home) the proximity lean on non-sheet cards (fine pointers only; 12° tickets and passes, 6° sticky notes, receipts and gift cards) and a 2px hover lift and a faint neutral cursor-following light on every card (static on coarse pointers and reduced motion), and on the Library only a slow black FloatingLines background (few strands, about 17% opacity, 4 wider strands on phones, not interactive, static under reduced motion, nothing without WebGL). Brand marks may also appear in the Library walkthrough caption. Everything else still. Brand marks (Firebase in its official colours, Gemini in the foreground colour) are an exception to the no-colour-outside-palette rule and appear only inline in the walkthrough caption.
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
Exception, paper tints: on Library document cards only, a card takes the colour of the user's real paper from the cloud read, from this fixed table (cream `#f7f3e3`, yellow `#f6efc4`, pink `#f4e4e2`, blue `#e3eaee`, green `#e9ffe1`, orange `#f5e6d6`, grey `#ebebe6`, kraft `#e3d6bf`; white and other use the token fill). They represent paper, not decoration, appear nowhere else, and each holds ink at 4.5:1 or more, muted text included. A yellow sticky note may be yellow on its card; the document page keeps mint.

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
- Document Overview uses Optima for the saved text. Homework keeps numbered prompts, answers and equations together. Receipts use a ruled item table and a clear total. Gift cards use a mint face and tickets use a dashed stub for date, time and seat. Other documents use a plain typeset page. Sticky notes are mint squares up to 22rem wide and wrap in a row. In Pages the scan starts collapsed, then sits beside the selected transcription on laptop and above it on phone.
- Library: Cards view by default, with newest documents first in reading order. List view keeps rows separated by hairlines. Cards are a white mat with a 1px front edge in `--input` at 60%. The picture sits inset 10px inside a 1px `--border` hairline frame, and the paper tint fills that inset area, never the mat. There is no back sheet or outline behind a card. Homework adds a binding margin, receipts have a dashed cut edge, and the ticket uses a perforated stub with its own outlined notches. Fit the whole corrected scan inside the frame; all cards share one height per row. A ticket or pass is always a landscape ticket: it spans two grid columns at the shared row height (one column on phones, still landscape), with the photo whole on a white mat that hugs it, the text block vertically centred beside it, and a perforated stub on the right carrying the date, with the calendar button at the stub's foot; Show scan and More sit in a row at the top right of the ticket body, left of the perforation. The first four tickets draw as the 3D TearTicket; later ones use a flat face with the same layout. On other cards the More menu sits below the scan. Gift card previews stay masked. Ruling is reserved for paper without a scan.
- Library background: React Bits FloatingLines in pure black at low opacity, behind everything, fixed; Home keeps MicroSlats; document pages and print have no background effect.
- One radius: 6px for everything (buttons, inputs, panels, labels). No pills, with one exception by the user's choice: the buttons on the home page and in its sign-in card are fully rounded (pills; the home page's How it works button is a specular edge-light pill, an exception to the plain outline pill, and falls back to the outline without WebGL), and the Library prompt bar and message bubbles have a 16px radius (the bar is a borderless `--muted` fill; the focus ring shows only while the field has focus), and the profile picture is a circle; everything else inside the app stays 6px.
- Elevation: panels are flat `--card` on `--background` with a 1px `--border`. Every Library card can catch a faint neutral white cursor light (12% at the centre, soft-light blend, never warm). Tickets and passes lean up to 12°, sticky notes, receipts and gift cards up to 6°, once a fine pointer comes within about 120px; they settle flat when it leaves. Full sheets never lean. Depth comes only from the lean and the cursor light: no back sheet, no blur, no cast shadow. Touch and reduced motion keep every card flat. Its perforations remain visible at rest.
- Line labels (problem numbers like "15", "18b") sit in a narrow mono gutter to the left of the line text, like a margin note.
- Print: single column, generous margins, no labels about where AI ran. Photos only in the scanned-shape views (gift card, pass or ticket, receipt), cropped to the item.
- Motion (Motion, `motion/react`): new lines fade and rise 6px with a 40ms stagger when a page turns from Reading to done; status label crossfades; download progress bar. All collapse to instant under `prefers-reduced-motion`. No Magic UI components needed. Home background: React Bits MicroSlats (`ogl`, WebGL2), swell preset in sage `#d6e6c3` with glints toward mint `#e9ffe1` on a transparent background so the page shows through; ripples and lights under a fine pointer; on phones (under 768 px or a coarse pointer) larger slats (14 x 40, gap 5) drift slowly at 0.25 speed with no pointer input and a device pixel ratio cap of 1.5 (1 on 4 cores or fewer); static under reduced motion; draws nothing without WebGL2.
- Icons: Phosphor (`@phosphor-icons/react`), stroke weight "regular", one family.
- Primary size per screen: adding pages phone-first; library, search, document review and print laptop-first; home and sign-in card both.
- Phone (below 768 px): the main action sits in a fixed bottom bar (Library: the docked prompt bar, whose + reads "+ Add"; Document: Add page, Preview print and Export), on --card with a 1px top border and the safe-area inset.
- Touch: on coarse pointers every button and link target is at least 44 x 44 px. A tap on a line opens its editor unless text inside it is selected; the edit pencil is always visible on touch devices.
- Logo: large K mark + wordmark on sign-in; small mark + wordmark at the left of every header, linking to the library.

## 6. Anti-patterns to avoid

- Hero sections, marketing blocks, or feature grids anywhere except the one home page, which has exactly: headline, sentence, Get started with a quiet "How it works" link, and the three steps, over the slat background. No sample page, no label above the headline, and no more sections get added to it.
- A grid of identical cards: Library cards differ by type in size and face. Cards and rows on screen at the same time.
- Purple/blue gradients, glows, glassmorphism. Two exceptions, by the user's choice: the three-steps panel on the home page is frosted (translucent near-white, background blur, 1px border, 6px radius, no glow, gradient or shadow), and gift card photos carry a CSS blur until Show, for privacy, not decoration.
- Spinners for page reading; use a skeleton shaped like lines.
- Colored status dots; the where-it-ran label is a small text label on sand or slate. One exception, by the user's choice: the Library prompt bar's connection line has a small dot (deep green `--primary` when connected to the device model, muted when on the cloud model or offline). Exception, Document page only: Details says where filing and the read ran in plain muted text, and its tags and labels are plain text, not chips; Home, the Library sample, the tutorial, line fixes and group suggestions keep their labels.
- Tag chips on Library rows or cards; thick borders or cast shadows on cards; coloured or gradient strands, interactive or bright backgrounds behind the Library, and background effects on document pages; example prompt chips under the bar.
- Eyebrow labels above headings.
- Em-dashes in any UI string.
- Default shadcn look: change radius, tokens, and spacing on every pulled component.
- Changing the student's words in any UI path (the editor never auto-rewrites; see the spec's anti-goals).
- Adding colors outside this file.
- Two versions of the same photo on screen at once; a chip row under the document title; the on-device AI box once it is on; empty "Not found" fields in the reading view; the table, counter or any surface around the paper in a card, scan frame or straightened view (everything outside the paper is white; only Pages → Original shows the untouched photo).
