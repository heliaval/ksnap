# kSnap first-run tutorial and Table view: design

Status: agreed with the user 2026-11-29 (question round answered "yes to all", plus two scope changes relayed by the orchestrator).
Visual authority: `DESIGN.md` (palette, typography, dials, anti-slop list). This spec references it and does not copy it.
Deadline: hackathon entry Nov 30 2026 2:00 PM PT. The tutorial ships first; Table view follows.

## 1. User request (verbatim)

1. "the new document screen should NOT be the first screen they see. it should be an interactive tutorial explaining all parts of the app, including a small demo. you'd make the animation yourself, but expect me to send assets like a simple sticky note to start with."
2. "yes, but for the demo not to be too long it'd probably be like a sticky note or something. let's officially fold the 3d elements or light elements into our website upon users opening an item. perhaps the items will in a 3d expanded layout be able to see everything like on a table or in a drawer that is the entire page which is charming, and the old view will be called concise view which is a toggle somewhere on the page. otherwise, yes to all."
3. "the effect doesn't need to be too crazy perhaps simple parallax and a texture from texturelabs"

## 2. Decisions (answers accepted by the user)

1. **When:** shown automatically once, on first sign-in, in place of the Library. Replay: a "Tutorial" item in the account menu (all signed-in screens), and for signed-in users the home page "How it works" button opens the tutorial (signed-out visitors keep the existing 3-step walkthrough). The empty Library gets a "Take the tour" link.
2. **Demo:** a scripted Motion animation of one sticky note. No Gemini, Firestore, or App Check call. Canned text.
3. **Structure:** full-screen stepper, 6 steps, Back / Next / Skip.
4. **Persistence:** per-uid Firestore flag `users/{uid}.tutorialDone` (bool), mirrored to localStorage `ksnap.tutorialDone.<uid>`. Skip counts as done.
5. **App Check:** the tutorial never needs it. If the Firestore read fails (App Check, offline, rules), the localStorage mirror decides; if neither says done, the tutorial shows. A failed write is ignored (local mirror still set).
6. **Assets:** SVG preferred (PNG at 2x fallback), one object per file, transparent, no baked shadow or motion, dropped in `app/src/assets/tutorial/`. Loaded with `import.meta.glob` so a dropped file is picked up with no code change; until then a token-built placeholder renders. First asset: `sticky-note.svg`.

## 3. Tutorial

Route `/tutorial` (signed in only). `/docs` redirects there while the tutorial is not done. Finish or Skip marks done and goes to `/docs`.

Layout (laptop, `DESIGN_VARIANCE 6` offset): demo stage about 7/12 on the left, step text 5/12 on the right; counter "2 of 6" in Geist Mono; Skip as a ghost button top right; Back (outline) and Next (primary) under the text. Phone: stage on top, text below, Back and Next in the fixed bottom bar (DESIGN.md phone rule). Header shows the logo only. The debug-token strip is not rendered here.

Steps (heading in Satoshi 700, one or two sentences of body; final wording gets a `no-ai-slop` pass; no em dashes):

| # | Heading | Point made | Stage (one sticky note throughout) |
|---|---|---|---|
| 1 | Snap a page | Add a photo or file with the plus button, or the camera on a phone. | Note slides into a 6px-radius camera frame, frame blinks once. |
| 2 | Read in the cloud | Gemini, through Firebase AI Logic, reads every line, printed or handwritten. | Skeleton lines, then three lines rise 6px with a 40ms stagger; "Read in cloud" WhereLabel. |
| 3 | Straightened on your device | The photo is squared up on the device; switch to Original any time. | Note rotates from about 8deg to 0; a static "Straightened / Original" pair under it. |
| 4 | Fix any line | Every line is editable. Math that won't render gets Fix LaTeX. | One line shows in `--destructive` with "Fix LaTeX", then renders; "Fixed on device" label. |
| 5 | Filed for you | On-device AI names the document, adds tags, and suggests grouping pages that belong together. | Title and two tags appear above the note; "Filed on device" label. |
| 6 | Find it, print it | Ask the library in plain words; Export saves a clean PDF. Labels always say where AI ran. | Prompt bar types a short question, the note's row highlights, then a print icon. Next reads "Open my library". |

Keyboard: ArrowRight / ArrowLeft step, Escape skips, Next is focused on load; step heading is in an `aria-live="polite"` region. Motion only (`motion/react`); under `prefers-reduced-motion` each step shows its final frame with no typing. Targets 44px on coarse pointers.

Stretch: a secondary "Add a photo now" on step 6 that opens the Library's add flow.

## 4. Table view (document page)

The document page gets two views, toggled by a two-button control "Table / Concise" in the header (desktop, beside Preview print):

- **Concise view:** today's document view, unchanged; the only view for editing, the Show as menu, Fix LaTeX, Add page.
- **Table view:** the whole page below the header is a tabletop with every item of the document laid out at once: the document-type card (sticky note, ticket, receipt...), each page as a photo sheet with its transcript sheet overlapping beside it (first 12 lines, then "+N more lines"), title and tags as a paper label, where-it-ran labels on the sheets. Items are buttons; activating one switches to Concise and scrolls to that page (`#<pageId>`), or to the top for the type card and label. Read-only.

**Effect (user scope change 3):** simple pointer parallax, no WebGL, no 3D transforms beyond translate. Three layers (surface, sheets, labels) move by up to 4px, 10px, 16px opposite the pointer, driven by Motion `useMotionValue` + `useSpring`. Hover or focus on a sheet raises it 4px and brings it to the top of the stack. Nothing else moves. Fits `MOTION_INTENSITY 4` (one bounded, pointer-tied effect, like the home slats).

**Depth without shadows or gradients:** sheets are `--card` with a 1px `--border`; depth reads from overlap, the parallax offset per layer, and a 2px "paper edge" offset rectangle in `--border` behind each sheet (a solid colour block, not a box-shadow). No gradients, no glow.

**Texture (decision: procedural, with an optional drop-in override):** the surface is a paper grain made in code: an inline SVG `feTurbulence` (fractalNoise, baseFrequency about 0.8, 2 octaves) passed through `feColorMatrix type="saturate" values="0"`, as a data-URI `background-image` tile of 256px. It is greyscale by construction, under 1 KB, needs no download, license, or build step, and is drawn over `--background` with `mix-blend-mode: multiply` at about 10% opacity, so only grain shows and no hue enters the palette. Text never sits on the texture directly; it sits on `--card` sheets, so DESIGN.md contrast pairs are unchanged. Why not a texturelabs image: the user allowed either; the procedural tile is lighter (under 1 KB vs up to 300 KB), cannot carry colour, and needs no fetch (light-tier agents cannot write files, so a download would need an execution-tier agent and user approval of filename, URL and size).
**Override:** if the user later drops a texturelabs image at `app/src/assets/table-texture.webp` (or `.jpg`; greyscale, under 300 KB, about 1600px), it is picked up with `import.meta.glob` and replaces the procedural tile with the same blend and opacity. License: the user reports texturelabs.org is "generally open license"; when a file is dropped, its texturelabs page URL and the terms shown there are recorded on this line before commit. Current state: no file, procedural tile in use.

**Availability, default, persistence:** Table view needs a fine pointer, no reduced motion, and a viewport at least 1024px wide. Where it is available it is the default on opening a document; elsewhere Concise is shown and the toggle is hidden. The choice is per device in localStorage `ksnap.docView` (`table` | `concise`), all access in try/catch. If the window shrinks below 1024px, Concise shows.

**Unchanged:** print and Export (PrintView untouched; Table view is `print:hidden`), gift-card blur and masking (applied to the Table view sheets too, Show stays in Concise), keyboard access (sheets are tab-ordered buttons with names such as "Page 2, open in Concise view").

**Parked components:** `interactive-light.tsx` is not used: its glow is a box-shadow (against DESIGN.md elevation rules) and parallax covers the "interactive feel". `tear-ticket.tsx` is not used in the must-have build; stretch: wrap the `ticket_or_pass` card on the table in TearTicket with tilt (tear is cosmetic, resets on reload). Both files stay parked.

## 5. DESIGN.md changes (applied inline by the orchestrator as part of this work)

- Sitemap: add `/tutorial` (first-run, replayable) and Table view on `/docs/:id`.
- Flow 0: sign-in now leads to the tutorial the first time, then the Library.
- Content per page: Tutorial (section 3 above in short); Document: "Table / Concise" toggle and Table view (section 4 in short); account menu adds "Tutorial"; empty Library adds "Take the tour".
- Dials: `MOTION_INTENSITY 4` note adds the tutorial demo and the Table view parallax.
- Layout: Table view paper-edge rule and texture rule (greyscale, multiply, about 10%, text only on `--card`).
- Anti-patterns: no box-shadow depth, no 3D rotation, no glow in Table view.

## 6. Data and rules

`firestore.rules` adds:

```
match /users/{uid} {
  allow read: if owner(uid);
  allow create, update: if owner(uid)
    && request.resource.data.keys().hasOnly(['tutorialDone'])
    && request.resource.data.tutorialDone is bool;
}
```

Write with `setDoc(doc(db, 'users', uid), { tutorialDone: true }, { merge: true })`. Rules deploy happens with the next deploy the user asks for.

## 7. Out of scope

Real pipeline demo, video, tutorial analytics, Table view editing, drag to rearrange, per-user persisted view choice, WebGL, dark mode.
