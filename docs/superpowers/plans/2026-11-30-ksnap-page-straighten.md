# kSnap page straightening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The cloud page read also returns the four corners of the paper; the client straightens the photo on a canvas at display time and each page photo gets a `Straightened | Original` switch.

**Architecture:** Same path as `docType`/`box` (commit 964587e): one prompt sentence, an optional schema field, a pure never-throwing validator, `processPage` stores `quad` only when valid, a Firestore rule. The client solves a 4-point homography (pure, tested) and warps with inverse mapping plus bilinear sampling over `getImageData`, cached in memory per page. Nothing new is stored besides `quad`; any failure shows the original photo.

**Tech Stack:** React 19, TypeScript, Tailwind v4, shadcn, firebase/ai, vitest, oxlint. No new dependency.

**Spec:** the orchestrator's decision brief (Option B, recorded in the PROGRESS.md start entry); `DESIGN.md` for the UI.

## Global Constraints

- No new dependency (npm or shadcn component). The switch is two existing `ui/button` buttons with `aria-pressed`.
- The verbatim-copy instruction in `READ_PROMPT` stays word for word; exactly one sentence is appended.
- `quad` is 8 integers `[x1,y1,x2,y2,x3,y3,x4,y4]`, 0..1000, order top-left, top-right, bottom-right, bottom-left, x before y (note: `box` is `[ymin,xmin,ymax,xmax]`; keep `box` unchanged).
- `quad` is omitted when invalid, never `null`.
- Straightened output: long side at most 1024 px, JPEG data URL quality 0.85 (same as `cropToDataUrl`).
- Gift card blur (`blurred`/`masked`) applies to both images. Print uses the straightened image when one exists.
- Copy: `Straightened`, `Original`, caption `Outline found in the cloud, straightened on this device`. No em-dashes.
- Touch targets 44 px on touch (`h-11 md:h-8`, the existing pattern), Satoshi, `rounded-[6px]`, tokens only.
- graphify-first reading; Conventional Commits, no AI attribution; agents write no PROGRESS.md entry.
- Every task ends with `cd app && npm test && npx tsc -b && npm run build && npm run lint`, exit 0.
- Nothing is deployed by an executor. The user deploys when asked: `npx --yes firebase-tools deploy --only hosting,firestore:rules --project ksnap-29e78 --non-interactive`.
- **User step:** the Remote Config parameter `read_prompt` overrides `READ_PROMPT`. Until the user updates it with the new sentence (or deletes it so the default applies), no quad comes back and every photo shows the original.

## Review Focus

1. Model returns corners in `[y,x]` order or rotated order (starts at another corner): the ordering check rejects it and the original shows, never a mirrored or rotated page. Test in Task 1.
2. Concave or crossed quad that still passes the ordering checks: rejected as non-convex. Test in Task 1.
3. Quad for a small item (gift card at 10% of the photo): stored for the scan frame, but the page photo switch does not appear. Test in Task 1 (`coversPage`).
4. Image fails to load or canvas has no 2d context (jsdom): the hook resolves to null and the original shows, no unhandled rejection. Test in Task 2.
5. Document switch to another photo or quad while a warp is in flight: the stale result is not shown (key check, as `ScanFrame` does). Test in Task 2.

---

### Task 1: the cloud read returns `quad` (about 0.6 h)

**Files:**
- Modify: `app/src/lib/types.ts` (add `Quad`, `Page.quad?: Quad`)
- Create: `app/src/lib/quad.ts` (`parseQuad`, `coversPage`), Test: `app/src/lib/quad.test.ts`
- Modify: `app/src/lib/doctype.ts` `parseReadMeta` (also return `quad`), `app/src/lib/doctype.test.ts`
- Modify: `app/src/ai/prompts.ts`, `app/src/ai/prompts.test.ts`, `app/src/ai/read.ts`
- Modify: `app/src/data/process.ts`, `app/src/data/process.test.ts`
- Modify: `firestore.rules`, `app/src/rules.emulator.test.ts`

**Interfaces:**
- Produces: `type Quad = [number, number, number, number, number, number, number, number]`; `parseQuad(raw: unknown): Quad | null`; `coversPage(q: Quad): boolean` (area at least 25% of 1000x1000); `parseReadMeta(json) -> { docType, box, quad: Quad | null }`; `readPage` returns `quad: Quad | null`.

- [ ] **Step 1: Write failing tests in `quad.test.ts`**
  - `parseQuad([100,100,900,120,880,900,120,880])` returns the same array.
  - Floats and out-of-range values are rounded and clamped: `[-5,0.4,1000.6,0,1000,1000,0,1000]` -> `[0,0,1000,0,1000,1000,0,1000]`.
  - Returns null for: not an array, length 7 or 9, a `NaN`/string element, TL right of TR (`[900,100,100,100,100,900,900,900]`), top below bottom (`[100,900,900,900,900,100,100,100]`), rotated start (`[880,140,860,930,100,880,120,90]`, begins at top-right), concave or crossed (`[100,100,900,100,900,900,800,200]`, passes the ordering checks but fails convexity), collinear/zero area, area under 4% (`[0,0,150,0,150,150,0,150]`), aspect outside 0.2..5 (`[0,0,1000,0,1000,150,0,150]`, measured as average opposite edge lengths in 0..1000 units).
  - `coversPage` true for `[100,100,900,120,880,900,120,880]`, false for a quad of about 10% (`[300,300,620,300,620,620,300,620]`).
- [ ] **Step 2: Run `cd app && npx vitest run src/lib/quad.test.ts`**, expect FAIL (module missing).
- [ ] **Step 3: Implement `parseQuad` and `coversPage` in `app/src/lib/quad.ts`.** Never throws. Ordering: `x1 < x2`, `x4 < x3`, `y1 < y4`, `y2 < y3`. Convexity: the four cross products of consecutive edges all share one sign (all non-zero). Area by shoelace. Minimum area for `parseQuad` is 4% (40 000, same as `crop.ts` `MIN_AREA`) so items keep their quad for the scan frame; `coversPage` (25%, 250 000) gates the page photo switch.
- [ ] **Step 4: Run the test**, expect PASS.
- [ ] **Step 5: Extend existing tests, see them fail, make them pass.**
  - `doctype.test.ts`: `parseReadMeta` returns `quad` from a valid reply, `quad: null` for an invalid one, and invalid JSON still gives all three null. Implement by calling `parseQuad(r.quad)`.
  - `prompts.test.ts`: the appended tail becomes the existing docType/box sentence followed by exactly: `' Also give quad: the four corners of that paper, note or card as [x1, y1, x2, y2, x3, y3, x4, y4] scaled 0 to 1000, x before y, in the order top-left, top-right, bottom-right, bottom-left as seen in the photo.'`; `READ_SCHEMA` has `quad` with integer items, `required` still `['lines']`. Add `quad` to the schema and `optionalProperties`.
  - `process.test.ts`: a read with a valid quad saves `quad`; a read with `quad: null` saves no `quad` key. `processPage` spreads `...(quad ? { quad } : {})`.
  - `read.ts`: return type gains `quad: Quad | null` (comes through the `parseReadMeta` spread).
- [ ] **Step 6: Rules.** In the pages `create, update` rule add `&& (!('quad' in request.resource.data) || (request.resource.data.quad is list && request.resource.data.quad.size() == 8))`. In `rules.emulator.test.ts` add: denies `quad: [1,2,3]`, denies `quad: null`, allows a page with an 8-number quad. These skip without Java; say so in the report.
- [ ] **Step 7: Run the full check command**, exit 0.
- [ ] **Step 8: Commit** `feat: cloud read returns the page outline corners`.

### Task 2: homography, warp and `useStraightened` (about 0.7 h)

**Files:**
- Modify: `app/src/lib/quad.ts` (`homography`, `applyH`, `warpSize`, `straightenToDataUrl`), `app/src/lib/quad.test.ts`
- Create: `app/src/lib/useStraightened.ts`, Test: `app/src/lib/useStraightened.test.ts`

**Interfaces:**
- Consumes: `Quad`, `parseQuad` from Task 1.
- Produces:
  - `homography(src: [number, number][], dst: [number, number][]): number[] | null` (3x3 row-major, `h[8] = 1`; null when the 8x8 system is singular).
  - `applyH(h: number[], x: number, y: number): [number, number]`.
  - `warpSize(q: Quad, imgW: number, imgH: number, maxSide = 1024): { w: number; h: number } | null` (null when either side is under 64 px).
  - `straightenToDataUrl(src: string, q: Quad, maxSide = 1024): Promise<string>` (rejects on load failure, no 2d context, or a mostly empty result).
  - `useStraightened(key: string, photo: string | undefined, quad: Quad | null | undefined): string | null` (null until ready and on every failure).

- [ ] **Step 1: Write failing math tests in `quad.test.ts`**
  - Identity: `homography` of the unit square onto itself maps `(0.5,0.5)` to `(0.5,0.5)` within 1e-9.
  - Corners map exactly (within 1e-6): rect `[[0,0],[400,0],[400,300],[0,300]]` -> tilted quad `[[120,90],[880,140],[860,930],[100,880]]`, each corner lands on its partner.
  - Singular: three collinear source points return null.
  - `warpSize`: quad `[0,0,1000,0,1000,1000,0,1000]` on a 1024x768 image gives `{ w: 1024, h: 768 }`; on 2048x1536 it caps to `{ w: 1024, h: 768 }`; a 4% quad on a 200x200 image returns null (under 64 px).
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement the pure functions.** `homography`: build the standard 8x8 DLT system and solve with Gaussian elimination with partial pivoting (pivot below 1e-12 -> null). `warpSize`: convert the quad to pixels, `w` = mean of top and bottom edge lengths, `h` = mean of left and right, scale so the long side is at most `maxSide`, round.
- [ ] **Step 4: Run**, expect PASS.
- [ ] **Step 5: Implement `straightenToDataUrl`** (no unit test; needs a real canvas, like `cropToDataUrl`). Load the image, draw it to a source canvas, compute `H = homography(outputRectCorners, quadPixelCorners)` (inverse mapping: output pixel to source point), loop over output pixels, bilinear-sample the source `ImageData`, `putImageData`, `toDataURL('image/jpeg', 0.85)`. Reject when `warpSize` or `homography` is null, or when more than half the output samples fall outside the source. One pass on at most 1024 px is acceptable; it runs inside the idle callback from Step 6.
- [ ] **Step 6: Write failing hook tests, then implement `useStraightened`.**
  - Tests (`@testing-library/react` `renderHook`, mock `straightenToDataUrl` with `vi.mock('./quad', ...)` keeping the real `parseQuad`): returns null for a missing photo or invalid quad without calling the warp; returns the data URL after the mock resolves; returns null and logs no unhandled rejection when the mock rejects; when the key changes before the first promise resolves, the old result is never returned.
  - Implementation: validate with `parseQuad`; module-level `Map<string, string>` cache keyed `${key}|${quad.join(',')}` (hit returns synchronously); otherwise schedule the warp with `requestIdleCallback` (fallback `setTimeout(…, 0)`), keep the `alive` flag pattern from `ScanFrame`, store successes in the cache. Data URLs need no revoke. Add `// ponytail: in-memory cache of data URLs, never evicted; add an LRU if long sessions show memory pressure` and `// ponytail: warps on idle after mount, not on scroll into view; add an IntersectionObserver if long documents feel slow`.
- [ ] **Step 7: Run the full check command**, exit 0.
- [ ] **Step 8: Commit** `feat: straighten page photos from the cloud outline`.

### Task 3: the `Straightened | Original` switch, scan frames, fixtures (about 0.7 h)

**Orchestrator step before this task:** the orchestrator updates `DESIGN.md` inline (Document content: the Straightened/Original switch under each page photo, default Straightened, caption; layout note: the photo box keeps its aspect while computing). The brief points to `DESIGN.md` and names `frontend-design:frontend-design`, `apple-design` and `no-ai-slop`.

**Files:**
- Modify: `app/src/components/PageBlock.tsx` (`Photo` area, around L75-78), `app/src/components/PageBlock.test.tsx`
- Modify: `app/src/components/TypeView.tsx` (`ScanFrame`, around L92-118); `PrintView.tsx` needs no change, it renders `ScanFrame`
- Modify: `app/src/screens/DocumentScreen.tsx` (mobile thumbnail strip, around L109)
- Modify: `app/src/fixtures.ts` (a tilted quad on one page of the default wireframe document; mark it `// the quad is made up for this sample photo`, e.g. `[120,90,880,140,860,930,100,880]`)

**Interfaces:**
- Consumes: `useStraightened(key, photo, quad)`, `coversPage(quad)`, `parseQuad`, `straightenToDataUrl` from Tasks 1 and 2; `frameAspect` from `crop.ts`.

- [ ] **Step 1: Write failing tests in `PageBlock.test.tsx`** (mock `@/lib/useStraightened` to return a data URL or null):
  - With a straightened URL and a page-covering quad: two buttons named `Straightened` and `Original`, `Straightened` has `aria-pressed="true"`, the img src is the straightened URL, the caption text is present.
  - Clicking `Original` sets its `aria-pressed="true"` and the img src becomes the original photo; the caption is hidden.
  - With the hook returning null, or a quad under 25% (`coversPage` false): no switch, the original photo shows.
  - `masked` true: the shown image keeps the blur class in both states.
- [ ] **Step 2: Run**, expect FAIL.
- [ ] **Step 3: Implement in `PageBlock`.** `const straight = useStraightened(page.id, photo, page.quad && coversPage(page.quad) ? page.quad : null)`; state `view: 'straightened' | 'original'` in memory, default `'straightened'`. Render `Photo` with `straight ?? photo` per the view; below it, only when `straight` exists, a `role="group" aria-label="Photo view"` pair of `Button variant="outline"` with `aria-pressed`, sizes `h-11 md:h-8`, and the caption in `text-[0.8125rem] text-muted-foreground` while Straightened is shown. No `WhereLabel` here: the header already says `Read in cloud`.
- [ ] **Step 4: `ScanFrame`.** When `parseQuad(quad)` is valid, use `straightenToDataUrl(photo, quad)` instead of `cropRect` + `cropToDataUrl`, with `aspect = frameAspect(type, { x: 0, y: 0, w, h })` from the warp output size; on rejection fall back to the existing box crop. Pass `quad={first?.quad}` from `ScanCard` and `PrintView`. Blur prop unchanged, so gift cards stay blurred on screen and in print.
- [ ] **Step 5: Thumbnail strip** in `DocumentScreen`: a small `Thumb` wrapper that calls `useStraightened(pg.id, src, quad)` (same cache, no second warp) and passes `straight ?? src` to the existing `Photo small blurred={masked}`. No switch on thumbnails.
- [ ] **Step 6: Fixture** quad on one page, so the switch shows in the wireframes.
- [ ] **Step 7: Run tests**, expect PASS; run the full check command, exit 0.
- [ ] **Step 8: Visual check.** Run the app's wireframe route at 375, 768, 1280 and 1440 px: switch visible under the fixture page photo, 44 px buttons on 375, no layout jump while the warp computes (the `Photo` box keeps `aspect-[3/4]`-or-image height), gift card fixture blurred in both views, print preview of the receipt/gift card uses the straightened frame. Fix every dial or anti-slop mismatch against `DESIGN.md` before counting the pass done.
- [ ] **Step 9: Commit** `feat: Straightened and Original switch on page photos`.

---

**After Task 3 (orchestrator):** `superpowers:requesting-code-review` and `ponytail-review` on the branch diff, `graphify update .` (new files `quad.ts`, `useStraightened.ts`), the README line "The cloud model does the vision (reading and the page outline); Gemini Nano does the text tasks.", final verification. Deploy only when the user asks.

**If time runs short, cut in this order:** (1) Task 3 Step 5, thumbnails stay original; (2) Task 3 Step 4, scan frames keep the box crop and print keeps it too; (3) the hook's idle scheduling, warp straight in the effect. Tasks 1 and 2 and the PageBlock switch are the core and are never cut.
