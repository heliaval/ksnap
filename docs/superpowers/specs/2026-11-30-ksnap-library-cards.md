# kSnap Library redesign: centred bar, document cards, 3D ticket, paper traits, thumbnails

Status: agreed 2026-11-29 (answers Q1 to Q5 relayed by the orchestrator; later additions: paper traits, real ticket photo, exclusive views, black FloatingLines background, thumbnails instead of row labels, chips removed).
Supersedes: `docs/superpowers/specs/2026-11-30-ksnap-library-walkthrough.md` section 4 (paper objects around the bar) and the row list as the Library default. Everything else in that spec (walkthrough, `data-walk` targets, sample note, `?tour=1`, seen flag) stays and must keep working.
Visual authority: `DESIGN.md`. Deadline Nov 30 2026 2:00 PM PT. Ships in stages (plan).

## 1. User words (verbatim)

"how can we make this cleaner? a few things I'd do is make it more focused on the center textbox. remove the row view unless the other mode is turned on, and implement the 3d layout view to be actually large think the google drive folder view but there are rendered 2d or 3d cards. the ticket example for example is very large and 3d interactive, while larger pages can stay 2d. the goal after all is for it to seem highly polished and somewhat interesting to a judge. you may shift components around. on the top you may add like replay tutorial or something"

"this is quite complicated so plan accordingly"

"leverage the cloud so the items take on basic traits like color, and whether or not paper is lined dotted or nothing"

"stuff like ticket design or sticky notes could be very cool if the ticket diagram incorporated the actual ticket (unless this was the original plan) and sticky notes could be colored appropriately"

"rows and 3d objects shouldnt appear at once, and should be controllable via a toggle."

"implement a very basic only black version of this background ... and it doesnt need to be interactive" (React Bits FloatingLines)

"and honestly the labels on each of the rows. instead, you can add a corrected picture of the scanned document to each to make it easy to use."

## 2. Decisions

1. **Ticket depth (approved exception):** ticket cards only, only while tilting under a fine pointer: an ink shadow (at most about 12% opacity, blurred, offset opposite the tilt) and a faint white radial sheen (about 25% at the centre, following the pointer, clipped to the ticket body). Neither shows at rest. Flat on coarse pointers and under reduced motion.
2. **Tear:** decoration only. Nothing is saved; reload restores the stub. Click or Enter on the card opens the document. The stub is not a keyboard stop in the Library.
3. **Every row and card shows a corrected picture** of page 1 (supersedes "text only"): a stored thumbnail `doc.thumb` (section 6a). Gift cards never show one (privacy first): they show a masked placeholder (card shape in `--card`, "•••• ••••" in mono), never a blurred photo, so no card image is ever stored on or drawn from the document. The ticket's photo area shows the thumbnail; placeholder there is `--accent` mint with the K mark.
4. **Labels:** tag chips are removed from List rows and from cards; the thumbnail takes their place. Title, type/subject line, page count and last edited stay. Tags remain on the document page and in search.
5. **Empty Library:** three sample cards labelled "Sample" (3D ticket, sticky note, receipt) with drawn placeholder pictures, `inert` (not clickable, not tabbable), then "Add a page with the + button."
6. **Replay tutorial:** a quiet text link in the Library header, left of the profile picture: "Replay tutorial" (laptop), "Tutorial" (below 768px), to `/docs?tour=1`. The account menu's "Tutorial" item is removed.
7. **Debug-token strip:** stays wherever `deviceDebugToken` returns a token, collapsed into native `<details>`: summary "This device needs App Check registration", expanding to the token and Copy.
8. **Views are exclusive:** a Cards / List toggle beside "Your documents" picks exactly one; Cards is the default; saved per device in localStorage `ksnap.libraryView` (try/catch; in-memory fallback). No card or paper object ever renders with rows. Search answers are rows only (with thumbnails and why-it-matched), with no cards on screen.
9. **Example chips under the bar are removed** (already applied to DESIGN.md by the orchestrator).
10. **Paper traits from the cloud read:** optional `paperColor` and `ruling` per page; the document copies page 1's traits (section 6).
11. **Library background:** black FloatingLines (section 3a).

## 3. Layout (Library, idle)

- Header: logo left; right side "Replay tutorial" link, then the profile picture.
- Debug line under the header when present (decision 7).
- Focus block, centred: top space about 16vh on laptop (8vh phone); heading "What are you looking for?" in Optima 600 at 1.75rem laptop / 1.375rem phone; the prompt bar (unchanged, max 640px, typing placeholder and status line unchanged). No chips. Nothing beside the bar.
- Documents block about 5rem below the bar: "Your documents" (Satoshi 700, 0.9375rem) at left, Cards / List toggle at right (two 6px outline buttons, `aria-pressed`, 44px on coarse pointers).
- Phone: prompt bar docked at the bottom as today; cards in one column.
- Walkthrough unchanged; sample note slot stays under the bar.

## 3a. Library background: FloatingLines, black only

- **Component:** `app/src/components/ui/floating-lines.tsx`, React Bits TS + Tailwind variant (`@react-bits/FloatingLines-TS-TW`), read with `npx shadcn@latest view` (or the shadcn MCP) and written by hand; never `shadcn add` (an earlier React Bits add downgraded `motion`). No CSS file. If it needs a renderer package the app does not have (for example `three`), see Open question 1; prefer an `ogl` version if the registry has one.
- **Placement:** Library only: `fixed inset-0 -z-10 pointer-events-none print:hidden`, `aria-hidden`. Not on Home (MicroSlats), not on document pages.
- **Settings:** `linesGradient={['#000000']}` (one colour: solid strands, no gradient), `lightMode`, transparent background, `interactive={false}`, `clickSwirl={false}`, `parallax={false}`, `lineCount` 5, `animationSpeed` about 0.25, `opacity` about 0.08, `glow` 0, strong `edgeFade`, `intro`, `dpr` capped at 1.5. Reduced motion: frozen frame. No WebGL: nothing drawn.
- **Black, not ink:** the user said black; at 8% the two are indistinguishable.
- **Contrast:** darkest strand turns `#fefffa` into about `#eaebe6`; muted-foreground on it about 5.8:1, ink about 14:1. Cards and rows sit on opaque fills.

## 4. Cards view

Grid, `grid-flow-row-dense`, 1 column below 640px, 2 from 640px, 4 from 1024px, gap 1.25rem. Unequal sizes:

| Type (`docTypeUser ?? detectedType([], subject)`) | Span (lg) | Face |
|---|---|---|
| `ticket_or_pass` | 2 cols | Large ticket (section 5): thumbnail in the photo area; event, date, time, seat from `doc.fields`; stub date in Geist Mono. |
| `receipt` | 1 col, 2 rows | Tall narrow paper frame (tint, dashed `--border` bottom edge) holding the thumbnail; store and total under it (total in mono). |
| `sticky_note` | 1 col, square | Square note in its `paperColor` tint (else `--accent`) with ruling; thumbnail inset; without a thumbnail, first 140 characters of `searchText` in Optima 500. |
| `gift_card` | 1 col | 1.586:1 masked placeholder (decision 3); store and balance only; `maskDigits` on anything shown. |
| `homework`, `other` | 1 col, 3:4 | Page frame (tint and ruling as margin) with the thumbnail filling it; without one, title and first 200 characters of `searchText` in Optima 400 muted; homework adds a 14px `--muted` left margin strip. |

Every card: title (Optima 500, `Untitled` / `Filing…` as `DocRow`), type label (`TYPE_LABEL`), page count (mono), last edited (`relativeTime`). No tags. Depth: 2px solid `--border` paper edge offset 3px behind each card. 6px radius. No shadows except decision 1, no gradients. Cards are Links named "Open <title>". A card with a grouping suggestion spans 2 columns and shows `GroupSuggestion` in its footer outside the Link. Hover/focus on fine pointers lifts 2px (Tailwind transition). Thumbnails: `object-cover`, `alt=""` (the link names the document), 6px radius, 1px `--border`.

## 4a. List view

`DocRow`: thumbnail at the left (48 x 64 px, `object-cover`, 6px radius, 1px `--border`; gift card masked placeholder; while missing, a `--muted` block of the same size), then title, subject, why-it-matched (search), page count, last edited. Tag chips removed. Same rows in search results.

## 5. 3D ticket card

`TearTicket` restyled by props only: `radius={6}`, `background="var(--card)"` (or the paper tint), `stubBackground="var(--secondary)"`, `color="var(--foreground)"`, `borderColor="var(--border)"`, `width` about 560, `height` about 240, `stubSize` about 150, `tiltMax` 9, `tilt` only on a fine pointer without reduced motion. Photo area: `image={doc.thumb}` when present (the component's own image slot and parallax), else a mint block with the K mark. Text: event (Optima 700, 1.375rem), date, time, seat; number-like fields in Geist Mono `--primary`. Stub: date large in mono. One component change: `keyboard?: boolean` (default `true`); `false` sets the stub `tabIndex={-1}` and `aria-hidden`. A transparent Link over the body (not the stub) opens the doc. Shadow and sheen are driven by the wrapper's own pointer tracking (reach 260px, max 9°). At most 4 tickets on screen get the 3D card; the rest are flat. Gated by a 30-minute spike (plan Task 9, step 1); if it fails, the flat large ticket ships (with the thumbnail).

**Ticket image size:** the ticket uses the same stored thumbnail, generated at 320px on the long side (section 6a). The photo area is about 380 x 150 CSS px at full size, so 320px is a mild upscale that stays sharp enough on a tilting card, and no extra page-photo read is needed.

## 6. Paper traits

**Values.** `paperColor`: `white | cream | yellow | pink | blue | green | orange | grey | kraft | other`. `ruling`: `lined | dotted | grid | blank`.
**Read.** `READ_PROMPT` appends after the quad sentence: " Also give paperColor: the colour of the paper, note or card itself, not the ink (white, cream, yellow, pink, blue, green, orange, grey, kraft, or other); and ruling: lined, dotted, grid, or blank." `READ_SCHEMA` adds both as `Schema.enumString`, both in `optionalProperties`. Remote Config key `read_prompt` is currently empty, so the built-in default applies; if it is ever set it must include this sentence.
**Parse.** `parseReadMeta` returns `paperColor` and `ruling`, null when missing or not in the enum.
**Store.** Page: `paperColor`, `ruling` only when non-null. Doc: `paper: { color?, ruling? }` copied from the lowest-index done page at filing (the save that writes `searchText`); omitted when absent.
**Render (cards only).** Fill from the tint table; ruling as an SVG data-URI tile, ink `#1b2117` at 0.12: lined = 1px rule every 20px; dotted = 1.5px dots on a 16px grid; grid = 1px lines every 16px; blank = none. Grain on top. Without traits: token fills.

| Value | Fill |
|---|---|
| white, other, missing | token default (`--card`; sticky note `--accent`) |
| cream | `#f7f3e3` |
| yellow | `#f6efc4` |
| pink | `#f4e4e2` |
| blue | `#e3eaee` |
| green | `#e9ffe1` (palette `--accent`) |
| orange | `#f5e6d6` |
| grey | `#ebebe6` |
| kraft | `#e3d6bf` |

Contrast with ink and muted-foreground checked in a unit test, both at least 4.5:1 (kraft, the darkest: about 11:1 and 4.8:1).

## 6a. Thumbnails (`doc.thumb`)

- **What:** page 1's photo, corrected: straightened with `quad` when `coversPage(quad)` (`straightenToDataUrl` in `lib/quad.ts`), else cropped to `box` (0 to 1000 coordinates), else the whole photo; downscaled to 320px on the long side; JPEG quality 0.7; if the data URL is 38000 characters or more, re-encode at 0.5, then at 240px; if still too big, no thumbnail.
- **When (new pages):** on the device that reads the page, right after the cloud read succeeds, for the page with index 0 only, and only when the read's `docType` is not `gift_card`. Written to the doc as `thumb` with `updatedAt` untouched. A failed thumbnail never fails the read.
- **Backfill (existing docs):** when a row or card without `thumb` comes within 200px of the viewport (`IntersectionObserver`), the live page loads page 1 (query by `index`, limit 1) and its image (`getImage`), builds the thumbnail, shows it, and writes `thumb` back once (best-effort, write failure ignored). Module cache keyed by doc id: no refetch on scroll or remount; failures cached as `null` (placeholder stays). At most 2 backfills at a time; the rest queue. Never for gift cards (effective type) or sample cards. No `IntersectionObserver`: no backfill.
- **Privacy:** never generated, backfilled or shown for gift cards. If a document is later switched to gift card with Show as, its stored thumb is not shown (render check). Stretch: clear `thumb` on that switch.
- **Rules:** `validDoc` adds `(!('thumb' in d) || (d.thumb is string && d.thumb.size() < 40000))`.
- **Perf cap:** `thumb` rides the Library's existing docs listener, so each doc costs at most about 40 KB on load (typically 10 to 25 KB); 50 documents stay under about 1.5 MB. Backfill: at most 2 page-photo reads at once, each once per session per doc, only for visible docs. Good enough for the hackathon; moving thumbs to a subcollection or Storage is the upgrade path.

## 7. DESIGN.md edits (orchestrator applies inline, plan Task 0; edits 1 to 12)

1. §1 Content per page, Library: replace the paper-objects sentence and the "Your documents" description with: "Library: header with Replay tutorial (Tutorial on phones) left of the profile picture; a quiet collapsible App Check line when the device needs registration; a centred focus block (heading and prompt bar) with generous space; then "Your documents" with a Cards / List toggle (per device; one view at a time). Every document shows a corrected picture of its first page (straightened from the cloud outline) instead of tag labels. Cards (default): an uneven grid of large document cards: tickets two columns wide and tilting in 3D with the real ticket in the photo area, receipts tall, sticky notes square in the paper's colour, pages 3:4. List: hairline rows with the picture at the left, title, type, page count and last edited. Search answers are always rows. Empty library: three inert sample cards and "Add a page with the + button." Account menu: name and email, Home, Sign out."
2. §2 Dials, `MOTION_INTENSITY 4`: replace the paper-objects parallax clause with "the ticket card's pointer tilt (fine pointers only) and a 2px hover lift on cards; static on coarse pointers and reduced motion."
3. §3 Color scheme, after "The sticky note is the one filled surface": "Exception, paper tints: on Library document cards only, a card takes the colour of the user's real paper from the cloud read, from this fixed table (cream `#f7f3e3`, yellow `#f6efc4`, pink `#f4e4e2`, blue `#e3eaee`, green `#e9ffe1`, orange `#f5e6d6`, grey `#ebebe6`, kraft `#e3d6bf`; white and other use the token fill). They represent paper, not decoration, appear nowhere else, and each holds ink at 4.5:1 or more, muted text included. A yellow sticky note may be yellow on its card; the document page keeps mint."
4. §5 Layout, replace "Library: rows separated by hairlines, not cards." with "Library: Cards view by default (see §1); the List view keeps rows separated by hairlines, each with a 48 x 64 px first-page picture at the left. Card depth is a 2px solid `--border` paper edge; ruling (lined, dotted, grid) is a solid-ink pattern at 12% opacity, never a gradient."
5. §5 Layout, Elevation: append "Exception, by the user's choice: the Library ticket card shows an ink shadow (12% or less, blurred, opposite the tilt) and a faint white radial sheen following the pointer, only while it tilts under a fine pointer; never at rest, never elsewhere."
6. §6 Anti-patterns: replace "Cards on a grid for the library." with "A grid of identical cards: Library cards differ by type in size and face." Add "Shadows or sheens on any card except the tilting ticket."
7. Remove the paper-objects layout and anti-pattern lines from the walkthrough work.
8. §1, gift card rule (append to the Library text): "Gift cards never show a picture in the Library, not even blurred: a masked card placeholder stands in."
9. §2 Dials, `MOTION_INTENSITY 4`: append "On the Library only, a slow black FloatingLines background (few strands, about 8% opacity, not interactive, static under reduced motion, nothing without WebGL)."
10. §5 Layout: add "Library background: React Bits FloatingLines in pure black at low opacity, behind everything, fixed; Home keeps MicroSlats; document pages and print have no background effect."
11. §6 Anti-patterns: add "Coloured or gradient strands, interactive or bright backgrounds behind the Library, background effects on document pages; cards and rows on screen at the same time; tag chips on Library rows."
12. §1 photo-loading sentence (replacing any "photos are loaded per card" or "text-only cards" wording): "Library pictures are small stored thumbnails made when a page is read; older documents get theirs once, the first time they scroll into view."

## 8. Out of scope

Higher-resolution ticket images, drag to reorder, saving the tear, traits on the document page or in print, colour from the ink, thumbnails for pages after page 1, moving thumbs out of the doc.

## 9. Open questions

1. FloatingLines may need a renderer the app lacks (likely `three`). Recommended: treat the request as agreement, add it with an exact version, lazy-load the background so the Library's first paint does not wait. Alternative: port to the installed `ogl`, or drop the background.
