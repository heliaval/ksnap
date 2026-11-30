# Library proximity cards, one tutorial sample, and the How it works gate: design

Date: 2026-11-29. Branch `ksnap-v1`. Builds on the uncommitted library-card-finish Task 2 work (offset/double sheet edges, fitted scans, perforated `TearTicket` tickets) in `app/src/components/{DocCard,DocGrid,TicketCard}.tsx`. Visual direction comes from `DESIGN.md`; this spec only changes the parts listed under "DESIGN.md changes".

## Intent

The user is close to final and reviewed the live Library (borderless, flat cards from 7e330ad). Their asks, verbatim in the orchestrator brief, resolve to:

1. Cards sit inside the old borders (fine front edge plus the 3px offset outline). The local Task 2 tree already restores this; keep it.
2. 3D happens when the pointer is **close to** an object, not only on top of it. It applies to everything that is not a full sheet of paper: tickets and passes, sticky notes, receipts, gift cards (still masked). Homework and other full pages stay flat.
3. Three cards per row on desktop.
4. No fixture samples. The Library tutorial physically simulates adding the real green lined sticky note; that note becomes the one and only sample.
5. A user cannot reach the Library from Home before seeing How it works end to end.
6. The cursor light reaches every card, including flat sheets, and becomes a subtler neutral white.
7. The Library tutorial may, but need not, show pointer markers or brand icons. The simpler option is taken: no pointer or fingertip marker. The brand marks in its captions are left as they are.

## Goals / non-goals / anti-goals

- Goals: proximity tilt on non-sheet cards; 3-column grid; tutorial-formed sample stored on the device only; a Home gate that cannot be skipped; a softer neutral light everywhere.
- Non-goals: same-page upload history (library-card-finish Task 3); paper texture; changes to the List view, search results or Document page.
- Anti-goals: every card tilting identically like a demo; a cursor or hand graphic; a sample written to Firestore; making the first reload of `/docs` bounce to Home; yellow or warm light; a grid of identical cards.

## Decisions

### Proximity tilt

- New `app/src/lib/useProximityTilt.ts`:
  - Pure `tiltFor(rect, x, y, reach, max)` returns `{ rx, ry }` in degrees. Inside the rect, the lean is proportional to the offset from the centre, normalised by `half + reach`, the same formula as `tear-ticket.tsx` lines 640–648. Outside the rect it fades linearly to 0 at `reach` px beyond the nearest edge. Beyond reach it returns `{0,0}`.
  - Hook `useProximityTilt<T>(max, reach = 120)` returns `{ ref, rotateX, rotateY }`. `ref` is a callback ref on the non-transformed wrapper, so rect reads are not skewed by its own transform. The rotations are Motion `useSpring` values with `TILT_SPRING` from tear-ticket (`{ stiffness: 220, damping: 24, mass: 0.6 }`).
  - It uses one window `pointermove` listener per card, rAF-throttled, ignoring `pointerType === 'touch'`. It is active only when `(pointer: fine)` and not `(prefers-reduced-motion: reduce)` and `max > 0`. `pointerleave` on the document, or the pointer moving out of reach, springs both values to 0.
  - `ponytail:` comment: one listener per card; move to a single shared listener if a library passes about 200 cards.
- Maximum lean per shape: `ticket_or_pass` 12°, `sticky_note`, `receipt` and `gift_card` 6°, `homework` and `other` 0 (flat). It lives as a `TILT` record in `DocCard.tsx`.
- `DocCard`: the body (Link, or the sample div) sits inside a `motion.div` with `style={{ rotateX, rotateY, transformPerspective: 800 }}`. The offset outline sits on the same tilting wrapper so frame and body move together. The 2px hover lift stays on the Link.
- `TicketCard` (`TearTicket`, at most four per grid): `tiltReach={0}` becomes `tiltReach={120}`, so it uses the same proximity behaviour through its built-in tilt.
- Touch, coarse pointers and reduced motion stay flat, as today.

### Grid: three per row

- `DocGrid` grid: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`.
- The ticket no longer spans two columns. Remove `ticket_or_pass` from `SPAN` and `sm:col-span-2 lg:col-span-2` from `TicketCard`. The `DocCard` ticket aspect becomes one value, `aspect-[2.2/1]`. `TearTicket` already scales to the column via `max-w-[560px] w-full`.
- The receipt keeps `sm:row-span-2`, and `below` keeps its two-column span. Cards still differ in height and face by type.

### Samples

- Delete `SAMPLES` and the empty-state branch from `DocGrid`. Add an optional prop `sample?: Doc`. When present, it renders first as an inert `DocCard sample` (never a `TicketCard`) wrapped in `motion.div layoutId="tutorial-sample"`.
- `DocGrid` with no docs and no sample renders nothing.
- New `app/src/lib/tutorialSample.ts`, all `localStorage` access in try/catch:
  - `readSample(scope)` returns the formation time (`Date`) or `null`.
  - `formSample(scope)` writes the current time.
  - `SAMPLE_DOC(at: Date): Doc` builds the sample:
    - `id: 'tutorial-sample'`, `docTypeUser: 'sticky_note'`, title `Integral equation`, subject `Sticky note`, `pageCount: 1`, `tags: ['math', 'calculus']`;
    - `paper: { color: 'green', ruling: 'lined' }`;
    - `thumb` is the URL of `app/src/assets/tutorial/sticky-note.jpg` from `tutorialAsset('sticky-note.jpg')`. `DocCard` already shows `doc.thumb` with fetching disabled;
    - `updatedAt: at`.
  - The key is `ksnap.sample.<uid>`. Wireframes have no uid, so they use `ksnap.sample.local`.
- Visibility rule in `LibraryScreen`:
  - The sample card is in the grid when there are no real documents and `readSample` is set.
  - The flag is written whenever the Library tour closes (finish, Skip or Escape), so skipping still leaves the sample.
  - Once real documents exist the grid never shows it. The flag is kept, so deleting every document brings it back. It never gets a More menu.
- Empty library (idle):
  - With the sample: the grid with the sample, then the line "Add a page with the + button."
  - Without it (tutorial not yet run): only the heading, the bar and that line.
  - The Cards/List toggle stays hidden while there are no real documents, as today.
- The fixture `docs` in `app/src/fixtures.ts` are real wireframe documents, not samples, and stay. The three `DocGrid` fixture samples are the only samples removed.

### Library tutorial: adding the sticky note

The six `LIBRARY_STEPS` and their captions stay unchanged. Brand marks stay. There is no pointer or fingertip marker. Each stage is a canned simulation with no AI call. `SampleNote.tsx` is rewritten around the real photo, and its phases gain `'drop'`.

| Step | Target | What moves |
|---|---|---|
| 0 | `add` | The photo (`sticky-note.jpg`, 96px, 6px radius, 1px border) appears above the lifted bar, tilted about −8°. It glides onto the `+` button, which is measured with `getBoundingClientRect` on `[data-walk="add"]`, and shrinks into it (scale 0.15, fade). `+` then presses (scale 0.92 → 1). The caption types as now. |
| 1 | `sample`, `arrive` → `read` | Below the bar, the lifted stage shows a `DocCard`-shaped sticky card with the photo landing tilted (rotateX 18°, rotate −6°, scale 0.9) and settling flat, which reads as "straightened". Next to it, the read panel shows skeleton bars (`arrive`); once the caption has typed (`read`), the transcribed lines arrive one by one with "Read in cloud". |
| 2 | `sample`, `filed` | Title `Integral equation` and tags `math`, `calculus` appear with "Filed on device". |
| 3 | `sample`, `open` | The Open pulse, as now. |
| 4, 5 | `status`, `bar` | Unchanged. |

- The read lines must match the photo:
  - `Nov 30, 2026`
  - `Solve: y(x) = 1 + ∫₀ˣ y(t) dt`
  - `y′(x) = y(x)`
  - `dy/y = dx ⇒ ln|y| = x + c`
  - `y(x) = Aeˣ`
  - `y(0) = 1 + 0 ⇒ A = 1`
  - `y(x) = eˣ`

  The panel widens to fit them, wrapping at `w-60 sm:w-72` with no overflow at 360px.
- On close: the stage card's photo shares `layoutId="tutorial-sample"` with the grid's sample card, so it settles into the first grid slot. When real documents exist, it fades out instead, because the grid will not show it.
- While the tour runs, the Library renders the Cards view regardless of the saved preference. The saved preference is not changed.
- Reduced motion: every phase renders its end state, and `layoutId` animation is off (`MotionConfig reducedMotion="user"` around the screen). Touch: the same sequence, with no marker.
- The `+` button stays non-functional during the tour, as today.

### How it works gate (Home)

- `useWalkthrough(count, onClose)`: `onClose` receives `finished: boolean`. It is true only when the last step's text has typed and the user continues, or when the `finish` action runs. Skip and Escape pass false.
- `WalkthroughChrome` gets `skippable` (default true). When false, the Skip button does not render.
- `HomeScreen`:
  - Entering through Get started, Open library, or the header Sign in / Open library while How it works is not seen during this load starts a **gated** viewing: no Skip, and Escape closes it, stays on Home, and does not count as seen.
  - Only a finished viewing sets the per-load seen ref. A gated viewing that finishes continues to the action: the Library when signed in, the sign-in card when signed out.
  - A viewing started from the How it works button keeps Skip. It counts as seen only if finished.
- `SignIn.tsx`: after a successful sign-in, navigate through the existing `openLibrary` (first open in this load → `/docs?tour=1`) instead of plain `/docs`. The Library tutorial then forms the sample.
- Out of scope for the gate: direct `/docs` URLs and reloads of the Library. The gate is per page load (existing `homeWalkthroughSeen` ref in `App.tsx`), and bouncing `/docs` reloads to Home is an anti-goal.

### Cursor light

- Cause of the warm cast: the overlay is pure white at 28% with normal blending. On white `--card` it is invisible. On the cream, yellow and kraft paper tints it bleaches the centre, so the surrounding paper reads as a yellow ring.
- Change in `DocCard` (one overlay):
  - New gradient: `radial-gradient(140px circle at var(--lx) var(--ly), rgb(255 255 255 / 0.12), rgb(255 255 255 / 0) 65%)`. The explicit transparent white avoids any interpolation through transparent black.
  - Add `mix-blend-mode: soft-light`, which lifts tone without bleaching hue.
  - It applies to every card shape, flat sheets included, the sample card included (the hook also goes on the sample body), and DocCard tickets.
- `TicketCard`: the same overlay goes inside `TearTicket`'s children so it tilts with the body, and `useCursorLight` sits on that child wrapper. The stub gets no light.
- On a pure-white card the light stays barely visible by nature. That is accepted: no extra shading is added.

## DESIGN.md changes (exact text; the orchestrator applies them)

1. Overview, flow line starting `0. First visit:`. Replace the whole line with:
   > 0. First visit: Home → Get started (or Sign in) → How it works plays to the end (no Skip; Escape stays on Home) → sign-in card → Continue with Google, or email and password (Sign in, or Create account; Forgot password sends a reset email) → Library, with its walkthrough running and forming the sample note. A signed-in user's first Open library in a page load also plays How it works to the end first. How it works started from its own button can be skipped; only a finished viewing counts.
2. Library paragraph. Replace `Cards (default): an uneven grid of large document cards: tickets two columns wide and tilting in 3D, receipts tall, sticky notes square, gift cards masked, pages 3:4.` with:
   > Cards (default): three per row on desktop (two on tablets, one on phones), each inside its fine front edge and 3px offset outline: tickets and passes wide, receipts tall, sticky notes square, gift cards masked, pages 3:4. Everything that is not a full sheet (tickets, passes, sticky notes, receipts, gift cards) leans toward a fine pointer as it comes within about 120px and settles flat when it leaves; full sheets stay flat.
3. Library paragraph. Replace `Empty library: heading, prompt bar, three inert sample cards marked Sample, and a quiet line "Add a page with the + button".` with:
   > Empty library: heading, prompt bar and a quiet line "Add a page with the + button"; after the walkthrough has run on this device, one inert sticky-note card marked Sample (the note the walkthrough added) sits above the line until the first real document arrives.
4. Library paragraph. Replace `The remaining steps cover a sample sticky note (a local unsaved preview), the status line and the bar; no AI call.` with:
   > The tour simulates adding the real green lined sticky note: its photo glides into + (no pointer graphic), lands as a card and straightens, its lines are read, then titled and tagged, and on close it settles into the grid as the one Sample. The tour shows Cards whatever the saved view. Then the status line and the bar; no AI call.
5. Dials, `MOTION_INTENSITY` line. Replace `the ticket card's pointer tilt (fine pointers only) and a 2px hover lift and a cursor-following light on cards` with:
   > the proximity lean on non-sheet cards (fine pointers only; 12° tickets and passes, 6° sticky notes, receipts and gift cards) and a 2px hover lift and a faint neutral cursor-following light on every card
6. Layout approach, Elevation line. Replace `Library sheets can catch a soft white cursor light. The wider ticket and its Library sample can lean up to 12° under a fine pointer, then settle flat when the pointer leaves. Touch and reduced motion keep the ticket flat.` with:
   > Every Library card can catch a faint neutral white cursor light (12% at the centre, soft-light blend, never warm). Tickets and passes lean up to 12°, sticky notes, receipts and gift cards up to 6°, once a fine pointer comes within about 120px; they settle flat when it leaves. Full sheets never lean. Touch and reduced motion keep every card flat.
7. Layout approach, Library line. Replace `the wider ticket uses a perforated stub` with `the ticket uses a perforated stub`.

## Left to the builder

The exact Motion easing and durations within MOTION_INTENSITY 4. The pixel nudges for the photo's flight path on phones (the bar is docked at the bottom). Whether the `+` press reuses the button's own `active` styles or a Motion scale.
