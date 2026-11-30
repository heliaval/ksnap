<p align="center">
  <img src="docs/readme/banner.svg" alt="kSnap: snap a page on your phone, and the typed, searchable copy is waiting on your laptop" width="100%">
</p>

<p align="center">
  <a href="https://ksnap-29e78.web.app">Live site</a> ·
  <a href="#run-it-locally">Run it locally</a> ·
  <a href="#how-it-uses-firebase">Firebase</a> ·
  <a href="#privacy">Privacy</a>
</p>

# kSnap

kSnap turns photos of paper into typed, searchable, filed copies. Snap a page on your phone. By the time you sit down at your laptop, the clean copy is there: straightened, transcribed exactly as written, math rendered, titled and filed.

I wrote it for my own homework. I write in cursive, and my discrete math, calculus and chemistry pages were stuck on paper; typing them up took longer than doing them. It works the same for worksheets, notes, receipts, tickets, gift cards and forms.

Built for #BuildHybridAI 2026 with Firebase AI Logic hybrid inference.

## A look around

**Home.** It has one headline, one sentence and three steps, set over a field of sage slats that ripple and light up under the pointer.

<img src="docs/readme/home.png" alt="kSnap home page: the Snap! headline, Get started and How it works buttons, and the three steps over a sage slat background" width="100%">

**Library.** Each document is a white sheet lying on a second sheet. Tickets, passes, receipts and sticky notes lean toward the pointer as it comes near and settle flat when it leaves; full pages stay flat. Slow black strands drift behind everything.

<img src="docs/readme/library-lean.png" alt="Animation: the pointer moves across the Library cards, and the day pass ticket and the receipt tilt toward it in 3D" width="100%">

**Walkthrough.** The first visit to the Library plays a short tour that adds a real handwritten note, reads it and files it as the Sample card.

<img src="docs/readme/walkthrough.png" alt="The Library walkthrough: the sample note's photo next to its typed lines and math, labelled Read in cloud and Filed on device, under the caption for that step" width="100%">

Captured from the local app with sample data at 1280 x 800.

<p align="center">
  <img src="docs/readme/how-it-works.svg" alt="Four steps: a tilted photo with its four corners marked, the straightened page in a Library card frame, the typed lines with line labels, and a ticket card filed on device" width="100%">
</p>

## Features

**Library.** Your documents, newest first, as Cards or as a List (the choice is remembered per device). Each card is a white sheet on a second sheet: the corrected picture of page 1 sits inset 10px in a white mat, with a back sheet offset 5px up and right. Tickets and passes are wide with a perforated stub, receipts are tall, sticky notes are square, and full pages are 3:4. With a mouse, the smaller items lean toward the pointer as it comes close.

**Walkthrough.** The first visit to the Library runs a six-step tour. It adds a real green lined sticky note: the photo glides into the + button, lands as a card, straightens, its lines are read, then it is titled and tagged, and it settles into the grid as the one Sample card. The tour makes no AI call. Replay it from the Tutorial link in the header.

**Paper colour and ruling.** The cloud read reports the paper's colour (cream, yellow, pink, blue, green, orange, grey, kraft) and its ruling (lined, dotted, grid, blank). Library cards take that colour from a fixed table of tints, each tested to hold ink at 4.5:1 or more.

**Straightened, on white.** The same cloud read returns the four corners of the paper, and the browser warps the photo flat from them. Everything outside the paper becomes white. Pages keeps an Original view so you can check the read against the untouched photo.

**Hidden search labels and filled fields.** Each page read also returns 15 to 30 lowercase search labels (synonyms, names, places, months and years in words) and the fields the page shows, such as Store, Total, Event, Date, Time and Seat. A document keeps up to 60 labels. Only the tags show; "Show all labels (N)" in Details reveals the rest. Search uses all of them.

**Search in plain language.** Ask "receipts from last week over $30". Keywords narrow the list to 12 candidates, then Gemini Nano picks and orders them and says why each matched.

**Grouping.** When a new page looks like part of an existing document, kSnap asks ("Looks like page 3 of ...") with one yes or no question. It never moves a page without your tap.

**LaTeX repair.** A line that fails to render shows the error and a Fix LaTeX button. The fix changes the syntax only, never the content, and the result says where it ran.

**Edit, print, export.** Every line is editable inline; the editor never rewrites your words on its own. Preview print and Export produce a clean, text-first layout through the browser's print dialog, so Save as PDF works everywhere.

**Delete.** A More menu on each card and row, and the document header, offer Delete. One confirmation, then the document, its pages and its photos are removed.

**Gift-card masking.** Card numbers keep only their last 4 digits and PINs are hidden, in text, labels, fields and print. Gift cards show a masked placeholder in the Library, never the photo, and their photo stays blurred on the document page until you press Show.

## How the AI work is split

Every result carries a label that says where it ran: "Read in cloud", "Filed on device", "Searched on device", "Fixed on device".

**Gemini in the cloud reads every page.** One call per page, 5.7 to 7.5 s in testing, with a prompt that says to copy exactly what is written and never correct it. On my 5 math test pages, all 5 parsed and 145 of 147 blocks rendered. The same call returns the paper outline, colour, ruling, search labels and fields.

**Gemini Nano in Chrome does the text work, never the images.** Filing (title, type and up to 5 tags, about 1.2 s warm), grouping (5 of 5 correct in testing), search, and LaTeX repair (about 1.5 s). Only text is sent to it.

**Why Nano never reads pages.** In testing it rewrote handwritten answers toward the textbook answer, misread math, invented lines and took 15 to 27 s per page. Reading is the one job where changing the text is a failure, so the cloud does it.

**Phones and unsupported laptops** have no Nano. Every on-device call uses `PREFER_ON_DEVICE`, so it falls back to the cloud and the label says "in cloud".

## How it uses Firebase

- **Authentication:** Google sign-in, and email and password (sign in, create an account, password reset email).
- **Cloud Firestore:** documents, lines, small card thumbnails and the page photos (stored as JPEG data in a per-page document, under 900 KB each), with offline persistence and live sync from phone to laptop. kSnap does not use Cloud Storage.
- **Firebase AI Logic** (`firebase/ai`, Gemini Developer API): all model access. Gemini in the cloud for page reads, and the hybrid on-device path to Gemini Nano in Chrome for filing, grouping, search and LaTeX repair.
- **Remote Config:** the cloud model name and the prompts, so a prompt change needs no redeploy. Built-in defaults apply when a fetch fails.
- **App Check:** protects the AI calls. reCAPTCHA v3 when a site key is set; otherwise per-device debug tokens (see below).
- **Hosting:** serves the built app with security headers and an SPA rewrite.

There are no Cloud Functions; everything runs in the browser against Firebase.

## Privacy

- Firestore rules let only the signed-in owner read, write or delete their own documents, pages and photos. Writes are size-checked and type-checked.
- Page photos go to Gemini in the cloud for reading. Gemini Nano gets text only, and it runs on your machine.
- Gift-card numbers and PINs are masked before they become labels or fields, and the photo never appears on a Library card.
- Delete removes the document with all its pages and photos.
- Sample photos in `app/public/fixtures/` are removed from the build, so they never ship.
- The App Check debug token lives only in `app/.env.development.local`, which Vite does not load for `npm run build`.

<p align="center">
  <img src="docs/readme/palette.svg" alt="kSnap colour tokens from nice-color-palettes #92 and the eight paper tints" width="100%">
</p>

## Run it locally

You need Node.js 20 or newer and a Firebase project with Authentication (Google and Email/Password), Firestore, AI Logic (Gemini Developer API), Remote Config and App Check enabled.

```sh
cd app
npm install
cp .env.example .env.local   # fill in the values from your Firebase web app
npm run dev
```

`app/.env.example` lists `VITE_FB_API_KEY`, `VITE_FB_AUTH_DOMAIN`, `VITE_FB_PROJECT_ID`, `VITE_FB_APP_ID`, `VITE_FB_MESSAGING_SENDER_ID` and `VITE_RECAPTCHA_V3_SITE_KEY`. Without the first five, the app shows a setup message instead of starting.

**App Check on localhost.** Run the app once, copy the debug token it prints in the browser console, and register it in the Firebase console under App Check > Apps > Manage debug tokens. Put it in `VITE_APPCHECK_DEBUG_TOKEN` inside `app/.env.development.local`, never in `.env.local` or `.env.example`, and never commit it. The debug provider only activates on `localhost`.

**App Check on the hosted site.** Without a reCAPTCHA key, each device registers its own debug token: open `https://ksnap-29e78.web.app/?debug=1`, copy the token from the strip at the top, and add it under App Check > kSnap web > Manage debug tokens. `?debug=0` turns debug mode off on that device. On an unregistered device the AI calls fail by design.

**On-device AI (optional).** In desktop Chrome, set these two flags to Enabled and relaunch:

- `chrome://flags/#prompt-api-for-gemini-nano`
- `chrome://flags/#optimization-guide-on-device-model`

The model downloads on first use: open a document and press "Turn on on-device AI". Without it, everything still works through the cloud.

## Scripts

Run from `app/`:

```sh
npm run dev      # Vite dev server
npm test         # Vitest, single run
npm run lint     # oxlint
npm run build    # type-check, then production build into app/dist
```

Deploy (log in once with `npx firebase-tools login`):

```sh
cd app && npm run build && cd ..
npx firebase-tools deploy --only hosting,firestore:rules --project ksnap-29e78
```

## Project structure

```
app/                  React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Motion
  src/ai/             prompts, page read, filing, search, LaTeX repair
  src/data/           Firestore reads and writes, page processing, thumbnails
  src/lib/            pure helpers: outline warp, paper tints, masking, LaTeX
  src/components/     cards, rows, ticket, walkthrough, backgrounds
  src/screens/        Home, Library and Document screens
  src/wireframes/     the same screens with sample data, at /wireframes
  public/             icons and the web manifest
docs/                 design spec, plans, demo script, wireframes, README art
DESIGN.md             palette, type, layout and the anti-patterns list
firestore.rules       owner-only access with size and type checks
firebase.json         Hosting and Firestore config
```

The README images in `docs/readme/` are drawn from `DESIGN.md`: the palette tokens, the Library card frame, the ticket stub, the paper tints, and the slat and strand textures of the Home and Library backgrounds. The two small animations in them stop under reduced motion.

## License

Apache-2.0. See `LICENSE`.
