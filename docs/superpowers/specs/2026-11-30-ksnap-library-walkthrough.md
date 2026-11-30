# kSnap Library walkthrough and paper objects: design

Status: agreed 2026-11-29 (direction change relayed by the orchestrator, answers given).
Supersedes `docs/superpowers/specs/2026-11-30-ksnap-tutorial.md` sections 2.1 (replay entries), 2.3 (structure), 3 (tutorial screen) and 4 (Table view). Still valid from that spec: 2.2 (scripted demo, no AI call), 2.4 (`users/{uid}.tutorialDone` + localStorage mirror, already built in `app/src/data/profile.ts`), 2.5 (App Check never needed), 2.6 (assets in `app/src/assets/tutorial/`, placeholder until present), section 6 (rules, already built).
Visual authority: `DESIGN.md`. Deadline Nov 30 2026 2:00 PM PT.

## 1. User words (verbatim)

"as in it should occur on this screen just without the columns and it would have similar blurring mechanics to the how this works on the home page. it would walk through adding the first document. also did you implement the pseudo-3d layout is? for extra clarification, it occurs either under or arround the textbox and appears as different 2d objects. there shouldn't be a new document only screen in general."

Earlier: "interactive tutorial explaining all parts of the app, including a small demo ... expect me to send assets like a simple sticky note"; "the effect doesn't need to be too crazy perhaps simple parallax and a texture from texturelabs".

## 2. What changes

1. **No separate tutorial screen.** `/tutorial` and its two-column `TutorialScreen` go away. `/tutorial` redirects to `/docs?tour=1` so old links work.
2. **Walkthrough on the real Library**, using the Home "How it works" mechanic: blur overlay over everything (`fixed inset-0 z-40 bg-background/60 backdrop-blur-xl`), the explained element lifted above it (`relative z-50`, `bg-background`, 1px `ring-border`, its own radius), a caption typed above in Optima with `Typewriter` (brand marks `{firebase}` `{gemini}` allowed, DESIGN.md dial exception), "Click or tab to continue" / "Tap to continue" at the bottom, Skip top right. Tab / ArrowRight continue (first press finishes typing), Shift+Tab / ArrowLeft go back, Escape closes, click anywhere continues. Under reduced motion the caption is instant and the sample note shows its final frame.
3. **Table view and the Table / Concise toggle are removed** from the document page. The document page is back to its single layout and is not called "Concise" anywhere.
4. **Empty Library** looks like the normal Library minus the list: heading "What are you looking for?", the prompt bar with its + button and status line, the example chips, and a quiet line "Add a page with the + button." The old "No documents yet / Add your first document / Take the tour" block goes away.
5. **Paper objects (should-have):** the user's documents appear as small flat 2D paper objects under and around the prompt bar, layered, with simple pointer parallax; a click opens the document.

## 3. Walkthrough

**When:** automatically once on `/docs` when `tutorialSeen(uid)` is false; on demand with `/docs?tour=1`. Replay entries: account menu "Tutorial" (links to `/docs?tour=1`) and, for signed-in users, Home "How it works" (navigates to `/docs?tour=1`). Finish or Skip: `markTutorialSeen(uid)` (not awaited) and the `tour` param is removed with `replace`. Works with or without documents.

**What it touches:** nothing is saved except the seen flag; no AI call, no upload, no Firestore write. While it runs the header, search and list are `inert`; the lifted element is shown, not usable.

**Steps** (targets marked with `data-walk`; caption copy is final after one `no-ai-slop` pass; no em dashes):

| # | Target | Caption |
|---|---|---|
| 1 | `add`: the + button in the prompt bar | Start here. The + button adds a photo or file of any page: homework, a receipt, a sticky note. |
| 2 | `sample`: sample sticky note slides in under the bar and shows skeleton lines, then its lines rise with a "Read in cloud" label | {firebase}Firebase AI Logic sends the photo to {gemini}Gemini in the cloud, which reads every line, handwriting and math included. |
| 3 | `sample`: the note gains a title, two tags and "Filed on device" | Back on this device, {gemini}Gemini Nano names it, tags it, and suggests grouping pages that belong together. |
| 4 | `sample`: an "Open" affordance on the note pulses once | Open a document to straighten the photo, fix any line, and save a clean PDF. Labels always say where AI ran. |
| 5 | `status`: the status line under the bar | This line says where the model runs right now: on this device, or in the cloud. |
| 6 | `bar`: the whole prompt bar | Ask for anything in plain words, like "receipts from last week". The search runs on this device. |

The sample note is a local preview only: it renders in a slot directly under the chips (above "Your documents" when there are documents) for steps 2 to 4 and disappears when the walkthrough ends. It uses `app/src/assets/tutorial/sticky-note.svg` (or `.png`) through the existing `tutorialAsset()` when present, else the token placeholder (square `--accent` fill, 1px `--border`, 6px radius, Optima lines). Its text is canned sample text, labelled "Sample" in muted text.

**Caption placement:** fixed near the top of the viewport (`top` about 18vh on laptop, 12vh on phone), centred, max 48rem, Optima 1.5rem / 1.875rem like Home, above every target. On phones the prompt bar is docked at the bottom, so caption and target never overlap.

**Shared code:** Home and Library use one walkthrough piece (state, keys, focus, overlay, caption, continue, Skip) extracted from `HomeScreen.tsx`, so the two behave the same.

## 4. Paper objects (should-have)

- **Where:** in a band around the prompt bar on laptop (two objects left of the bar column, two right, up to three in a row below the chips), all inside `max-w-6xl`. On phones (below 768px) they are a single static row that scrolls sideways under the chips. Up to 7 objects: the most recent documents.
- **Shapes** by `doc.docTypeUser ?? detectedType([], doc.subject)`, drawn with tokens only, each with the title in small Optima (truncated): sticky note (square, `--accent`, 1px `--border`); receipt (tall narrow `--card`, a dashed `--border` bottom edge); ticket or pass (long `--card` with a 1px dashed `--border` stub line); homework (`--card` with three 1px `--border` rule lines); gift card (1.586:1 `--card`, masked "•••• " text, never the number); other (plain `--card` sheet). Each sits at a small fixed angle from a list of five (-4, -2, 0, 2, 3 degrees), assigned by position, not random.
- **Depth:** overlap, a 2px solid `--border` paper-edge rectangle offset behind each object (not box-shadow), and the parallax. No gradients, shadows or glow.
- **Parallax:** objects in two layers move up to 6px and 12px opposite the pointer (Motion `useMotionValue` + `useSpring`, stiffness 120, damping 20), translate only; hover or focus lifts an object 4px. Static on coarse pointers and under reduced motion.
- **Texture:** the procedural greyscale grain tile now in `TableView.tsx` (moved to a shared module) on each object at `mix-blend-multiply` about 10% opacity; a texturelabs file dropped at `app/src/assets/table-texture.{webp,jpg}` still overrides it. Titles keep AA contrast (ink on card is 16.45:1; a 10% multiply grain stays far above 4.5:1).
- **Interaction:** each object is a link to `/docs/:id` named "Open <title>", in tab order before the search field. 44px minimum on coarse pointers.
- **Empty library:** three sample objects (sticky note, receipt, ticket) labelled "Sample", decorative (`aria-hidden`, not focusable, not clickable).
- During the walkthrough the objects sit under the blur like everything else.

## 5. DESIGN.md edits (orchestrator applies inline, small change)

1. Sitemap: remove nothing new (no `/tutorial` entry was added); add under `/docs`: "first sign-in runs a walkthrough on this screen; replay with the account menu Tutorial item or Home How it works when signed in (`/docs?tour=1`)."
2. Flow 0: end with "→ Library, with the walkthrough running the first time."
3. Content per page, Library: replace "Empty library: an "Add your first document" action (no bar until there are documents)." with "Empty library: heading, prompt bar, example chips and a quiet line "Add a page with the + button"; no list. Paper objects: the latest documents as small flat paper shapes around the prompt bar (samples when empty). Walkthrough: Home's blur mechanic, six steps over the + button, a sample sticky note, the status line and the bar." Account menu: "(name and email, Home, Tutorial, Sign out)".
4. Content per page, Document: remove any "Table view" or "Concise view" wording if it was added.
5. Dials, `MOTION_INTENSITY 4`: add "the Library walkthrough (same blur and typewriter as Home) and the paper objects' pointer parallax (translate only, static on coarse pointers and reduced motion)." Brand marks may also appear in the Library walkthrough caption.
6. Layout: add "Paper objects: flat token-drawn shapes at fixed small angles, depth from overlap and a 2px solid `--border` paper edge, never shadows; a greyscale grain at about 10% multiply."
7. Anti-patterns: "Library cards on a grid" stays; add "Paper objects arranged as a grid or carousel; random rotation; drop shadows on paper."

## 6. Out of scope

Real upload during the walkthrough, dragging objects, more than 7 objects, WebGL, a desk-wide background texture.
