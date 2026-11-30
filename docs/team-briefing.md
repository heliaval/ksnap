# kSnap team briefing

## Links

- Live website: [https://ksnap-29e78.web.app](https://ksnap-29e78.web.app)
- GitHub: [https://github.com/heliaval/ksnap](https://github.com/heliaval/ksnap)
- Hackathon page (#BuildHybridAI 2026): [https://firebasehybridaihackathon.devpost.com/](https://firebasehybridaihackathon.devpost.com/)

Read this once, top to bottom, and you can present kSnap to the #BuildHybridAI 2026 judges. Every fact comes from the repo.

Quick facts:

| Item | Value |
|---|---|
| Name | kSnap |
| Hackathon | #BuildHybridAI 2026, Firebase hybrid AI |
| Entry due | Nov 30 2026, 2:00 PM PT |
| Live site | https://ksnap-29e78.web.app |
| Repo | github.com/heliaval/ksnap (default branch `ksnap-v1`) |
| Firebase project ID | `ksnap-29e78` |
| License | Apache-2.0 |
| Stack | React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, Motion, Firebase |

---

## 1. Pitch

Links: [Live website](https://ksnap-29e78.web.app) | [GitHub](https://github.com/heliaval/ksnap) | [Hackathon page](https://firebasehybridaihackathon.devpost.com/)

### The one-paragraph pitch

kSnap turns photos of paper into typed, searchable, filed copies. You snap a page on your phone. By the time you sit down at your laptop, the clean copy is there: straightened, transcribed exactly as written, math rendered, titled and filed. The author wrote it for their own homework. They write in cursive, and their discrete math, calculus and chemistry pages were stuck on paper, so typing them up took longer than doing them. It works the same for worksheets, notes, receipts, tickets, gift cards and forms. The hybrid AI split is the core of the entry. Gemini in the cloud reads every page, because reading handwriting is the one job where changing the text is a failure and Gemini Nano was not good enough at it in testing. Gemini Nano, running in Chrome on the laptop, does the text-only work: filing, grouping pages, plain-language search and LaTeX repair. Firebase AI Logic routes each call, and every result carries a label that says where it ran.

### The 30-second elevator version

"My homework is in cursive, on paper, and retyping it took longer than doing it. kSnap fixes that. I snap a page on my phone and the typed copy shows up on my laptop: straightened, math as math, every line exactly as I wrote it, wrong answers included. The cloud model reads the page. Gemini Nano on the laptop files it, groups pages, searches in plain language and repairs broken LaTeX, with text only. Firebase AI Logic picks the right model for each job, and every result tells you which one ran."

### Three things to land with judges

1. The split is deliberate and tested. Nano rewrote handwritten answers toward the textbook answer, misread math, invented lines and took 15 to 27 s per page. So the cloud reads and Nano never sees an image.
2. It is a real Firebase build: AI Logic hybrid inference, App Check, Authentication, Firestore, Remote Config and Hosting. No Cloud Functions and no Cloud Storage.
3. It is honest about where work ran. Labels say "Read in cloud", "Filed on device", "Searched on device", "Fixed on device".

---

## 2. Demo script

This script follows the code at HEAD of `ksnap-v1` (commit `49cb439`). GitHub and the live site both run that commit, with the Firestore rules deployed alongside it (section 16).

### Before you start (preparation checklist)

- Use desktop Chrome with the Gemini Nano flags on and the model downloaded: `chrome://flags/#prompt-api-for-gemini-nano` and `chrome://flags/#optimization-guide-on-device-model` both Enabled, then relaunch. Open any document and press "Turn on on-device AI" once. Make one throwaway on-device call so the first real call is not the cold start.
- No App Check setup is needed in a normal browser. The live site uses the Fraud Defense provider, and a cloud read works in a fresh Chrome incognito window with no debug token. A debug token is only for `localhost` or an automated browser (section 12).
- If a device still shows the "This device needs App Check registration" strip, it once opened `?debug=1`. Open `https://ksnap-29e78.web.app/?debug=0` on it to remove the strip.
- Sign in on the phone and the laptop with the same account.
- Have a Library with real documents: a handwritten worksheet or notes page, a receipt, a ticket or pass with a date, and a sticky note.
- Have one earlier document with a line whose LaTeX fails to render, so Fix LaTeX is certain. Check that it still fails before you start.
- Set laptop zoom to 125 percent, close other tabs, silence notifications.
- Have the demo video open in another tab as a fallback.

### Walkthrough

| Step | Where | What to click | What the screen shows | What to say |
|---|---|---|---|---|
| 1 | Home (`/`) | Nothing yet | One headline, "Snap!", one sentence, three steps, over a field of sage slats that ripple and light up under the pointer. Top left: the K mark and wordmark. Top right: Sign in. | "My homework is in cursive, on paper. Getting it into a document meant retyping all of it. kSnap fixes that." |
| 2 | Home | Click "How it works" | The page blurs except the three step boxes. A caption types out above them in large plain text. "Click or tab to continue" sits at the bottom. The Read box says "Any page is read in the cloud, math included." | "Three steps: Snap, Read, Finish. Reading happens in the cloud. Filing happens on the device." |
| 3 | Home walkthrough | Click anywhere to advance, through the third step | Step 1 says the project is a Firebase hybrid AI project and names Firebase AI Logic and Gemini. Step 2 says Gemini reads any page in the cloud, from homework and receipts to tickets and sticky notes: it copies every line as written, turns math into LaTeX and finds the outline of the paper. Step 3 says Gemini Nano titles and files it on this device, with cloud fallback, and the document is saved in Firestore. The last step shows a Continue button. | "This is the whole architecture in 20 seconds. No AI call has happened yet." |
| 4 | Home | Click Continue, then the sign-in card appears (or "Open library" if already signed in) | The sign-in card: Continue with Google, email and password, Sign in or Create account, Forgot password. | "Sign in is Firebase Authentication: Google, or email and password." |
| 5 | Library (`/docs`) | Sign in, then point at the "Add a document" button | Black strands drift slowly in the background. A heading, "What are you looking for?", the prompt bar with a typing placeholder, and the status line "Connected to PC, Gemini Nano 4" when the model is on the device. Below it, "Your documents" with a deep green "Add a document" button (plus icon and text) beside the Cards and List toggle. It opens the same photo or file picker as the + in the prompt bar. | "This is the Library. The prompt bar is how I find things. Add a document, or the +, is how I add them." |
| 6 | Library, first sign-in only | Let the tour play, or use Replay tutorial in the header | A six-step tour. A real photo of a green lined sticky note glides into the + button and lands untouched, background and all. The note's outline draws in, everything around it turns white, and the flat note fades in (about 2.4 s). Then its lines are read, it is titled and tagged, and it settles into the grid as the one Sample card. The tour makes no AI call. | "This is a scripted tour, so it works for anyone. It shows the path a real page takes, from the raw photo to the straightened note." |
| 7 | Library, phone | On the phone, press "+ Add" in the docked prompt bar and snap a page (a receipt works well) | On the laptop the new card appears live, first as reading, then as a card. | "I snap on the phone. The laptop shows it while I am still holding the phone." |
| 8 | Library, laptop | Wait for the read | The card gains a corrected picture of the page, then a title. Typical cloud read time in testing: 3.5 to 8.1 s depending on the page. | "The cloud model reads every line exactly as written. Firebase AI Logic sent the page, and App Check protected the call." |
| 9 | Library | Click Cards, then List | Cards: three per row on desktop, two on tablets, one on phones. Every card in a row has the same height (four fifths of a column's width): a white mat with the corrected page-1 picture in a hairline frame. A sticky note has no mat: the card is the note itself, a square with a faint edge, one column wide. A ticket or pass spans two columns as a landscape 3D ticket, picture on the left, title in the middle, a perforated stub on the right with the date and seat. On every card the scan icon and More sit in one row of 44 px buttons. List: hairline rows with a small thumbnail at the left (a square crop for sticky notes), then title, subject, page count and last edited. Sticky notes, receipts, gift cards and tickets show their type name as the subject ("Sticky note", "Receipt") unless you typed one. | "Your choice is remembered per device." |
| 10 | Library, Cards | Move the pointer slowly toward a ticket, a receipt or a sticky note | Everything that is not a full sheet leans toward the pointer within about 120 px and settles flat when it leaves. Tickets lean up to 12 degrees, the others up to 6. Full pages stay flat. | "Tickets and passes are 3D cards. This is pure CSS and Motion, no AI." |
| 11 | Library, Cards | Click the scan icon on a card | A dialog opens over the Library without leaving it: the title, "Page 1 of N", Close, and the page photo. Straightened is the default, with an Original switch and the line "Outline found in the cloud, straightened on this device". Previous and Next (or the arrow keys) move between pages. | "Every card can show its scan. The cloud returned the four corners of the paper and the browser warped it flat. Everything outside the paper is white." |
| 12 | Scan viewer | Click Original, then Straightened, then Close | The photo changes between the flat page and the raw photo. Escape or Close returns to the card. | "Original is the untouched photo, so you can check the read against it." |
| 13 | Library, Cards | On the ticket, click the calendar icon at the foot of the stub | Google Calendar opens in a new tab with the event, the date (and time when the ticket shows one), the seat and a link back to the document. | "kSnap finds the next date on the page. One click puts it in a calendar." |
| 14 | Library | Open a document | The Document page: Add page and Delete in the header, then an editable title and one tools row under it: Add to calendar (when the document has a date, white with the Google Calendar mark), Preview print (outline) and Export (filled) on the left, Details on the right, all compact 36 px buttons. | "Now the document." |
| 15 | Document | Look at the page | One scrolling page. First the transcription in a layout for its type: numbered prompts and answers for homework, a ruled item table and a clear total for a receipt, a dashed stub for a ticket, a mint square for a sticky note. Below it, a Transcript section with the editable lines of the selected page and a Show scan button. No photo inline. | "This is the clean copy. Printed lines are lighter ink, handwritten lines are full ink." |
| 16 | Document | Click Details | The filing subject, "Show as", editable fields (for example Store, Date, Total), a quiet "Show all labels (N)" control, and one muted text line such as "Filed on device · Page 1 read in cloud · 2.1 s". "Show all labels" opens the tags and hidden search labels as one comma-separated line. A newly filed document carries more than 25 of them. | "Gemini Nano filed this on my laptop: title, type, tags and extra search words. Text only. The cloud read returned up to 50 search labels too, which stay hidden until you ask." |
| 17 | Document, Details | Change Show as to another type with fields, for example Ticket or pass | The fields for the new type appear. When all of them are empty, page 1 is read once more in the cloud for that type, and the empty fields fill in. Anything you typed stays. | "If the model picked the wrong type, I correct it, and kSnap reads the fields for the type I chose. It never overwrites what I typed." |
| 18 | Document, Transcript | On the document with a broken line, click Fix LaTeX | A line that fails to render shows the error and a Fix LaTeX button. After the click, the line renders and carries a "Fixed on device" label (or "Fixed in cloud" when there is no Nano). About 1.5 s in testing. | "Nano repairs the syntax only. The content stays the same." |
| 19 | Document, Transcript | Click a line, change a word, click away | The line opens an inline editor. The edit stays. | "The editor never rewrites my words on its own." |
| 20 | Document | Click Preview print in the tools row, then Export | A clean print layout with title, type, date and lines in order. No photos (except in scanned-shape types), no AI labels. While previewing, Close preview and Export sit above the preview card. Export opens the browser print dialog, so Save as PDF works. | "Export is a clean PDF, text first." |
| 21 | Library | Type "receipts from last week over $30" in the prompt bar and send | Your question shows as a message on the right. kSnap's answer on the left lists matching rows with why each matched, labelled "Searched on device". Clear returns to the idle view. | "Search is plain language. Keywords narrow the list to 12 candidates, then Gemini Nano picks and orders them." |
| 22 | Library | Clear, then type "chem homework" and send | The chemistry worksheet shows, labelled "Searched on device" (checked live on 2026-11-30, and "chemistry" finds it too). If Nano finds nothing, fails or takes more than 4 s, the same rows show labelled "Matched by keywords". | "Abbreviations work: chem finds chemistry, hw finds homework. Anything that matches the words always shows, whatever Nano says." |
| 23 | Library | Open the More menu on a card, choose Delete | The menu lists Google Calendar and Apple / Outlook (.ics) first when the document has a date, then Delete. Delete asks: "Delete the document <title>? This removes its pages and photos and can't be undone." | "Delete removes the document, its pages and its photos." Only confirm if the document is disposable. |
| 24 | Anywhere | Close | Back on the Library. | "The cloud reads the page. Nano files, groups, searches and repairs. Firebase AI Logic picks which one runs, and every label says which." |

Optional beats if time allows:

- Grouping: snap page 2 of a document. A suggestion appears, "Looks like page N of <title>", with one yes or no. Nothing moves without a tap. kSnap only suggests a document of the same kind, so a sticky note is never offered as page 2 of a ticket.
- Gift card: its card in the Library is a masked placeholder, never a photo, and has no scan icon. On the document page, Show scan opens the photo blurred until you press Show.
- Nano trouble: if an on-device call times out or fails, the status line reads "Using the cloud model" with the reason (for example "On-device model timed out") and a Retry button. Until you press Retry, text jobs skip the device and go straight to the cloud. In a live test with a forced Nano hang, the keyword results still showed within 5 s.
- Sticky note from a photo: upload a photo of a sticky note with math on it. In the live test on 2026-11-30 the cloud read took 3.7 s, Nano filed it as "Integral equation solution" with 26 labels, and a search for "differential equations" found it.

### What to avoid saying

- Do not claim Nano reads handwriting. It does not, and the README says why.
- Do not promise the live site works for a judge's device without registering it (see section 14).

---

## 3. Feature tour

| Feature | What it does | Where to find it |
|---|---|---|
| Home | One headline "Snap!", one sentence, three steps, MicroSlats background (WebGL) | `/` |
| How it works walkthrough | Blurs the page except three step boxes; a typed caption explains each step; click or Tab to continue | Home, "How it works" button |
| Sign-in | Google, or email and password, create account, forgot-password email | Home: Sign in, Get started, Open library |
| Library | The user's documents, newest first, with a chat-style prompt bar | `/docs` |
| Library walkthrough | Six-step tour on first sign-in that forms one device-only Sample sticky-note card. No AI call. | First visit, or header "Replay tutorial" ("Tutorial" on phones), or `/docs?tour=1` |
| Add a document | Photo or file (JPEG or PNG, up to 25 MB). A primary "Add a document" button in the "Your documents" header (laptop and tablet) and the + in the prompt bar open the same picker. On phones the + in the docked bar reads "+ Add". | Library header and prompt bar |
| Cards and List views | Cards (default) or List, remembered per device | Library, "Your documents" toggle |
| Framed cards | White mat with a 1px edge, picture inset 10 px in a hairline frame, no sheet behind it. Every card in a row has one height (four fifths of a column's width). | Library, Cards |
| Sticky-note card | No mat: the note itself as a square with a faint 1px edge, the straightened photo filling it. Always one column wide, with the scan icon and More to its right. List rows show a square crop. | Library, Cards and List |
| Card buttons | The scan icon and More share one row of 44 px buttons, centred on the title block (top right on tickets). Each card is its own stacking layer, so on phones the docked prompt bar covers them when you scroll. | Library, Cards |
| Ticket card | Two columns wide on tablets and desktop: picture, title, a perforated stub with date, seat and a calendar icon | Library, Cards |
| Pointer lean | Non-sheet cards tilt toward a fine pointer within about 120 px | Library, Cards |
| Paper colour and ruling | Cloud read reports colour and ruling; cards take a fixed tint | Library cards |
| Show scan on cards | Scan icon on every real card except gift cards and the Sample; opens the scan viewer without leaving the Library | Library, Cards |
| Scan viewer | Dialog with the title, "Page N of M", Straightened and Original, Previous and Next (arrow keys too), Close. Pages and photos load only when it opens. | Library card scan icon, Document Show scan |
| Add to calendar | Finds the document's next date and offers a Google Calendar link or an Apple / Outlook `.ics` file. Tickets and passes always; other documents only when the date is still ahead; never receipts or gift cards. | Document tools row, ticket stub icon, More menu |
| Document page | Add page and Delete in the header. Editable title, then one tools row: Add to calendar, Preview print and Export on the left, Details on the right. Then one scrolling page: the type layout, then Transcript | `/docs/:id` |
| Overview | Type-specific transcription layout at the top of the document page | Document |
| Transcript | Page selector, the selected page's status, editable lines, Fix LaTeX, Retry, and Show scan | Document, below the type layout |
| Details | Filing subject, Show as, fields, "Show all labels (N)" (tags and hidden labels as one muted line), and one muted text line saying where filing and the read ran | Document, Details button |
| Typed field read | When every field of the chosen type is empty, page 1 is read once in the cloud for that type; only empty fields fill | Document, after Show as |
| Straightened and Original | Warps the photo flat from the cloud outline; Original shows the raw photo | Scan viewer |
| Line editing | Click or tap a line to edit; pencil always visible on touch | Document, Transcript |
| Fix LaTeX | Repairs failing math syntax only; device first, then cloud | Document, failing line |
| Add page | Adds a photo or file as the next page | Document header (desktop), phone bottom bar |
| Page grouping | "Looks like page N of ..." suggestion; one tap accepts or dismisses. Only documents of the same kind are asked about, and a stored suggestion across types is hidden. | Document or Library |
| Plain-language search | Keywords narrow to 12 candidates and Nano picks and orders them. Words match from the start ("chem" finds "chemistry"), abbreviations such as hw, chem and calc match whole or by their expansions, and type words such as "homework" always match. Documents that match the words always show, labelled "Matched by keywords" when Nano finds nothing, fails or takes more than 4 s. | Library prompt bar |
| Type views | Sticky note, homework strip, receipt, gift card, ticket or pass | Document, top of the page |
| Show as | Manual type override; wins over the read | Details |
| Gift-card masking | Card numbers keep last 4 digits, PINs hidden; masked placeholder in the Library, photo blurred in the scan viewer until Show | Library, Document, print |
| Print and Export | Clean text-first layout; Save as PDF via the browser print dialog | Document tools row (laptop and tablet), phone bottom bar |
| Delete | Removes the document, pages and photos after one confirmation | More menu on cards and rows, Document header |
| Status line | Rotating line in the prompt bar: "Connected to PC, Gemini Nano 4", Online or Offline, or "Using the cloud model" with a reason. When an on-device call times out or fails, it names the trouble and shows a Retry button, and text jobs skip the device until Retry or a re-check finds the model ready. It checks again on window focus and every 10 s while the model downloads. | Library prompt bar |
| App Check strip | Quiet details line for debug-token registration, shown only in a browser that opened `?debug=1` (`?debug=0` removes it); shows the token with Copy | Library, via `?debug=1` |
| Account menu | Profile picture opens name, email, Home, Sign out | Header, top right |
| Wireframes | The same screens with sample data | `/wireframes`, `/wireframes/board`, and others (see section 11) |

Fine print on a few features:

- Labels that say where it ran: "Read in cloud", "Filed on device", "Filed in cloud", "Searched on device", "Searched in the cloud", "Matched by keywords", "Fixed on device". The source comes from the `inferenceSource` on the AI Logic response. On the Document page, Details says it in plain muted text ("Filed on device · Page 1 read in cloud · 2.1 s"); search answers, line fixes, group suggestions, Home and the tutorial keep the small text labels.
- Phone layout: below 768 px the main action sits in a fixed bottom bar, tap targets on coarse pointers are at least 44 by 44 px, and the Library prompt bar docks at the bottom like a chat app. A focused field scrolls clear of the docked bars (`scroll-padding-bottom`).
- iOS Safari: the page declares a light color scheme (a `color-scheme` meta tag and on `html`) and paints `html` with the paper background, so Safari no longer tints its bars dark grey. The body is padded by the safe-area insets so content stays clear of a landscape notch.
- Subjects: sticky notes, receipts, gift cards and tickets file and show their type name as the subject ("Sticky note", "Receipt", "Gift card", "Ticket") unless the user typed one, so Nano never contradicts the read. Homework and other keep Nano's subject.
- Reduced motion and touch: the lean, the cursor light and the strands go static or off.

---

## 4. Architecture

kSnap is a single-page web app. There are no Cloud Functions. Everything runs in the browser and talks to Firebase directly.

```
 PHONE (any browser)                     LAPTOP (desktop Chrome)
 +---------------------+                 +---------------------------------------------+
 | kSnap web app       |                 | kSnap web app                               |
 | snap photo, upload  |                 |  Library, Document, search, print           |
 | (cloud read only,   |                 |                                             |
 |  no Nano)           |                 |   Chrome Prompt API (LanguageModel)         |
 +----------+----------+                 |   Gemini Nano, on device, TEXT ONLY         |
            |                            |   filing, grouping, search, LaTeX repair    |
            |                            +----------+-------------------+--------------+
            |                                       |                   |
            |   firebase/ai (Firebase AI Logic)     |                   |
            |   PREFER_ON_DEVICE for text jobs      |                   |
            |   ONLY_IN_CLOUD for page reads        |                   |
            v                                       v                   |
 +--------------------------------------------------------+             |
 | Firebase AI Logic, Gemini Developer API                |             |
 | cloud Gemini (default gemini-3.5-flash-lite)           |             |
 | page read: lines, docType, box, quad, paper, labels,   |             |
 | fields (JSON schema); typed field read for one type    |             |
 +----------------------------+---------------------------+             |
                              ^                                         |
                              | App Check token on every call           |
                              |                                         |
 +----------------------------+-----------------------------------------v-----+
 | Firebase project ksnap-29e78                                                |
 |  App Check        Fraud Defense (reCAPTCHA Enterprise) provider, enforced   |
 |  Authentication   Google, Email/Password                                    |
 |  Cloud Firestore  users/{uid}/docs/{docId}/pages and /images, owner-only    |
 |                   rules; offline cache; live sync phone to laptop           |
 |  Remote Config    cloud_model, read_prompt, repair_prompt, title_prompt     |
 |  Hosting          app/dist, security and cache headers, SPA rewrite         |
 +-----------------------------------------------------------------------------+
```

Reading the diagram:

1. The phone and the laptop run the same web app and sign in with the same account.
2. The phone snaps a photo. The app shrinks it, stores it in Firestore and sends it to cloud Gemini through AI Logic. The result lands in Firestore and syncs to every signed-in device through live listeners.
3. The laptop sees the page arrive. If the laptop has Gemini Nano, it files and groups the document on device. If no device with Nano opens the document within 30 seconds, a device without Nano runs filing through the cloud fallback.
4. Search, grouping and LaTeX repair also run on the laptop's Nano, with cloud fallback.
5. When the user changes Show as to a type whose fields are all empty, the browser sends page 1's photo to the cloud once more for just that type's fields.
6. Straightening, the scan viewer and the calendar event (Google Calendar link or `.ics` file) are plain browser code with no AI call.

The same flow as Mermaid, in case a slide tool renders it:

```mermaid
flowchart LR
  Phone[Phone browser] -->|photo, base64| Cloud[Cloud Gemini via AI Logic]
  Cloud -->|lines, quad, labels, fields| FS[(Firestore)]
  FS -->|live sync| Laptop[Laptop Chrome]
  Laptop -->|text only| Nano[Gemini Nano via Prompt API]
  Nano -->|title, tags, group, search, LaTeX fix| FS
  AC[App Check] -.-> Cloud
  RC[Remote Config] -.-> Phone
  RC -.-> Laptop
  Auth[Authentication] -.-> FS
  Host[Hosting] -->|serves app| Phone
  Host -->|serves app| Laptop
```

---

## 5. The hybrid AI split

### The rule

Cloud Gemini reads every page image. Gemini Nano only ever receives text. This is enforced in code: `readPage` and `readFields` in `app/src/ai/read.ts` use `InferenceMode.ONLY_IN_CLOUD`, and every other call in `app/src/ai/library.ts` and `app/src/ai/repair.ts` is text only.

### Who does what

| Job | Where it runs | Mode | Input | File |
|---|---|---|---|---|
| Page read (lines, type, outline, paper, labels, fields) | Cloud | `ONLY_IN_CLOUD` | JPEG image plus prompt | `app/src/ai/read.ts`, `readPage` |
| Typed field read (the fields of one chosen type) | Cloud | `ONLY_IN_CLOUD` | Page 1 JPEG plus `FIELDS_PROMPT` | `app/src/ai/read.ts`, `readFields` |
| Filing (title, type, up to 5 tags, up to 15 search labels) | Nano, else cloud | `PREFER_ON_DEVICE` through `run()` | Text of the page, first 3000 characters, plus a hint with page 1's cloud type and first 15 labels | `app/src/ai/library.ts`, `fileDoc` |
| Page grouping (does this page continue that document?) | Nano, else cloud | `PREFER_ON_DEVICE` through `run()` | Last 300 characters of the candidate, first 300 of the new page; only candidates that pass `plausibleGroup` | `continuesDoc` |
| Plain-language search | Nano, else cloud, with keyword matches as the floor | `PREFER_ON_DEVICE` through `run()`, 10 s per side, cut to 4 s overall when keyword matches exist | Query plus up to 12 candidate summaries of about 300 characters each | `findDocs`, `searchDocs` |
| LaTeX repair | Nano first, then one cloud call | `PREFER_ON_DEVICE`, then `ONLY_IN_CLOUD` | The failing segment and its error | `app/src/ai/repair.ts` |

### Why Nano never reads pages

These numbers come from the throwaway spike and from the README:

- Nano with a JSON constraint did not finish one page after about 8 minutes.
- Nano on a full page took 14.8 to 26.7 s, rewrote handwritten answers, dropped lines and invented lines, and produced stray CJK characters. A Nano strip pipeline took 36.7 to 95.6 s per page and drifted.
- Cloud on a full page took 5.7 to 7.5 s and was line-faithful. On the author's 5 math test pages, all 5 parsed and 145 of 147 blocks rendered in KaTeX.
- The cloud verbatim prompt kept the student's wrong answer ("the saturated molecule") on the chemistry page. An earlier prompt changed it to "the branched molecule", which is why the prompt says to copy verbatim and never correct.

The spike model was `gemini-3.5-flash-lite` with 768x1024 JPEGs.

### Test numbers

| Measure | Value |
|---|---|
| Cloud page read | 5.7 to 7.5 s per page |
| Cloud read, live hosted tests | 3.5 s (ticket), 4.4 s and 4.6 s (chemistry), 8.1 s (calculus from phone) |
| Math test pages | 5 of 5 parsed, 145 of 147 blocks rendered |
| Nano filing, warm | about 1.2 s |
| Grouping | 5 of 5 correct in testing |
| LaTeX repair | about 1.5 s |
| Nano on a full page | 14.8 to 26.7 s, invents lines |
| Live site, 2026-11-30, author's Chrome with Nano | "chem homework" and "chemistry" both returned the chemistry worksheet, "Searched on device". A forced Nano hang still showed keyword results within 5 s, with "On-device model timed out" and Retry. A sticky-note photo was read in the cloud in 3.7 s, filed on device as "Integral equation solution" with 26 labels, and found by "differential equations". |

### The cloud read: prompt, schema, output

The prompt is `READ_PROMPT` in `app/src/ai/prompts.ts`. In plain words, it tells the model to:

- transcribe the page exactly as written, in reading order, printed and handwritten;
- give each line a `kind` of printed or handwritten;
- copy every word and number verbatim, even if wrong, and never correct, complete, total or improve anything;
- keep table rows as one line with columns separated by " | ";
- give a `label` (item number or heading) or an empty string;
- use LaTeX only for formulas, inside `$...$`;
- also give `docType`, `box`, `quad`, `paperColor`, `ruling`, `labels` (25 to 50 lowercase search words, including abbreviations such as chem for chemistry and calc for calculus, never a card number or PIN) and `fields` (only those the page shows, for the `docType` it chose).

The response is constrained by `READ_SCHEMA` (JSON mode: `responseMimeType: 'application/json'`):

| Key | Meaning |
|---|---|
| `lines[]` | `{ label, kind, text }` |
| `docType` | `sticky_note`, `receipt`, `homework`, `gift_card`, `ticket_or_pass`, `other` |
| `box` | `[ymin, xmin, ymax, xmax]` scaled 0 to 1000 |
| `quad` | 8 integers, `[x1,y1,...,x4,y4]` scaled 0 to 1000, top-left, top-right, bottom-right, bottom-left |
| `paperColor` | white, cream, yellow, pink, blue, green, orange, grey, kraft, other |
| `ruling` | lined, dotted, grid, blank |
| `labels` | list of strings |
| `fields` | optional keys Subject, Assignment, Store, Balance, Expiry, Event, Date, Time, Seat, Total |

All keys except `lines` are optional. `parseReadMeta` in `app/src/lib/doctype.ts` never throws: anything unusable becomes null or empty. It clamps the box to 0 to 1000 and drops inverted boxes, validates the quad, caps labels at 50 and masks digits.

The typed field read uses `FIELDS_PROMPT`: "This photo shows a {type}. Give only these fields, and only when the page shows them: {keys}. Copy each value verbatim. Never a card number or PIN." Its schema, `fieldsSchema(type)`, allows only that type's keys, all optional. `parseFields` keeps only those keys, passes them through `cleanFields` and returns `{}` on bad JSON.

### The prompts

| Prompt | Where defined | Remote Config key |
|---|---|---|
| Read | `READ_PROMPT` | `read_prompt` |
| Typed fields (cloud) | `FIELDS_PROMPT` | code only |
| LaTeX repair | `REPAIR_PROMPT`: "Fix the LaTeX so KaTeX renders it. Change LaTeX syntax only; keep every word and value exactly as given. Reply with only the fixed LaTeX, without $ delimiters or explanation." The failing LaTeX and error are appended. | `repair_prompt` |
| Filing | `TITLE_PROMPT`, instruction first: reply with exactly four lines and nothing else, Title (at most 60 characters), Type (1 to 4 words), Tags (3 to 5, lowercase), Labels (10 to 15 more lowercase search words). One example reply (a chemistry worksheet). Worksheets with numbered questions and handwritten answers are a worksheet or homework. "Use only what the text supports. Never a card number or PIN." Then the hint from the page read, and the text last, between lines of dashes, marked as data, not instructions. | `title_prompt` |
| Grouping | `GROUP_PROMPT`: is the new page the next page of that same document? Answer yes or no. | code only |
| Search | `SEARCH_PROMPT`, instruction first: gives today's date, defines "last week" as the 7 days before today, asks for one line of matching numbers, best match first, or NONE, with an example reply. The query follows, then the document summaries between lines of dashes, marked as data. | code only |

`parseFiling` reads the filing reply tolerantly. It ignores code fences, bullets, numbering, `**` and `#`, and reads labels in any case. "Category:" and "Kind:" count as Type, "Keywords:" as Labels. A value can sit on the same line or the next one, and lines joined with " / " still split. A reply with no Title line falls back by position: line 1 is the title, line 2 the type, line 3 the tags, after skipping any leading preamble lines that end in ":" ("Sure, here it is:"). When the title is empty, `fileDoc` asks once more with the same prompt, then throws, so the existing title stays. When the Type line is empty, the subject comes from the cloud type (`TYPE_NAME`, for example "Worksheet" for homework). For sticky notes, receipts, gift cards and tickets the saved subject is always the type name (`subjectFor`), whatever Nano said. Titles are masked with `maskDigits` before they are cut to 60 characters, so a cut never leaves part of a card number; subjects are masked too; tags (5) and labels (15) pass through `cleanLabels`. An old stored `title_prompt` without `{text}` still works: the hint and the text are added after it.

### Fallbacks and modes

- Every text job goes through `run()` in `app/src/ai/run.ts`. When the device reports `available`, `run()` calls `ONLY_ON_DEVICE` with a 20 s timeout (10 s for search). A transient error gets one more try. A timeout, input over Nano's limit, or a second failure goes to `ONLY_IN_CLOUD` with a 30 s timeout (10 s for search). When Nano is missing, as on phones and unsupported laptops, the call goes straight to the cloud. The label then says "in cloud".
- The SDK passes the timeout signal only to `session.prompt`, so a hung `create()` or `availability()` used to wait forever. Since `56e5716`, `run()` races each whole device attempt against its own abort timer, so any hang falls back to the cloud.
- A device failure is recorded as one of three reasons: "On-device model timed out", "Text too long for the on-device model" or "On-device model failed". `NotReadableError` (Chrome's safety filter) counts as non-transient, so it gets no retry. The status line then reads "Using the cloud model" with that reason and a Retry button.
- While a reason is set, `run()` skips the device and goes straight to the cloud (a circuit breaker), so one hang does not cost every later call its timeout. Retry clears it, checks the device again and warms up the model. A re-check on window focus that finds the model available clears it too.
- Search races its Nano call against a timer in case the SDK timeout never fires: 4 s when keyword matches exist, else 20 s. Keyword matches show whenever Nano returns nothing, fails or runs out of time.
- Filing waits for a device that has Nano. A device without Nano defers pending filing and grouping by 30 seconds (`pendingDelayMs`), so a Nano laptop that opens the document files it first. A device with Nano runs it right away.
- A Library on a laptop with Nano also files unfiled documents without opening each one (at most 2 at once).
- The on-device model must be downloaded once per laptop through "Turn on on-device AI", which calls `initializeDeviceModel`. `warmUp` creates and destroys one session so the first real call is fast.
- `deviceStatus` reports `unavailable`, `downloadable`, `downloading` or `available` from `LanguageModel.availability`. It, `warmUp`, the model download and every device call use the same text-only English options (`DEVICE_OPTIONS`), so the status line and the calls agree. Before, AI Logic checked for image input too, so a laptop could show "Connected to PC" while every call quietly went to the cloud.
- `run()` calls `ONLY_ON_DEVICE` only after its own availability check, then `ONLY_IN_CLOUD`.

### Remote Config and the cloud model

`DEFAULT_CLOUD_MODEL` is `gemini-3.5-flash-lite`. The key `cloud_model` in Remote Config can override it. A `read_prompt` or `title_prompt` set in Remote Config overrides the prompt in the code. Clear both in the Firebase console, or confirm they are empty: an old `read_prompt` asks for 15 to 30 labels, and an old `title_prompt` has no `{text}` and no Labels line.

---

## 6. Firebase services

| Service | What it does in kSnap | Configuration |
|---|---|---|
| Firebase AI Logic (`firebase/ai`, Gemini Developer API) | All model access: cloud page reads and the hybrid on-device path to Gemini Nano. `getAI(app, { backend: new GoogleAIBackend() })`. | Gemini Developer API enabled, terms accepted, AI monitoring off. App Check enforcement on. |
| App Check | Protects the AI calls. | Fraud Defense (formerly reCAPTCHA Enterprise) provider, registered for kSnap web (see below). Debug tokens only for `localhost` and automated browsers. |
| Authentication | Google sign-in, and email and password (sign in, create account, password reset email). | Providers enabled in the console. Public name "kSnap". |
| Cloud Firestore | Documents, lines, page photos (as base64 JPEG in a document), small card thumbnails. Offline persistence and live sync. | Default database in `nam5`, production mode, rules from `firestore.rules`. `persistentLocalCache` with `persistentMultipleTabManager` so two tabs work. |
| Remote Config | The cloud model name and three prompts, so a prompt change needs no redeploy. | Keys `cloud_model`, `read_prompt`, `repair_prompt`, `title_prompt`. Minimum fetch interval 1 hour. Built-in defaults apply on a fetch failure. |
| Hosting | Serves `app/dist` with security headers, cache headers and a rewrite of every path to `/index.html`. | `firebase.json`. |

Not used: Cloud Functions, Cloud Storage, Analytics. The project was created with Analytics, "Gemini in Firebase" and Google Developer Program all off.

### App Check in detail

Since 2026-11-30 (`49cb439`) the live site uses the Fraud Defense provider, formerly reCAPTCHA Enterprise. Firebase no longer accepts new reCAPTCHA Classic (v3) registrations, so Enterprise is the option left.

- **Code:** `ReCaptchaEnterpriseProvider` in `app/src/firebase.ts`. The site key comes from `VITE_RECAPTCHA_V3_SITE_KEY` in `app/.env.local`, which git ignores. The variable kept its "V3" name to keep the change small.
- **Console:** App Check > Apps > kSnap web shows "Fraud Defense, Registered". AI Logic enforcement is on.
- **Key:** it lives in the Google Cloud project kSnap, under Security > Fraud Defense, for `ksnap-29e78.web.app`, `ksnap-29e78.firebaseapp.com` and `localhost`. There is no secret key. The free tier covers 10,000 assessments a month.
- **Checked:** a cloud read works in a normal Chrome incognito window with no debug token. Any visitor's normal browser passes, so judges need no setup.

Debug tokens still work. They are needed only on `localhost` and in automated or headless browsers, which score low and get "App attestation failed". For an automated browser on the hosted site:

1. Open `https://ksnap-29e78.web.app/?debug=1`. The app creates a UUID once with `crypto.randomUUID()` and stores it in `localStorage` under `ksnap-appcheck-debug`.
2. A strip at the top shows the token with a Copy button.
3. Add the token in the Firebase console under App Check > kSnap web > Manage debug tokens.
4. `?debug=0` removes the token and the strip from that browser.

The strip ("This device needs App Check registration") appears only in a browser that once opened `?debug=1`.

On `localhost`, the token comes from `VITE_APPCHECK_DEBUG_TOKEN` in `app/.env.development.local`. The code reads it only when `import.meta.env.DEV` is true, so a production build never contains it. A dist scan after each deploy found no token-shaped values.

When App Check fails, `appCheckMessage` turns the error into one readable hint: "This device isn't registered for App Check yet. Open the site with ?debug=1 and register the token shown." In a normal browser this should not appear.

### Hosting headers

From `firebase.json`:

| Header | Value |
|---|---|
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Permissions-Policy` | `camera=(self), geolocation=(), microphone=()` |
| `Cache-Control` on every path | `no-cache` |
| `Cache-Control` on `/assets/**` | `public, max-age=31536000, immutable` |

`index.html` and every route are revalidated on each load, so a new release shows without a stale index. The hashed files in `/assets/` are cached for a year, which is safe because each build changes their names. These headers went live with the 19:44 deploy on 2026-11-29. There is no Content Security Policy.

---

## 7. Data model and security rules

### Collections

```
users/{uid}
  tutorialDone: bool                       (the only allowed key)

users/{uid}/docs/{docId}
  title, subject, tags[], titleUserSet, titleSource ('device' | 'cloud' | 'user' | null),
  pageCount, createdAt, updatedAt,
  labels[]            hidden search labels, max 150
  fileLabels[]        Nano's filing labels, up to 15 (rules allow 20); kept so a refresh never loses them
  searchText          first 600 characters of every line, digits masked
  docType             read type, one of six
  docTypeUser         the "Show as" choice; wins over docType
  fields{}            at most 12 keys
  fieldsUserSet       bool, true once the user has saved any field
  fieldsUserKeys[]    the field keys the user typed or cleared, max 12, field names only
  paper{color, ruling}
  thumb               JPEG data URL, rules cap: shorter than 40000 characters
  thumbV              number, version of the stored thumbnail (4 now)

users/{uid}/docs/{docId}/pages/{pageId}
  index, status ('reading' | 'done' | 'error'), error, lines[] (max 400),
  model, readMs, groupSuggestion, groupChecked,
  docType, box[4], quad[8], paperColor, ruling,
  labels[] (max 50), fields{} (max 12),
  fieldsFor[]         the types whose fields were already asked for, max 6, type names only
  createdAt

users/{uid}/docs/{docId}/images/{pageId}
  jpeg                base64 string, shorter than 900000 characters
```

A line is `{ label, kind, text, render, fix, edited }`. `kind` is printed or handwritten. `render` is `ok` or `failed`. `fix` records whether a repair came from the device or the cloud. `edited` is true after a manual edit.

Types, types of documents and the full list of document fields are in `app/src/lib/types.ts`. The README states the photo limit as under 900 KB each.

### Security rules (`firestore.rules`)

The core rule: only the signed-in owner can read, write or delete anything under `users/{uid}`. The function `owner(uid)` checks `request.auth != null && request.auth.uid == uid`.

| Path | Read and delete | Create and update |
|---|---|---|
| `users/{uid}` | owner | owner, and keys only `tutorialDone`, and it must be a bool |
| `users/{uid}/docs/{docId}` | owner | owner and `validDoc`: `docTypeUser` and `docType` in the six types or null, `fields` map with at most 12 entries, `labels` list with at most 150, `fileLabels` list with at most 20, `fieldsUserSet` bool, `fieldsUserKeys` a list of at most 12 drawn only from the ten field names, `paper` map with only `color` and `ruling` from the allowed enums, `thumbV` a number, `thumb` a string shorter than 40000 |
| `.../pages/{pageId}` | owner | owner, `lines` a list of at most 400, `docType` valid, `box` null or a list of 4, `quad` a list of 8, `paperColor` and `ruling` valid, `labels` at most 50, `fields` at most 12, `fieldsFor` a list of at most 6 drawn only from the six types |
| `.../images/{pageId}` | owner | owner, `jpeg` a string shorter than 900000 |

The rules use explicit matches for each path instead of a recursive `users/{uid}/{document=**}` rule. Firestore ORs matching rules, so a recursive owner-write rule would bypass the size limits. The field cap 12, `fieldsUserKeys` and `fieldsFor` went live with the 19:44 deploy on 2026-11-29. The label caps (150 per document, 50 per page) and `fileLabels` come from `23d04e2` and are live with the 2026-11-30 deploy. Always deploy the rules with the code, or the larger label sets fail to save.

Client limits sit just under the rules: `MAX_LINES` is 400 in `app/src/data/process.ts`, `MAX_JPEG` is 900000 in `app/src/data/docs.ts`, and `MAX_THUMB` is 38000 in `app/src/lib/thumb.ts`.

`firestore.indexes.json` is empty (`"indexes": []`).

### Deploy the rules

From the repo root:

```sh
npx firebase-tools deploy --only "hosting,firestore:rules" --project ksnap-29e78
```

Use `npx --yes` and `--non-interactive` in unattended runs. Log in once with `npx firebase-tools login`.

### Rule tests

`app/src/rules.emulator.test.ts` holds emulator tests, including cases for `fieldsUserKeys`, `fieldsFor` and the new label caps. They are skipped when Java is not installed, because the Firestore emulator needs it, so the new rules have not run against the emulator.

---

## 8. Image pipeline

This is the path from a photo to a Library card.

1. **Pick a file.** The + in the Library prompt bar, or Add page in a document's header (the phone bottom bar on phones), opens the camera (`capture="environment"`) or a file picker. `acceptsFile` only allows JPEG or PNG, up to 25 MB. A HEIC file gets a message such as "That file is a HEIC image. Choose a JPEG or PNG photo." The repo has five HEIC sample photos in its root, which are git-ignored.
2. **Shrink.** `downscaleToJpeg` fits the longest side to 1024 px and encodes JPEG at quality 0.85, as base64. If the result is 900000 characters or more, it tries quality 0.7. If it is still too big the user sees "The photo is too large to store. Try a smaller photo."
3. **Store.** The base64 JPEG goes to `users/{uid}/docs/{docId}/images/{pageId}.jpeg`. A page document is created with status `reading`.
4. **Cloud read.** `readPage` sends the base64 image and `read_prompt` to Gemini through AI Logic, `ONLY_IN_CLOUD`, with the JSON schema. Cloud timing is stored on the page as `readMs`.
5. **Repair.** `processPage` runs `renderCheck` (KaTeX) on every line. A failing line gets one `repairLatex` call (device, then cloud).
6. **Save.** The page is saved with status `done`, the lines, model, timing and the metadata, plus `fieldsFor` set to the type the read chose, so the typed field read never asks for that type again. If the page has more than 400 lines, it errors with a readable message.
7. **Outline to quad or box.** The read returns `quad` (four corners) and `box`. `parseQuad` accepts a quad only when it is plausible (side ratio between 0.2 and 5).
8. **Straighten.** `straightenToDataUrl` in `app/src/lib/quad.ts` insets the quad 3 percent toward its centroid (1.5 percent per side), computes a homography, warps the page onto a flat rectangle (inverse mapping with bilinear sampling, up to 1024 px), and fills everything outside the photo with white. `cleanEdges` in `app/src/lib/edgeClean.ts` then removes any table or background still showing along an edge with a straight-edge fit, one side at a time. On 64 scanlines across the middle 80 percent of the side, it finds where the paper ends within a band 10 percent of the shorter side deep. It fits one straight line through those points and whitens everything outside it, with a 1 px antialiased edge. A side is cleaned only when it has enough off-paper pixels, enough contrast with the paper, and at least 60 percent of the scanlines on the line. Other sides stay untouched, so ink and ruled lines are never changed.
9. **Thumbnail.** For page 1, `makeThumb` (in `app/src/lib/thumb.ts`) builds a small JPEG data URL: straightened when there is a usable quad, else cropped to the box, else the whole photo. It tries 320 px at quality 0.7, then 0.5, then 240 px at 0.5, and accepts the first one shorter than 38000 characters. It is saved on the document as `thumb` with `thumbV`. Gift cards never get a thumbnail.
10. **Display.** Library cards and rows use `doc.thumb`. The full photo appears only in the scan viewer (`app/src/components/ScanViewer.tsx`), opened from a card's scan icon or the document's Show scan. It loads the page list (`getPages`) and each photo only when it opens, keeps loaded photos for the dialog's lifetime, warps in memory (`useStraightened`, with a capped in-memory cache), and shows Straightened or Original.

### THUMB_V and the backfill for older documents

`THUMB_V` is 4 (the straight-edge white background; 3 was "only the paper, on white"). Bumping it remakes every stored thumbnail as the card scrolls into view. `useThumb` and `backfillThumb` (`app/src/data/thumb.ts`) handle this:

- Only cards in view are processed, at most 2 at once, memoised per user and document, failures cached.
- A document read before the outline existed has no `quad`. `backfillThumb` reads page 1 once more in the cloud for the outline, type, paper traits, and any missing labels and fields. The lines of that read are ignored. It writes the missing page fields, refreshes the document metadata, and writes `thumbV` only when the cloud read worked, so a failure retries next session.
- `backfillMeta` (document page, once per document per mount) re-reads page 1 once when `labels` is missing, records `fieldsFor`, then refreshes the derived metadata.

### Privacy for gift cards

- Card numbers keep only the last 4 digits and PINs are hidden, in text, labels, fields, titles, tags, search text and print (`maskDigits`). ISO dates such as 2026-11-29 are exempt.
- `cleanFields` drops any gift-card field that holds a long digit run or a PIN.
- Gift cards get no thumbnail and no scan icon. The Library shows a masked placeholder, never a photo, not even blurred.
- On the document page the scan viewer shows the gift-card photo blurred (CSS) and the title masked until you press Show. Print is always masked and blurred.
- The photo is unblurred for the few seconds of reading, and the original file keeps it.

---

## 9. Labels, fields and categorization

### Cloud labels

The page read returns 25 to 50 hidden labels (`cleanLabels` caps at 50 per page, lowercase, 40 characters max, digits masked, dropped if they hold a bullet from masking). A document keeps at most 150. They include synonyms, abbreviations (chem, calc), names, places, events, months and years in words. Nothing is backfilled: older documents keep their smaller sets until a page is read again or the document is filed again.

### Filing labels

During filing, Nano adds up to 15 more labels from the text (`fileLabels` on the document; the rules allow 20). They are stored on their own, so recomputing the metadata never drops them. They are invisible except under Details, where "Show all labels (N)" opens the tags and the hidden labels together as one muted, comma-separated line in a 1px bordered box. N counts both. There are no tag chips anywhere. Search uses all of them.

### `derivedMeta`: one place for metadata

`derivedMeta` in `app/src/data/process.ts` is the one function that computes a document's `docType`, `labels` and `fields`:

- Labels: the document's tags, Nano's filing labels, the labels of every page, and a fixed set of type words (for example, a ticket gets "ticket", "pass", "admission", "entry", "event"). Capped at 150.
- Fields: page 1's read wins whole when it has any fields. When page 1 has none (older documents, or an empty read), the document's stored fields fall back. The keys allowed come from the effective type. Fields the user typed or cleared are kept per key (`fieldsUserKeys`): those keys keep the user's value, and every other key still follows the read.
- Older documents that only have the all-or-nothing `fieldsUserSet` flag count every key of their type, plus every stored key, as the user's (`userFieldKeys`), so a field the user cleared stays cleared.
- It never touches the user's Show as choice.

`refreshDoc` in `app/src/data/docs.ts` applies it in a transaction after a read, after "Show as" changes and after a group accept. Its comparison is key-order stable, so it does not rewrite unchanged data.

### Type resolver

The type a document shows is, in order:

1. `docTypeUser`, the user's "Show as" choice.
2. Page 1's `docType` from the cloud read, once page 1 is done.
3. A keyword in the filing subject (whole words, in this order: receipt, worksheet or homework, sticky, gift card, ticket or pass).
4. A keyword in page 1's labels.
5. `other`.

These are `effectiveType` and `detectedType` in `app/src/lib/doctype.ts`. `cardShape` gives the Library card its shape from the same sources.

### Fields per type

| Type | Field keys |
|---|---|
| homework | Subject, Assignment |
| gift_card | Store, Balance, Expiry |
| ticket_or_pass | Event, Date, Time, Seat |
| receipt | Store, Date, Total |
| sticky_note | none |
| other | none |

Fields are editable in Details. Saving (`setFields`, in a transaction) changes only the keys you touched, adds them to `fieldsUserKeys`, and keeps the values of other types, so switching Show as away and back loses nothing. A document keeps at most 12 field values. Two values are computed in code, never read from the model: "N of M questions answered" for homework and the item count for a receipt.

### Show as

A control in Details beside the type. Choosing a type sets `docTypeUser`, which wins over everything. This is how a "Volunteer Ticket" that the model typed as homework can be shown as a ticket.

### The typed field read

When Show as picks a type whose fields are all empty, page 1 is read once more in the cloud for just that type's fields:

- `typedFieldsWanted` (`app/src/data/process.ts`) decides. It asks only when page 1 is done, its labels exist, the type has fields, page 1's `fieldsFor` does not list the type yet, none of the type's fields has a value, and not every key is the user's.
- `fillTypedFields` (`app/src/data/docs.ts`) calls `readFields` and writes in a transaction: only empty keys are filled, so typed values stay, and the type is added to `fieldsFor`. A failed read writes nothing.
- The Document page tries each document and type once per page load, so a failure retries on the next visit.
- Receipts, gift cards, tickets and homework have fields. Sticky notes and other have none, so they never trigger it.

### How labels feed search

`keywordScores` gives a document one point per query word that matches a word in its title, subject, tags, filing labels, labels, page text or the type words of its type. Type words come from the type itself, so "homework" always finds homework even when the label cap cut it. Query words need 3 letters, except two-letter abbreviations in `SYNONYMS`. A small stop-word list applies. Plural stemming drops a trailing "s" only from words over 3 letters that do not end in "ss", so "class" and "bus" stay whole.

An ordinary word matches by word start. An abbreviation in `SYNONYMS` matches only as the whole word or by the start of one of its expansions, so "calc" finds calculus but not calculator. `SYNONYMS` holds: hw (homework), chem (chemistry), bio (biology), calc (calculus), math and maths (math, calculus, algebra, geometry, statistics), lit (literature), sci (science), eng (english), phys (physics), hist (history), econ (economics), psych (psychology).

`findDocs` puts it together:

1. It scores every document once. The top 12 by score, ties broken by newest, go to Nano with a summary each (about 300 characters: title, type, tags and up to 20 labels, date, the first 120 characters of text).
2. `parseSearchReply` takes the in-range numbers from the first line that has any, without duplicates. A reply with no number (NONE, or prose) gives an empty list.
3. Nano's picks come first, then the strong matches: documents matching at least half the query words.
4. When Nano picks nothing, fails or runs out of time (4 s when there are strong matches, else 20 s), the strong matches show alone, labelled "Matched by keywords". With no strong match either, the answer is "Nothing matches that", or the error when Nano failed.

### Grouping only within a kind

`suggestGroup` (`app/src/data/process.ts`) asks Nano about a candidate document only when `plausibleGroup` in `app/src/lib/doctype.ts` passes. The new page and the candidate must be the same kind (`sameKind`): the same type, or homework and other, which the read often confuses. Homework and other also need at least 2 shared labels beyond type words. A suggestion stored before this rule, across types (a sticky note into a ticket), is hidden on the Library and Document pages.

### Dates and Add to calendar

`calendarEvent` in `app/src/lib/calendar.ts` finds a document's next date with regular expressions only, no AI and no `Date` string parsing (Safari rejects "Dec 6"):

- It looks in the Date field first, then in the page lines (the Library uses the stored search text instead, so cards read no pages).
- It reads ISO dates (2026-12-06), US dates (12/6/2026), month names ("Dec 6", "December 6th, 2026") and ranges ("Dec 3 - 7"). A date without a year takes the nearest year whose date is not yet past.
- It picks the earliest date or range that has not ended. A ticket or pass always gets an event; other documents only when that date is after today. Receipts and gift cards never do.
- A time needs a colon or am/pm, so "27 - 29" is never a time. The Time field wins, then the first time near the date. With no time the event is all day.
- The event title is the Event field, else the document title. The details hold the line with the date, the seat, and an "Open in kSnap" link to the document.

`googleCalendarUrl` builds a prefilled `calendar.google.com/calendar/render` link with local times. `icsFile` builds an RFC 5545 `.ics` file (escaping, lines folded at 75 bytes), downloaded as `<title>.ics`; on iOS Safari that download opens the add-to-calendar sheet (unverified). `app/src/components/CalendarButton.tsx` puts these in three places: the Add to calendar menu on the document, the icon on a ticket's stub (Google link only), and the More menu on cards and rows.

---

## 10. Design system

The single source is `DESIGN.md`. Every UI pass reads it. This section summarizes it. `DESIGN.md` (last changed in `8e52fa3`) now describes the square sticky-note card, the shared 44 px Show scan and More row, and Preview print and Export on the Document tools row. It still describes the Document page with Overview and Pages tabs and an inline scan. The code at HEAD has one scrolling page and the scan viewer dialog; this briefing follows the code.

### Direction

- Purpose: anyone with paper to turn into clean digital text. Calm, legible, fast to scan. No homework-specific wording on the first screen.
- Dials: `DESIGN_VARIANCE` 6, `MOTION_INTENSITY` 4, `VISUAL_DENSITY` 5.
- Light mode only, because the product imitates paper and prints to paper. Since `11d77e0` the page also declares `color-scheme: light`, so browsers (iOS Safari in particular) never draw dark chrome around it.

### Palette: nice-color-palettes #92

Original colors: `#fcfef5` `#e9ffe1` `#cdcfb7` `#d6e6c3` `#fafbe3`. The user picked this palette from a random draw on 2026-11-28, replacing an earlier #460. The palette has no dark color, so ink and the accent are added neutrals.

| Token | Value | Use |
|---|---|---|
| `--background` | `#fefffa` | page background (palette `#fcfef5` lightened) |
| `--foreground` | `#1b2117` | body text, handwritten answers (added ink) |
| `--card`, `--popover` | `#ffffff` | panels, menus |
| `--primary` | `#2f4a2e` | primary button, focus, "on device" label (added deep green) |
| `--secondary` | `#d6e6c3` | "in cloud" label fill |
| `--accent` | `#e9ffe1` | hover rows, sticky-note fill |
| `--muted` | `#e4e6cf` | skeletons, inactive fills |
| `--muted-foreground` | `#565d4b` | printed text, metadata |
| `--khaki` | `#5f6445` | printed-kind marker, secondary icons |
| `--border` | `#cdcfb7` | dividers |
| `--input` | `#8b9078` | input outlines |
| `--ring` | `#2f4a2e` | focus ring |
| `--destructive` | `#a3352b` | render errors, delete |

All pairs meet WCAG AA (for example, foreground on background is 16.37:1; primary-foreground on primary is 9.77:1). Deep green means "on device", pale sage means "in cloud", red means "won't render". No gradients, no decorative color.

Paper tints, used only on Library cards: cream `#f7f3e3`, yellow `#f6efc4`, pink `#f4e4e2`, blue `#e3eaee`, green `#e9ffe1`, orange `#f5e6d6`, grey `#ebebe6`, kraft `#e3d6bf`. Each holds ink at 4.5:1 or more. White and other use the token fill.

### Typography

| Role | Typeface | Notes |
|---|---|---|
| Page text | Optima ("kSnap Optima", self-hosted from the user's files; fallback Optima, Candara, Segoe UI) | Transcribed lines, document titles, home headline. Commercial files, the user accepted. Optima Regular has no superscript two glyph, so printed math falls back for those characters. |
| Interface | Satoshi (self-hosted, Fontshare, ITF Free Font License) | Buttons, labels, menus, search, toasts, sign-in. Chosen over Mona Sans on 2026-11-28. |
| Numbers and labels | Geist Mono (`@fontsource-variable/geist-mono`) | Line labels in the gutter, page numbers, timings, the line editor. |
| Math | KaTeX fonts | 1.05em of the surrounding text. |

Printed lines are Optima 400 in the muted ink. Handwritten lines are Optima 500 in full ink. That weight and ink difference is how the two kinds read apart, on screen and in print.

### Anti-slop rules

These come from `DESIGN.md` section 6:

- No hero sections or marketing blocks except the one Home page, which has exactly a headline, a sentence, Get started with "How it works", and three steps.
- No grid of identical cards. Library cards differ by type in size and face.
- No purple or blue gradients, glows or glassmorphism, except the two documented exceptions below.
- No spinners for page reading. Use a skeleton shaped like lines.
- No coloured status dots, except the one documented exception.
- No tag chips on Library rows or cards, and none on the Document page either: Details shows tags and labels as plain text. No example prompt chips under the bar.
- No back sheet, blur or cast shadow behind a card. Depth comes only from the lean and the cursor light.
- No eyebrow labels above headings.
- No em dashes in any UI string.
- No default shadcn look: radius, tokens and spacing are changed on every pulled component.
- Never change the student's words in any UI path.
- No colors outside `DESIGN.md`.
- Never two versions of the same photo on screen at once. Nothing around the paper in a card, scan frame or straightened view: everything outside the paper is white.

### Documented exceptions (say these before a judge asks)

| Exception | Where |
|---|---|
| Frosted glass panel (translucent near-white, background blur, 1px border, 6px radius) | The three-steps panel on Home only |
| Gift card photo blurred with CSS | Document page, for privacy |
| Pill buttons (fully rounded) | Home buttons and the sign-in card buttons; "How it works" is a specular edge-light pill |
| 16px radius | Library prompt bar and message bubbles |
| Circular avatar | Account menu |
| Small status dot | The prompt bar's connection line: deep green when on the device model, muted for cloud or offline |
| Plain text instead of where-it-ran labels | Document Details only: "Filed on device · Page 1 read in cloud · 2.1 s" as one muted line, timing in Geist Mono. Elsewhere the small labels stay. |
| Paper tints | Library cards only |
| Brand marks in color | Firebase in official colors and Gemini in foreground color, only inline in the walkthrough caption |
| Fonts | Optima files are commercial |
| Radius | Everything else is 6px |

### Layout and motion

- One 6px radius for everything else. Document: the header holds Add page and Delete. Under the title, one tools row above a hairline: Add to calendar (white, Google Calendar mark), Preview print (outline), Export (filled) and the gift-card Show or Hide left-aligned, Details on the right, all compact 36 px buttons with the 6px radius. The Library card calendar button is a white 44 px circle. While previewing, Close preview and Export sit right-aligned above the preview card, and focus follows the toggle. Then one column up to `max-w-4xl`, type layout first, Transcript below. The scan viewer is a dialog up to `max-w-3xl` wide with the photo at most 75 percent of the viewport height, flat `--card` with no shadow. Phone: the same column; the tools row keeps only Details and its left controls, and Add page, Preview print and Export sit in a fixed bottom bar.
- Library cards: white mat, 1px front edge in `--input` at 60 percent, picture inset 10 px in a `--border` hairline frame, the paper tint inside the frame only. All cards in a row share one height (four fifths of a column's width, set by a container query in `DocGrid`). Tickets and passes span two columns on tablets and desktop. The scan icon and the More menu sit side by side in one row of 44 px buttons with 20 px icons, centred on the title block (top right on tickets, left of the perforation). Each card is `isolate`, so its buttons stay under the docked prompt bar on phones.
- Sticky-note cards have no mat: the card is the note itself, a square with a 1px edge in `--foreground` at 10 percent and the 6px radius. The straightened photo fills the square (a sliver of the note's margin may crop); with no photo it shows the paper tint (mint `--accent` by default) with its ruling and text. The square's side is the row height less the title block, it sits at the cell's left with the buttons to its right, and it stays one column wide even with a group suggestion below it.
- Phones: below 768 px, `scroll-padding-bottom` keeps a focused field above the docked bars, and the body is padded by the left and right safe-area insets for a landscape notch.
- Tutorial: the sample note arrives as the untouched photo with its surroundings, the outline draws, the outside turns white and the flat note fades in over about 2.4 s. Reduced motion shows the end state.
- Motion uses the `motion` package (`motion/react`) only. New lines fade and rise 6 px with a 40 ms stagger. All motion collapses under `prefers-reduced-motion`.
- Home background: React Bits MicroSlats (`ogl`, WebGL2), sage `#d6e6c3` with glints toward mint `#e9ffe1`. Under a fine pointer it ripples. On phones it drifts slowly. It is static under reduced motion and draws nothing without WebGL2.
- Library background: React Bits FloatingLines in pure black at about 17 percent opacity (4 wider strands on phones), not interactive, static under reduced motion. Document pages and print have no background effect. Both backgrounds are fixed `-z-10` layers, so `body` paints no background of its own; `html` holds the paper colour (fixed in `59b3b1a`).
- Icons: Phosphor, stroke weight regular.

---

## 11. Tech stack and repo map

### Stack

React 19.3, TypeScript 7 (`~7.0.2`), Vite 8, Tailwind CSS 4.3 (`@tailwindcss/vite`), shadcn/ui on Base UI (`@base-ui/react`), Motion 14 (`motion`), React Router 7, Firebase JS SDK 13, KaTeX 0.19, `ogl` (WebGL for the backgrounds), Sonner (toasts), Phosphor icons, Vitest 5 with Testing Library and jsdom, oxlint. Versions are from `app/package.json`.

### Repo map

| Path | What it holds |
|---|---|
| `README.md` | Public README with screenshots, features, run and deploy steps |
| `DESIGN.md` | Design direction, palette, type, layout, anti-patterns |
| `firebase.json` | Hosting (public dir `app/dist`, security and cache headers, SPA rewrite) and Firestore config |
| `firestore.rules` | Owner-only access with size and type checks |
| `firestore.indexes.json` | Empty indexes file |
| `.firebaserc` | Default project `ksnap-29e78` |
| `LICENSE` | Apache-2.0 |
| `docs/demo-script.md` | The 3-minute video shot list |
| `docs/devpost-submission.md` | Devpost entry text |
| `docs/readme/` | README images: `banner.svg` (white background), `home.png`, `how-it-works.svg`, `library-lean.png`, `palette.svg`, `walkthrough.png` |
| `docs/wireframes/` | Nine early wireframe screenshots |
| `spike/` | Throwaway test page that produced the hybrid-split numbers. Not product code. |
| `app/` | The web app |
| `app/index.html`, `app/vite.config.ts` | Entry and build config. The build removes `dist/fixtures` so sample photos never ship. |
| `app/public/` | Favicons, icons and `manifest.webmanifest`. `public/fixtures/` holds git-ignored dev photos. |
| `app/.env.example` | The six `VITE_` variables |
| `app/src/main.tsx`, `app/src/App.tsx` | Entry and routes |
| `app/src/firebase.ts` | Guarded Firebase init, App Check, AI Logic, Remote Config |
| `app/src/auth.tsx` | Auth functions (Google, email and password, reset) and friendly error messages |
| `app/src/ai/` | `prompts.ts`, `read.ts` (cloud read), `run.ts` (one text call), `library.ts` (filing, grouping, search), `repair.ts`, `device.ts` (Nano status, download, warm-up), `status.ts` (status line), `mock.ts` |
| `app/src/data/` | `docs.ts` (Firestore reads, writes, listeners, delete), `process.ts` (page processing, derived metadata, grouping), `thumb.ts` (thumbnail backfill), `profile.ts` (tutorial flag) |
| `app/src/lib/` | Pure helpers: `quad.ts` (outline, warp), `edgeClean.ts` (straight-edge fit), `thumb.ts`, `crop.ts`, `doctype.ts` (types, fields, masking, `userFieldKeys`), `calendar.ts` (next date, Google link, `.ics`), `tutorialSample.ts`, `paper.ts`, `latex.ts`, `lines.ts`, `image.ts`, `appCheck.ts`, `date.ts`, `libraryView.ts`, `bgProfile.ts`, hooks such as `useStraightened`, `useThumb`, `useProximityTilt` |
| `app/src/screens/` | `HomeScreen`, `LibraryScreen`, `DocumentScreen` |
| `app/src/pages/` | `SignIn`, `Library`, `Document` (live data wiring) |
| `app/src/components/` | Cards (`DocCard` with `ScanButton`, `DocGrid`, `TicketCard`), rows, `ScanViewer`, `CalendarButton`, `DeleteDocumentAction` (More menu), `PromptBar`, `PageBlock`, `TypeView`, `LineView`, `Walkthrough`, `SignInDialog`, `AccountMenu`, `DebugStrip`, `PrintView`, backgrounds |
| `app/src/components/ui/` | shadcn components (including `dialog` for the scan viewer; `tabs` is no longer used) and React Bits pieces (`floating-lines`, `specular-button`, `tear-ticket`) |
| `app/src/wireframes/` | The same screens with sample data, served at `/wireframes` |
| `app/src/assets/` | Brand marks, fonts, the tutorial sticky-note photos (`tutorial/sticky-note.jpg` and the untouched `tutorial/sticky-note-original.jpg`) |
| `app/src/rules.emulator.test.ts` | Rules tests (skipped without Java) |

Since `a3a3319`, the AI workflow files (`AGENTS.md`, `CLAUDE.md`, `PROGRESS.md`, `.claude/` and the specs and plans under `docs/superpowers/`) are git-ignored and kept only on the author's machine. Their earlier versions are still in the git history.

Routes (`app/src/App.tsx`): `/`, `/docs`, `/docs/:id`, `/tutorial` (redirects to `/docs?tour=1`), `/wireframes`, `/wireframes/board`, `/wireframes/home`, `/wireframes/library`, `/wireframes/document`, `/wireframes/setup`. The wireframe routes ship in production and show fake sample text.

---

## 12. Run, test, deploy

### Prerequisites

Node.js 20 or newer, and a Firebase project with Authentication (Google and Email/Password), Firestore, AI Logic (Gemini Developer API), Remote Config and App Check enabled.

### Environment variables

From `app/.env.example`:

| Variable | Purpose |
|---|---|
| `VITE_FB_API_KEY` | Firebase web API key |
| `VITE_FB_AUTH_DOMAIN` | Auth domain |
| `VITE_FB_PROJECT_ID` | `ksnap-29e78` |
| `VITE_FB_APP_ID` | Web app ID |
| `VITE_FB_MESSAGING_SENDER_ID` | Sender ID |
| `VITE_RECAPTCHA_V3_SITE_KEY` | The Fraud Defense (reCAPTCHA Enterprise) site key, in `app/.env.local`. The name keeps "V3" for history. Empty means debug-token mode. |
| `VITE_APPCHECK_DEBUG_TOKEN` | Dev only, in `app/.env.development.local`. Never in `.env.local` or `.env.example`. |

Without the first five, the app renders a setup message instead of starting. `.env*` files are git-ignored except `.env.example`.

### Commands

From `app/`:

```sh
npm install
cp .env.example .env.local   # fill in the values
npm run dev                  # Vite dev server
npm test                     # Vitest, single run
npm run lint                 # oxlint
npm run build                # tsc -b, then vite build into app/dist
```

Deploy from the repo root (the Firebase CLI is not on `PATH` in the author's setup, so use `npx`):

```sh
cd app && npm test && npm run build && npm run lint && cd ..
npx --yes firebase-tools deploy --only hosting,firestore:rules --project ksnap-29e78 --non-interactive
```

Log in once with `npx firebase-tools login`. A first deploy stalled on an install prompt, which `--yes --non-interactive` avoids. Push before you deploy, so GitHub and the live site match: `git push origin ksnap-v1`. After a deploy, one normal reload picks up the new release, because `index.html` is served `no-cache`; a hard refresh (Ctrl+Shift+R) is the safe habit before a demo.

### App Check debug tokens, step by step

Debug tokens are for development only. A normal browser on the live site passes App Check through Fraud Defense with no token.

- **Localhost:** run the app once, copy the debug token printed in the browser console, add it under App Check > Apps > Manage debug tokens, then put it in `VITE_APPCHECK_DEBUG_TOKEN` inside `app/.env.development.local`. The debug provider activates only on `localhost`.
- **Hosted site, automated or headless browser only:** open `/?debug=1` in that browser, copy the token from the top strip, register it, and reload. `/?debug=0` turns it off and removes the strip.

### On-device AI setup

In desktop Chrome, set `chrome://flags/#prompt-api-for-gemini-nano` and `chrome://flags/#optimization-guide-on-device-model` to Enabled and relaunch. The model downloads on first use: open a document and press "Turn on on-device AI". Without it, everything still works through the cloud. Chrome 158 on a Razer Blade (i7-9750H, 16 GB, RTX 2080 Max-Q) is what the author tested on.

### Tests

The suite runs with `npm test` (Vitest with Testing Library). At `11d77e0`, run on 2026-11-30: 68 test files (67 passed, 1 skipped), 949 tests passed and 22 skipped (the rules emulator tests, skipped without Java), 971 in all. `tsc` and the build were not run for this update.

---

## 13. Privacy and security

### What leaves the device

| Data | Goes to | Why |
|---|---|---|
| Page photo (1024 px JPEG, base64) | Gemini in the cloud through Firebase AI Logic | The page read, and once per chosen type the typed field read of page 1 |
| Page photo and all document data | Firestore, under the signed-in owner | Storage and live sync between devices |
| Text of pages, titles, queries | Gemini Nano on the device when present (never leaves the machine). Otherwise the cloud model through AI Logic. | Filing, grouping, search, repair |
| Prompts and model name | Fetched from Remote Config | Config |
| Event title, date, time, seat, the line with the date, and a link to the document | Google Calendar, only when the user clicks Google Calendar (the values travel in the link) | Add to calendar. The `.ics` file is built in the browser and goes nowhere. |

Gemini Nano gets text only and runs on the user's machine. The cloud fallback means text also goes to the cloud on a phone or an unsupported laptop. Say that if asked.

### Controls

- **Rules:** only the owner reads, writes or deletes their own documents, pages and photos. Writes are size- and type-checked.
- **App Check:** protects the AI calls. Enforcement is on for the Gemini Developer API. The provider is Fraud Defense (formerly reCAPTCHA Enterprise), so any normal browser passes and automated clients are turned away. Debug tokens remain for `localhost` and automated testing.
- **Auth:** a sign-up error for an existing email does not confirm the account exists (`app/src/auth.tsx`).
- **Headers:** the five security headers and the cache headers in section 6. No CSP.
- **Gift cards:** masking in text, labels, fields, print and Library (section 8). No scan icon on gift cards and no calendar offer.
- **Delete:** removes the document, its pages and its photos, in batches, then the document. A failure leaves the document in place.
- **Build hygiene:** sample photos in `app/public/fixtures/` are removed from the build. The debug token lives only in `app/.env.development.local`, which Vite does not load for `npm run build`. The Fraud Defense site key is public by design and sits in the gitignored `app/.env.local`. A dist scan found no token values, and a git history scan found no secrets and no AI attribution before the push.
- **Security audit:** an agent audit on 2026-11-29 found no critical findings.

### Console items for the owner

- Authentication > Settings: email enumeration protection, a password policy (8 or more), one account per email.
- Google Cloud: restrict the browser API key by referrer (`ksnap-29e78.web.app`, `firebaseapp.com`, `localhost`).
- Budget alerts on Gemini.
- Delete App Check debug tokens after judging. Each is a long-lived credential.
- Clear `title_prompt` and `read_prompt` in Remote Config, or confirm they are empty. A stored value overrides the prompts in code.

---

## 14. Known limits and demo risks

| Risk or limit | What happens | Mitigation |
|---|---|---|
| A judge uses an automated or headless browser | Fraud Defense scores it low and every AI call fails with "App attestation failed". A normal browser, incognito included, passes with no setup. | Ask judges to use a normal browser. For automated testing, register a debug token (section 12). |
| Cloud latency | A page read takes 3.5 to 8.1 s in the live tests. | Talk through the wait. Pre-load documents so the demo does not depend on one live read. |
| Nano availability | Nano needs desktop Chrome, two flags, a model download and capable hardware. Phones and unsupported laptops have none. | Fallback is automatic and the label says "in cloud". Prepare the demo laptop, download the model and make one warm-up call. |
| Nano hangs or fails mid-demo | A device call stops after 20 s (10 s in search), even when the hang is in session creation, gets one retry on a transient error, then runs in the cloud. Later calls skip the device until Retry. Search shows keyword matches within about 4 s when there are any, else can take up to about 20 s. The status line says "Using the cloud model" with the reason and Retry. | Read the status line aloud, since the fallback is by design, and press Retry afterwards. Tested live on 2026-11-30 with a forced hang: keyword results within 5 s, "On-device model timed out" and Retry. |
| Nano cold start | The first Nano call is slower than later ones. | Warm up before the demo. |
| Nano output format drifts | Filing replies change shape. | `parseFiling` ignores fences, bullets and markup, accepts alias labels and values on the next line, and falls back by line position. An empty title is asked once more. |
| Old prompts in Remote Config | A stored `title_prompt` or `read_prompt` overrides the code: fewer labels, and no Labels line in filing. | Clear both in the console, or confirm they are empty (section 13). |
| Older documents have fewer labels | There is no backfill. Documents filed before `23d04e2` keep up to 60 labels until a page is read again or the document is filed again. | Upload the demo documents fresh, or rely on the keyword matches and type words, which work on any document. |
| Nano typed a worksheet as "Lecture notes" in early tests | The type word can be wrong. | The filing prompt now says worksheets with numbered questions are worksheets. Show as lets the user correct it. |
| Leftover App Check strip | A browser that once opened `?debug=1` keeps showing "This device needs App Check registration". | Open `/?debug=0` in that browser before the demo. |
| Typed field read edge cases | A failed typed read retries only on the next page load. Two devices opening the same document at once can each make the cloud call; the transaction keeps the second write from changing anything. | Accepted in review. Open each demo document once before the demo so its fields are filled. |
| Calendar date finding | It takes the first time it finds, so weekday-specific hours ("Fri and Sat 7 pm") are not understood. A document with no recognisable date gets no calendar offer. The Google Calendar page itself was not checked in a browser. | Demo with a ticket whose date and time are clearly printed. Try the Google link once before the demo. |
| Scan viewer needs the network | Pages and photos load only when the dialog opens; a failure shows "The scan could not be opened. Try again." or "This scan could not be loaded." | Open each demo scan once beforehand. |
| Rules emulator tests skipped | No Java on the dev machine, so the emulator tests (including the `fieldsUserKeys`, `fieldsFor` and label-cap cases) do not run. | Install a JDK and run `app/src/rules.emulator.test.ts`. |
| `DESIGN.md` lags the Document page | It describes the new tools row but still mentions Overview and Pages tabs and an inline scan. | Trust this briefing and the code for the Document page. |
| Phone layout checked in emulation | The mobile audit and the card checks used browser emulation at 360, 375 and 390 px. The iOS Safari fixes in `11d77e0` (light color scheme, safe-area padding, scroll padding) have not been tested by an agent on a real iPhone in Safari. | Test on a real phone, in Safari on an iPhone, before the demo. |
| Sample card is device-only | Stored in `localStorage` (`ksnap.sample.<uid>`), shown only while there are no real documents. | None needed. |
| White-background edge quality | The edge cleanup fits one straight line per side, so a curved or folded page edge is not followed. A side whose leftover background reaches deeper than 10 percent of the shorter side, or has no confident line, is left uncleaned. | Choose documents with flat, clean edges for the demo. |
| Wireframe routes ship to production | They show fake sample text. | Do not link them. They are harmless to leave. |
| Double-click opens the line editor before word selection | Minor. | Single-click to edit in the demo. |
| Filing runs once per document | Pages 2 and later do not refresh title and tags. | None needed. |
| Gift card photo exposure | Unblurred during reading and in the original file. | Do not demo a real gift card. |

---

## 15. Likely judge questions

**Why not just do everything in the cloud?**
Reading is the one job that needs the cloud, and filing, grouping, search and repair work on text, so Nano handles them on the device. That keeps those text jobs local when the device supports it. The split is also the point of hybrid AI: each model gets the job it does well.

**Why not do everything on device?**
We tried. In the author's tests Nano rewrote handwritten answers toward the textbook answer, misread math, invented lines and took 15 to 27 s per page. Transcription is the one place where changing the text is a failure.

**How does Firebase AI Logic decide where a call runs?**
Through `InferenceMode`. Page reads use `ONLY_IN_CLOUD`. Text jobs ask for `PREFER_ON_DEVICE`. kSnap's `run()` checks Nano's availability with the same options the calls use, then calls `ONLY_ON_DEVICE` with a timeout and falls back to `ONLY_IN_CLOUD`. The response carries `inferenceSource`, and the app turns that into the label the user sees.

**What if Nano fails?**
The cloud takes over within seconds. Each on-device call has a timeout (20 s, 10 s in search) that covers the whole call, session creation included, and one retry for a transient error. Then the same job runs in the cloud and the label says "in cloud". The status line says "Using the cloud model" with the reason, such as "On-device model timed out", and offers Retry; until then, later calls go straight to the cloud instead of waiting on the device again. In search, documents that match the words always show, labelled "Matched by keywords", within 4 s, so "chem homework" never comes back empty when such a document exists. We forced a Nano hang on the live site and the keyword results showed within 5 s.

**Why did kSnap not group my sticky note with a ticket?**
Grouping only asks Nano about documents of the same kind. Homework and other count as one kind, because the read mixes them up, and those also need two shared labels. Anything else stays separate.

**What happens on a phone or a laptop without Nano?**
Everything still works. The text jobs run in the cloud and the label says "in cloud". On a phone, filing waits 30 seconds so a Nano laptop can file it first. After that, the phone files it in the cloud.

**Does the model correct the student's mistakes?**
No. The prompt says to copy every word verbatim, even if wrong, and never correct. The editor never rewrites a line on its own. On the chemistry test, the student's wrong answer stayed wrong.

**How do you know the numbers are right?**
They come from the author's tests on their own pages: 5 math pages, 1 chemistry worksheet, a few live tests on the hosted site, and the live checks on 2026-11-30 in Chrome with Gemini Nano (section 5).

**What can judges try?**
The Home page and walkthrough work for everyone, with no sign-in. After signing in, the whole flow works in any normal browser with no setup, AI calls included. The video shows the full flow.

**How does App Check work without registering devices?**
The live site uses Google Cloud Fraud Defense (formerly reCAPTCHA Enterprise). Firebase no longer accepts new reCAPTCHA Classic (v3) registrations, so Enterprise was the way to a production provider. Normal browsers pass; automated ones fail. Debug tokens are kept for `localhost` and automated testing.

**Is the data private?**
Firestore rules limit every document to its signed-in owner. Photos go to Gemini in the cloud for reading. Nano gets text only. Gift-card numbers and PINs are masked before they become labels or fields. Add to calendar sends nothing until you click the Google Calendar link; the `.ics` file is made in the browser.

**What if the model picks the wrong document type?**
Show as in Details corrects it. When the new type's fields are all empty, kSnap reads page 1 once more in the cloud for just those fields and fills only the empty ones. Anything you typed is kept per field, and switching types back and forth keeps each type's values.

**What does the calendar button do?**
It finds the next date on the page with plain pattern matching, no AI, and offers a prefilled Google Calendar event or an `.ics` file for Apple Calendar and Outlook. Tickets and passes always get it, other documents only when the date is still ahead, receipts and gift cards never.

**How do I see the original photo?**
The scan icon on any card, or Show scan on the document, opens a viewer with Straightened and Original for every page. The Library never shows a gift-card photo.

**Where are the photos stored?**
In Firestore, as base64 JPEG in a per-page document under 900 KB. The app does not use Cloud Storage.

**Why Firestore for images?**
It keeps the project to services that sync live between phone and laptop, with offline persistence, and removes a Storage setup. The cost is a 900 KB cap per photo, so photos are shrunk to 1024 px first.

**Can prompts change without a deploy?**
Yes. `read_prompt`, `repair_prompt`, `title_prompt` and `cloud_model` come from Remote Config, with built-in defaults. A stored value wins over the code, so `read_prompt` and `title_prompt` should stay empty in the console unless someone is testing a prompt.

**How is it tested?**
Vitest with Testing Library. The AI pieces were checked against real pages by hand.

**What about Cloud Functions or a backend?**
There is none. Everything runs in the browser against Firebase. App Check and the rules are the guard.

**What would you build next?**
More testing on pages beyond homework.

**What was the hardest part?**
Working out that Nano could not read handwriting, and splitting the work around that. Also the white-background pipeline for straightened pictures, which took several passes: first a colour flood from the border, now a straight-edge fit per side.

**Is the UI AI-generated looking?**
The repo has a design file with explicit anti-slop rules, a chosen palette and documented exceptions (section 10).

---

## 16. Deployment and next steps

### Where things stand

| Place | Commit | Since |
|---|---|---|
| Live site, hosting | `49cb439` | Deployed 2026-11-30 after 11:42 |
| Live Firestore rules | Unchanged since `11d77e0`, including the label caps from `23d04e2` | Deployed 2026-11-30 about 08:27 |
| GitHub, `origin/ksnap-v1` | `49cb439` | Pushed 2026-11-30 |
| Local `ksnap-v1` | `49cb439` | Matches GitHub and the live site |

The GitHub About fields are filled in (description, website, 10 topics).

### Changelog

Newest first. Times are Pacific (UTC-8).

| Date | Change | One line |
|---|---|---|
| 2026-11-30 after 11:42 | Deploy and push | Hosting deployed at `49cb439`; the four commits below are on GitHub. |
| 2026-11-30 11:42 | `49cb439` App Check on Fraud Defense | `ReCaptchaEnterpriseProvider` replaces debug-token-only mode on the live site; normal browsers pass with no setup. |
| 2026-11-30 11:42 | `59b3b1a` Backgrounds back | The Home slats and Library strands were hidden since `11d77e0`, because `body` painted over the fixed `-z-10` layers. `body` no longer paints a background; `html` keeps the colour. |
| 2026-11-30 09:18 | `68b632d` Compact tools row | Document tools are 36 px buttons with the 6px radius. |
| 2026-11-30 08:55 | `414911f` Tools row under the title | Add to calendar (white, Google Calendar mark), Preview print (outline) and Export (filled) sit left-aligned under the title, Details at the right. The Library card calendar is a white 44 px circle. |
| 2026-11-30 about 08:27 | Deploy and push | Hosting and Firestore rules deployed at `11d77e0`; GitHub has every commit below. |
| 2026-11-30 08:24 | `11d77e0` iOS Safari fixes | A light color scheme so Safari stops tinting its bars dark grey, the paper colour on `html`, safe-area padding and scroll padding above the docked bars. |
| 2026-11-30 08:18 | `8e52fa3` Design notes and this briefing | `DESIGN.md` describes the sticky-note square, the shared button row and the Document tools row; this briefing is added. |
| 2026-11-30 08:16 | `4f2dc4e` Cards under the docked bar | Each card is its own stacking layer, so its buttons stay under the phone's docked prompt bar. |
| 2026-11-30 08:15 | `164cc1e` One button row | Show scan and More share one row of 44 px buttons, centred on the title block. |
| 2026-11-30 08:14 | `7af0d0b` Print tools on the Details row | Preview print and Export move from the header to the tools row; the header keeps Add page and Delete. |
| 2026-11-30 08:10 | `384ee6e` Square sticky notes | Sticky-note cards are borderless squares, one column wide. |
| 2026-11-30 08:08 | `696b175` Grouping by kind, type-named subjects | No group suggestions across types; sticky notes, receipts, gift cards and tickets show their type name as the subject; square sticky-note thumbnails in List. |
| 2026-11-30 08:05 | `8f56ac9` Home step 2 caption | The Read step says any page is read in the cloud and names homework, receipts, tickets and sticky notes. |
| 2026-11-30 07:53 | `56e5716` Review fixes | A hung session creation now times out to the cloud, the device is skipped while in trouble, search stops at 4 s when keyword matches exist, and stemming and abbreviations match more tightly. |
| 2026-11-30 07:44 | `9466424` Add a document button | A primary "Add a document" button in the "Your documents" header on laptop and tablet; on phones the docked + reads "+ Add". |
| 2026-11-30 07:39 | `1ddc26e` Keyword matches in search | Word-start matching, abbreviations (hw, chem, calc) and type words; strong keyword matches always show, labelled "Matched by keywords" when Nano finds nothing, fails or hangs. |
| 2026-11-29 23:27 | `7800d78` New filing prompt | Instruction first, four lines with Labels and an example, a hint from the cloud read, a tolerant parser and one retry on an empty title. |
| 2026-11-29 23:27 | `5bd09c1` Device trouble in the status line | "Using the cloud model" with the reason and a Retry button when an on-device call fails. |
| 2026-11-29 23:21 | `23d04e2` More labels | 25 to 50 labels per page, 150 per document, plus Nano's filing labels; the rules match. |
| 2026-11-29 23:21 | `4750e34` Nano timeouts and fallback | Device calls time out, retry once on a transient error, then run in the cloud; status and calls check availability the same way. |
| 2026-11-29 23:07 | Deploy | Hosting at `62ee0c9`, going by the local Hosting cache. |
| 2026-11-29 23:06 | `62ee0c9` Landscape tickets | Every ticket is a two-column landscape card, with Show scan and More left of the perforation. Pushed. |
| 2026-11-29 22:52 | Push | The 11 commits from `dc752ae` to `551dfa4` pushed to GitHub. |
| 2026-11-29 20:59 | `551dfa4` Calendar on cards | The ticket stub has a Google Calendar icon; the More menu lists Google Calendar and Apple / Outlook (.ics) before Delete. |
| 2026-11-29 20:52 | `da85d72` Card scan button fix | More room for the scan and More buttons on touch screens. |
| 2026-11-29 20:51 | `d1146a4` Show scan on every card | A scan icon on each real card except gift cards and the Sample opens the scan viewer in the Library. |
| 2026-11-29 20:46 | `d66b27a` Equal-height cards | Every card in a row has one height; tickets are a two-column landscape 3D ticket with the stub on the right. |
| 2026-11-29 20:46 | `69ca2ee` Tutorial correction | The tour shows the untouched sticky-note photo, outlines it, whitens the rest and straightens it into the Sample. |
| 2026-11-29 20:41 | `6663fb7` One Document page | The Pages tab is gone: the type layout, then Transcript with editable lines and Show scan; Add page moves to the header. |
| 2026-11-29 20:35 | `12ccc81` Scan in a viewer | Show scan opens the scan viewer instead of a photo inline. |
| 2026-11-29 20:29 | `4b1a5b7` Add to calendar on documents | An Add to calendar menu on documents with a date: Google Calendar or a `.ics` file. |
| 2026-11-29 20:25 | `87be767` Prompt bar fixes | No empty quotes in the typing hint; the tutorial's status step keeps the whole bar in view. |
| 2026-11-29 20:25 | `066b55c` Calendar logic | Finds a document's next date and builds the Google Calendar link and the `.ics` file. |
| 2026-11-29 20:23 | `dc752ae` Scan viewer | A dialog with a page switcher, Straightened and Original, and arrow keys. |
| 2026-11-29 19:44 | Deploy | Hosting and Firestore rules deployed at `85eb2de`; live cache headers checked. |
| 2026-11-29 19:42 | `85eb2de` Design notes | `DESIGN.md` describes the square cards with no back sheet and the plain-text Details; the README banner is white. |
| 2026-11-29 19:42 | `4f025ae` Cleared fields stay cleared | Older documents keep a field the user cleared; the labels region is named for screen readers. |
| 2026-11-29 19:37 | `dcd5d0d` Plain-text Details | Labels and the where-it-ran status are plain muted text, no chips. |
| 2026-11-29 19:35 | `8e88fe2` Fields per type | Saving fields changes only the touched keys and keeps other types' values. |
| 2026-11-29 19:33 | `b5f5feb` Fields per key | User-typed fields are kept per key; empty page fields fall back to the stored ones; field cap 12. |
| 2026-11-29 19:29 | `a5ac774` Typed read trigger | Empty fields of the chosen type are read once in the cloud. |
| 2026-11-29 19:25 | `b713cff` Typed field read | `readFields` and `FIELDS_PROMPT` read one type's fields from page 1. |
| 2026-11-29 19:24 | `a3a3319` Workflow files untracked | `AGENTS.md`, `CLAUDE.md`, `PROGRESS.md`, `.claude/` and `docs/superpowers/` leave the repository. |
| 2026-11-29 19:21 | `3169f14` Cache headers | `no-cache` on pages and a one-year immutable cache on `/assets/**`. |
| 2026-11-29 19:15 | `1e7be9e` Straight-edge white background | Edge cleanup fits a straight line per side; `THUMB_V` 4 remakes every card picture. |

### Open items

- [x] Push every commit and deploy hosting and rules at `11d77e0` (done 2026-11-30).
- [x] Push and deploy hosting at `49cb439` (done 2026-11-30).
- [x] Live test in the author's Chrome with Nano on 2026-11-30: "chem homework" and "chemistry" returned the chemistry worksheet, "Searched on device"; a forced Nano hang still showed keyword results within 5 s, with "On-device model timed out" and Retry; an uploaded sticky-note photo was read in the cloud in 3.7 s, filed on device as "Integral equation solution" with 26 labels, and found by searching "differential equations".
- [ ] Test on a real iPhone in Safari: the light browser bars, the landscape notch padding, and a focused field above the docked bar. No agent has done this yet.
- [x] A production App Check provider: Fraud Defense, live since `49cb439`. Phones need no debug token (done 2026-11-30).
- [ ] In the Firebase console, clear `title_prompt` and `read_prompt` in Remote Config, or confirm they are empty.

### Submission items

- Paste the demo video link into the Devpost text, in the Demo video section.
- The Devpost entry itself is the author's to submit.

### Before the deadline (suggested order)

1. Finish the open items above.
2. Open `/?debug=0` on any demo browser that still shows the App Check strip.
3. Run the demo from section 2 once end to end, including Export.
4. Record the video and paste its link in the Devpost text.
5. Submit before Nov 30 2026, 2:00 PM PT.
6. After judging, delete the App Check debug tokens and finish the console items in section 13.

---

## 17. Glossary

| Term | Meaning |
|---|---|
| AI Logic | Firebase AI Logic, the Firebase SDK (`firebase/ai`) that calls Gemini in the cloud and Gemini Nano on device through one API |
| App Check | Firebase service that proves a request comes from your app. Here it uses the Fraud Defense (reCAPTCHA Enterprise) provider, with debug tokens for `localhost` and automated browsers. |
| Backfill | Filling in a missing field on older documents, such as the thumbnail or labels, once when they appear on screen |
| `box` | The paper's rectangle, `[ymin, xmin, ymax, xmax]` on a 0 to 1000 scale |
| Cold start | The first Nano call after the browser starts, slower than later calls |
| Device trouble | Why the last on-device call fell back to the cloud ("On-device model timed out", "Text too long for the on-device model" or "On-device model failed"). The status line shows it with Retry. While it is set, `run()` skips the device (a circuit breaker) until Retry or a re-check that finds the model available clears it. |
| `docType` | One of `sticky_note`, `receipt`, `homework`, `gift_card`, `ticket_or_pass`, `other` |
| `docTypeUser` | The type the user chose in Show as |
| `.ics` | The iCalendar file format Apple Calendar and Outlook import; Add to calendar builds one in the browser |
| Fields | Labelled values a page shows, such as Store, Total, Event or Date, capped at 12 per document |
| `fieldsFor` | On a page: the types whose fields were already asked for, so the typed field read runs once per type |
| `fieldsUserKeys` | On a document: the field keys the user typed or cleared, which no read overwrites |
| `fileLabels` | On a document: up to 15 search labels Nano adds during filing (the rules allow 20) |
| Gemini Nano | Google's on-device model in Chrome, reached through the Prompt API. The status line displays it as "Gemini Nano 4". |
| Hybrid inference | AI Logic's feature that runs a call on device or in the cloud, per `InferenceMode` |
| `inferenceSource` | Response property that says whether the answer came from the device or the cloud |
| `InferenceMode` | `ONLY_IN_CLOUD`, `PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, and others. Page reads use `ONLY_IN_CLOUD`; text jobs ask for `PREFER_ON_DEVICE`, which `run()` carries out as `ONLY_ON_DEVICE`, then `ONLY_IN_CLOUD`. |
| KaTeX | The library that renders LaTeX math in the browser |
| Keyword matches | Documents matching at least half the search words, by word start, abbreviation or type word. They always show; alone they are labelled "Matched by keywords". |
| Labels (hidden) | 25 to 50 lowercase search words per page from the cloud read (cap 50), plus Nano's filing labels, capped at 150 per document |
| Library | The `/docs` page with the prompt bar and the document cards |
| MicroSlats, FloatingLines | The WebGL Home and Library backgrounds (React Bits components) |
| Overview, Transcript, Details | The parts of the document page: the type layout, the editable lines of one page, and the filing panel |
| `plausibleGroup`, `sameKind` | The checks before grouping asks Nano: the same type, or homework and other (which also need 2 shared labels) |
| `PREFER_ON_DEVICE` | Use Nano when available, else the cloud model |
| Prompt API | Chrome's `LanguageModel` API for built-in Gemini Nano |
| `parseFiling` | The tolerant parser for Nano's four-line filing reply |
| `quad` | The paper's four corners, 8 integers on a 0 to 1000 scale |
| Remote Config | Firebase service holding the prompts and the cloud model name. A stored prompt overrides the one in code. |
| `run()` | The one function every text job goes through: timed device attempts, one retry, then a timed cloud call |
| Safe-area insets | The edges of an iPhone screen taken by the notch or home indicator; kSnap pads the page by them (`env(safe-area-inset-*)`) |
| Sample | The sticky-note card the Library tour adds, local to the device |
| Scan viewer | The dialog that shows a document's page photos, Straightened or Original, one page at a time |
| Show as | The control that sets a document's type by hand |
| `subjectFor`, `shownSubject` | The type name as the subject for sticky notes, receipts, gift cards and tickets; a subject the user typed always wins |
| `SYNONYMS` | The search abbreviations: hw, chem, bio, calc, math, maths, lit, sci, eng, phys, hist, econ, psych. Each matches only whole or by its expansions. |
| Straight-edge fit | The edge cleanup: one straight line per side marks where the paper ends, and everything outside it turns white |
| Straightened and Original | The two views of a page photo: warped flat, or untouched |
| `thumb`, `thumbV` | The small stored card picture and its version number (4 now) |
| Typed field read | A second cloud read of page 1 for just the fields of the type the user chose in Show as |
| Where-it-ran label | Text label such as "Read in cloud" or "Filed on device"; plain muted text in Document Details |

---

## 18. Sources

Links: [Live website](https://ksnap-29e78.web.app) | [GitHub](https://github.com/heliaval/ksnap) | [Hackathon page](https://firebasehybridaihackathon.devpost.com/)

Read these next, in this order.

| File | Why |
|---|---|
| `README.md` | Public summary, screenshots, run and deploy steps |
| `DESIGN.md` | Design direction, tokens, sitemap and flows |
| `docs/devpost-submission.md` | Devpost entry text |
| `docs/demo-script.md` | Video shot list |
| `firestore.rules` | The security rules |
| `firebase.json` | Hosting config, security and cache headers |
| `app/package.json` | Dependencies and scripts |
| `app/.env.example` | Environment variables |
| `app/src/firebase.ts` | Firebase initialization, App Check, Remote Config |
| `app/src/ai/prompts.ts` | Every prompt, the read schema and the typed field schema |
| `app/src/ai/read.ts`, `app/src/ai/library.ts`, `app/src/ai/repair.ts`, `app/src/ai/device.ts` | The AI calls |
| `app/src/data/process.ts`, `app/src/data/docs.ts`, `app/src/data/thumb.ts` | Page processing, derived fields, the typed field read, Firestore access, thumbnails |
| `app/src/lib/quad.ts`, `app/src/lib/edgeClean.ts`, `app/src/lib/thumb.ts`, `app/src/lib/doctype.ts` | Straightening, edge cleanup, thumbnails, types, fields and masking |
| `app/src/lib/calendar.ts`, `app/src/components/CalendarButton.tsx` | Finding a document's next date, the Google Calendar link and the `.ics` file |
| `app/src/components/ScanViewer.tsx` | The scan viewer dialog |
| `app/src/lib/appCheck.ts` | Per-device debug tokens |
| `spike/` | The throwaway tests behind the hybrid split (not product code) |

On the author's machine only (git-ignored since `a3a3319`, so not on GitHub): `PROGRESS.md` (the full change log), `AGENTS.md` (how the repo was built), and the specs and plans under `docs/superpowers/`, including `specs/2026-11-26-ksnap-design.md` (the original design), `specs/2026-11-29-document-status-and-fields-guarantee.md` (the typed field read and plain-text Details) and `specs/2026-11-30-scan-viewer-calendar-and-card-balance.md` (the scan viewer, calendar and equal-height cards).
