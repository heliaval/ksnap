# kSnap

Snap any paper document with your phone. By the time you sit down at your laptop, a clean, editable copy is already there.

I wrote kSnap for my own homework. I write in cursive, and my discrete math, calculus and chemistry pages were stuck on paper. Typing them up by hand took longer than doing them. kSnap reads the page, keeps what I wrote exactly as I wrote it (wrong answers included), renders the math, and lets me fix a line and save a PDF. It works the same for worksheets, notes, receipts and forms.

Built for #BuildHybridAI 2026 with Firebase AI Logic hybrid inference.

![Wireframe with sample data: document with transcribed lines next to the page photo](docs/wireframes/05-document-done.jpg)

*Images below are wireframes with sample data.*

## How the hybrid split works

Two models, each doing the work it was good at in testing. Every result in the UI says where it ran.

**Cloud (Gemini, through Firebase AI Logic) reads every page.**
- One call per page, 5.7 to 7.5 s, with a prompt that says to copy exactly what is written and never correct it.
- All 5 math test pages parsed, 145 of 147 blocks rendered, and every cursive answer I checked on the chemistry page was correct.
- Labelled "Read in cloud".

**Gemini Nano on the laptop does the text work, never the images.**
- Filing: title, type and up to 5 tags for each document, about 1.2 s warm. Labelled "Filed on device".
- Grouping: suggests "Looks like page 3 of ..." with one yes/no question per recent document (5 of 5 correct in testing). It never moves a page without your tap.
- Plain-language search such as "receipts from last week over $30". Keywords narrow the list to 12 candidates, then Nano picks and orders them. Labelled "Searched on device".
- LaTeX repair for lines that fail to render, about 1.5 s. It changes the syntax only, never the content. Labelled "Fixed on device".

**Why Nano never reads pages.** In testing it rewrote handwritten answers toward the textbook answer, misread math, invented lines and took 15 to 27 s per page. Reading is the one job where changing the text is a failure, so the cloud does it.

**The cloud model also finds the page outline.** The same read returns the four corners of the paper, and the browser straightens the photo from them. A Straightened | Original switch under each photo shows both.

**Phones and unsupported laptops** have no Nano. Every on-device call uses `PREFER_ON_DEVICE`, so it falls back to the cloud on its own and the label says "in cloud".

The gain is workflow. You snap on the phone and the copy is waiting on the laptop.

![Wireframe with sample data: library with a grouping suggestion](docs/wireframes/03-library-grouping-suggestion.jpg)
![Wireframe with sample data: plain-language search](docs/wireframes/04-library-search-results.jpg)
![Wireframe with sample data: print preview of a receipt](docs/wireframes/08-print-preview-receipt.jpg)

## Firebase services

- **AI Logic**: all model access, cloud and on-device, through `firebase/ai`.
- **App Check**: per-device debug tokens (no reCAPTCHA). On localhost the token comes from `.env.development.local`; on the hosted site each device opens `?debug=1` and registers its own.
- **Authentication**: Google sign-in.
- **Firestore**: documents, lines and page photos, with live sync from phone to laptop.
- **Remote Config**: cloud model name and prompts, so a prompt change needs no redeploy.
- **Hosting**: the built app.

## Setup

You need Node.js 20 or newer and a Firebase project with Google sign-in, Firestore, AI Logic (Gemini Developer API) and App Check enabled.

```sh
cd app
npm install
cp .env.example .env.local   # fill in the values from your Firebase web app
```

`.env.example` lists the variables: `VITE_FB_API_KEY`, `VITE_FB_AUTH_DOMAIN`, `VITE_FB_PROJECT_ID`, `VITE_FB_APP_ID`, `VITE_FB_MESSAGING_SENDER_ID`, and `VITE_RECAPTCHA_V3_SITE_KEY`. `VITE_APPCHECK_DEBUG_TOKEN` is dev only and lives in `.env.development.local`.

**App Check on localhost.** Run the app once, copy the debug token it prints in the browser console, register it under App Check > Apps > Manage debug tokens, and put it in `VITE_APPCHECK_DEBUG_TOKEN` inside `app/.env.development.local` (not `.env.local`). Vite does not load that file for `npm run build`, so the token can never reach the hosted bundle. Never commit it. The debug provider only activates on `localhost`.

**On-device AI (optional).** Use desktop Chrome (I tested on Chrome 158). Set both of these flags to Enabled, then relaunch Chrome:

- `chrome://flags/#prompt-api-for-gemini-nano`
- `chrome://flags/#optimization-guide-on-device-model`

The model downloads on first use: open a document and press "Turn on on-device AI". kSnap sends only text to Nano. Without any of this, everything still works through the cloud.

## Run, test, deploy

```sh
cd app
npm run dev      # local dev server
npm test         # unit tests
npm run build    # type-check and production build into app/dist
```

**App Check on the hosted site.** There is no reCAPTCHA key; each device registers a debug token. On each device (laptop, phone), open `https://ksnap-29e78.web.app/?debug=1`. A strip at the top shows the token with a Copy button. In the Firebase console go to App Check > kSnap web > Manage debug tokens > Add, and paste it. Open `?debug=0` to turn debug mode off on that device. Visitors whose device is not registered see their AI calls fail by design.

The build removes `dist/fixtures`, so private sample photos in `app/public/fixtures/` never ship.

Deploy (log in once with `npx firebase-tools login`):

```sh
cd app && npm run build && cd ..
npx firebase-tools deploy --only hosting,firestore:rules --project ksnap-29e78
```

## More

- Design spec: `docs/superpowers/specs/2026-11-26-ksnap-design.md`
- Demo script: `docs/demo-script.md`

## License

Apache-2.0. See `LICENSE`.
