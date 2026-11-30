# kSnap demo video script (#BuildHybridAI 2026)

Target: about 2:50. Hard limit: under 3:00 (judges watch only the first 3 minutes).
Live app: https://ksnap-29e78.web.app

The video alternates between two OBS scenes:

- **TALKING** (F9): full-screen webcam. I talk to the camera about why kSnap matters.
- **DEMO** (F10): the Chrome window, with my webcam small in the bottom-right corner. I walk through the app.

It opens and ends on TALKING.

---

## 1. Before you record

- [ ] Chrome on desktop, with Gemini Nano available. Open the Library and check that the status in the "What are you looking for?" bar says on-device is ready.
- [ ] Already signed in to kSnap.
- [ ] Library pre-seeded with 3 or 4 documents:
  - a chemistry worksheet with math
  - a ticket with a date (shows the date stub and the Google Calendar button)
  - a receipt (optional; it isn't shown on screen)
  - the sticky note Sample from the "How it works" walkthrough
- [ ] A real piece of paper to hold up at the start (a receipt works great).
- [ ] Take a clear phone photo of a page with handwritten math (homework works best, since it shows LaTeX), and save it to the Desktop. A receipt photo works too if you'd rather; then say "receipt" instead of "math homework" and skip the LaTeX line.
- [ ] Close every other tab. Hide the bookmarks bar (Ctrl+Shift+B).
- [ ] Browser zoom at 100% (Ctrl+0). Window at 1920x1080.
- [ ] Windows Focus Assist / Do Not Disturb on, so no notifications pop up.
- [ ] Mic check: record 5 seconds, play it back, check the level.
- [ ] If the App Check strip shows at the top of the page, open the site once with `?debug=0` (https://ksnap-29e78.web.app/?debug=0) so it goes away.
- [ ] Do one dry run of the upload so the cloud model is warm.
- [ ] OBS has two scenes, Talking and Demo. With Chrome focused, press F9 and F10 once each and check that OBS switches.
- [ ] During TALKING, look at the camera, not the script. Learn those three short parts well enough to say them without reading.

## 2. How to record (one take)

- OBS Studio is already installed and configured:
  - **Demo** scene: Chrome window capture plus the webcam small in the bottom-right corner.
  - **Talking** scene: full-screen webcam.
  - Output: 1080p MP4, saved to `C:\Users\Albert\Videos\`. Desktop audio is muted; only the mic records.
- Start recording in OBS on the Talking scene, then click into Chrome so the hotkeys work.
- Switch scenes with the hotkeys while Chrome is focused: **F9 = TALKING**, **F10 = DEMO**. Each switch is marked in the script as "▶ F9 TALKING" or "▶ F10 DEMO".
- Talk while you click during DEMO. Read the voiceover column below.
- If you fumble, stop, stay quiet for 2 seconds, then repeat the whole sentence. Claude will cut the mistakes out later.
- Hard limit: under 3:00. Aim for 2:50. Do not rush; the timings have slack.
- Tell Claude the file name when you're done. Claude will trim the start and end, cut fumbles, and pull the screenshots below with ffmpeg.
- Upload the finished video to YouTube as **Unlisted** (or to Vimeo), then paste the URL into Devpost.

## 3. The script

| Time | Scene / what to do | Voiceover (say this) |
|---|---|---|
| 0:00 to 0:20 | **▶ F9 TALKING** (start here). Say hi, then hold the receipt up to the camera at "Take this receipt", then lower it and keep looking at the camera. | Hi, I'm Albert, and this is kSnap. Most people deal with a steady stream of paper: worksheets, receipts, tickets, notes. Most of it ends up as a photo in a camera roll, where it can't be searched. kSnap turns that photo into typed text people can search, so the right page is there when they need it. Take this receipt. I would normally lose it by tomorrow. In kSnap, it's a few seconds away. |
| 0:20 to 0:35 | **▶ F10 DEMO.** Library. Point at the on-device status in the prompt bar. Move the pointer over the cards so they lean. Point at the ticket's date stub and calendar button. **SCREENSHOT 1** | This is the library. The search bar shows that Gemini Nano is ready on this device. Tickets get a date stub and a button that adds them straight to Google Calendar. |
| 0:35 to 1:15 | Click "Add a document". Pick math-251-notes.jpg from Pictures. Wait on the progress while it reads, then files. **SCREENSHOT 2** (mid-progress) | Let's add a page of math homework. I click Add a document and pick the photo. First, Gemini reads it in the cloud. It captures every line, writes the math as LaTeX, and finds the edges of the paper. Then Gemini Nano, running inside Chrome, files it. It gives the page a name, a subject, and a set of hidden labels so it's easy to find later. |
| 1:15 to 1:30 | **▶ F9 TALKING.** Look at the camera. | That split matters. Reading a messy photo needs a large model, so that happens in the cloud, once. Everything after that, filing and every search, runs on the person's own device. Their library stays private, and search costs nothing, however many people use it. If Nano isn't available, kSnap uses the cloud instead and says so. |
| 1:30 to 1:45 | **▶ F10 DEMO.** Document page. Point at the title, then scroll the Overview with the rendered math. **SCREENSHOT 3** Then click "Show scan" and toggle Straightened / Original. | Here's the result. Nano wrote the title. The overview is the typed copy, with every equation rendered from LaTeX. Show scan switches between the straightened page and the original photo. |
| 1:45 to 2:00 | Click "Details". Show the subject and fields. Click "Show all labels (N)". Point at the where-it-ran line ("Filed on device · Page 1 read in cloud · 2.1 s"). **SCREENSHOT 4** | Details holds the subject, the fields, and the hidden labels. This line shows where each step ran: filed on device, page one read in the cloud. |
| 2:00 to 2:05 | Click "Preview print", then "Export" to PDF. | The typed copy can be printed or exported as a PDF. |
| 2:05 to 2:20 | Back to the Library. Type "chem homework" in the prompt bar. The chemistry worksheet comes up first. Point at "Searched on device". **SCREENSHOT 5** | Now search. I type chem homework. The chemistry worksheet comes up first, even though that title was never typed anywhere. It says Searched on device, so Nano ranked these results locally. |
| 2:20 to 2:50 | **▶ F9 TALKING.** Look at the camera. Stop recording after the last line. | A student can find last month's notes in seconds. Someone can pull up a receipt for a return or for taxes. And because it's typed text, a screen reader can read it aloud, which a photo can't offer. **[say this in your own words]** I built kSnap after a night spent scrolling through hundreds of photos for one worksheet that was due the next morning. No one should have to do that. kSnap is live at ksnap-29e78.web.app, and the link is below. Thanks for watching. |

**About the personal line at 2:20.** Only you know the real reason you built kSnap. The draft above is a suggestion. Replace it with one or two sentences that are true for you, for example a specific moment you couldn't find something. Keep it to about 10 seconds.

### Screenshot moments (Devpost gallery captions)

All screenshots come from DEMO frames.

1. **0:30, Library with cards leaning.** Caption: "The Library. Tickets get a date stub and a Google Calendar button, and Nano's status sits in the search bar."
2. **0:55, upload progress.** Caption: "A new page is read in the cloud by Gemini, then filed on device by Gemini Nano."
3. **1:35, Overview with rendered math.** Caption: "The typed copy, with math rendered from LaTeX."
4. **1:55, Details with labels and the where-it-ran line.** Caption: "Details show the subject, fields, hidden labels, and where each step ran."
5. **2:15, search results.** Caption: "Searching \"chem homework\" finds the chemistry worksheet, ranked on device."

## 4. Backup lines if Nano isn't available on the day

The app falls back to the cloud and says so on screen. Say it out loud as a feature.

- **At 0:20 (Library status, DEMO):** "Nano isn't available in this browser today, and the status bar says so. kSnap simply sends the filing to the cloud instead."
- **At 1:15 (hybrid split, TALKING):** keep the line as written; the Firebase AI Logic fallback is already in it.
- **At 1:45 (where-it-ran line, DEMO):** "This time the filing ran in the cloud, because Nano wasn't ready. This line always shows where each step ran."
- **At 2:05 (search, DEMO):** "Search ran in the cloud this time, and the label says so. On a machine with Nano, search stays on the device."
