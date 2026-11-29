# kSnap: Devpost submission text

## Tagline

Snap cursive homework on your phone, get an editable copy on your laptop

## Inspiration

I am a student and I write in cursive. My discrete math, calculus and chemistry pages were stuck on paper, and typing them up by hand took longer than doing the homework. I wrote kSnap for my own pages first. It also works for worksheets, notes, receipts and forms.

## What it does

I snap a page with my phone. By the time I sit down at my laptop, a clean, editable copy is already there.

- The cloud model reads the page and copies what I wrote exactly as I wrote it, wrong answers included. Math renders as math.
- The cloud model also finds the page outline, and the browser straightens the photo from it. A Straightened | Original switch under each photo shows both.
- Gemini Nano on the laptop files each document with a title, a type and up to 5 tags.
- Nano suggests when a new page belongs to an existing document ("Looks like page 3 of ...") and asks. Nothing moves without my tap.
- I can search in plain language, for example "receipts from last week over $30".
- If a line fails to render, one tap has Nano repair the LaTeX syntax without changing the content.
- Every line is editable, and export gives a clean PDF with text only.
- Every result carries a label that says where it ran: "Read in cloud", "Filed on device", "Searched on device" or "Fixed on device". A walkthrough on the home page explains the flow.

## How we built it

I built kSnap on Firebase and used these services:

- **AI Logic with hybrid inference:** all model access, cloud and on-device, goes through `firebase/ai`.
- **App Check:** per-device debug tokens, with no reCAPTCHA.
- **Authentication:** Google sign-in.
- **Firestore:** documents, lines and page photos, with live sync from phone to laptop.
- **Remote Config:** the cloud model name and the prompts, so a prompt change needs no redeploy.
- **Hosting:** the built app.

The reading prompt tells the model to copy exactly what is written and never correct it.

## Hybrid AI split

I gave each model the job it did well in my testing.

**Cloud Gemini reads every page.** It makes one call per page, 5.7 to 7.5 s. On my 5 math test pages, all 5 parsed and 145 of 147 blocks rendered. Every cursive answer I checked on the chemistry page was correct.

**Gemini Nano does text only.** It handles filing, grouping, search and LaTeX repair. Filing takes about 1.2 s warm. The grouping suggestion was right 5 of 5 times in testing. Repair takes about 1.5 s. For search, keywords narrow the list to 12 candidates and Nano picks and orders them.

**Nano never reads pages.** In testing it rewrote handwritten answers toward the textbook answer, misread math, invented lines and took 15 to 27 s per page. Reading is the one job where changing the text is a failure, so the cloud does it.

Phones and unsupported laptops have no Nano. Every on-device call uses `PREFER_ON_DEVICE`, so it falls back to the cloud on its own, and the label then says "in cloud".

## Challenges

- Nano could not read pages. It corrected my wrong answers, which ruins a faithful copy, and it was too slow. I moved reading to the cloud and kept Nano on text.
- The first Nano call is a cold start of about 9 s, so I warm it up before demos.
- App Check on a hosted site with no reCAPTCHA key means each device registers its own debug token. Visitors whose device is not registered see their AI calls fail by design.
- Two of the 147 test blocks did not render, so I added the one-tap LaTeX repair on device.

## What I learned

- Each model needs a job it does well, tested on real pages. A model that edits what it reads is the wrong tool for transcription.
- I tested both models on my own handwriting, and the results set the split.
- Every result says where it ran, so I can check the split on screen.

## What's next

- Replace per-device debug tokens with a production App Check provider so visitors can try the app without registering.
- Keep testing on more kinds of pages beyond homework, such as forms and receipts.

## Built with

- Firebase AI Logic (hybrid inference)
- Gemini (cloud)
- Gemini Nano (on-device, Chrome Prompt API)
- Firebase App Check
- Firebase Authentication
- Cloud Firestore
- Firebase Remote Config
- Firebase Hosting
- React, TypeScript, Vite, Tailwind CSS, shadcn/ui and Motion
- LaTeX math rendering
- Vitest

## Try it

https://ksnap-29e78.web.app

The AI calls need App Check. Each visiting device must register an App Check debug token: open https://ksnap-29e78.web.app/?debug=1, copy the token from the strip at the top, and add it in the Firebase console under App Check > kSnap web > Manage debug tokens. Open `?debug=0` to turn debug mode off on that device. Without a registered token, AI calls fail by design.

## Demo video

VIDEO LINK HERE
