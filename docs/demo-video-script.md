# kSnap demo video script (#BuildHybridAI 2026)

Target: about 2:30. Hard limit: under 3:00 (judges watch only the first 3 minutes).
Live app: https://ksnap-29e78.web.app

---

## 1. Before you record

- [ ] Chrome on desktop, with Gemini Nano available. Open the Library and check that the status in the "What are you looking for?" bar says on-device is ready.
- [ ] Already signed in to kSnap.
- [ ] Library pre-seeded with 3 or 4 documents:
  - a chemistry worksheet with math
  - a ticket with a date (shows the date stub and the Google Calendar button)
  - a receipt
  - the sticky note Sample from the "How it works" walkthrough
- [ ] ONE fresh photo file ready to upload, for example a math homework page. Put it somewhere easy to find, like the Desktop.
- [ ] Close every other tab. Hide the bookmarks bar (Ctrl+Shift+B).
- [ ] Browser zoom at 100% (Ctrl+0). Window at 1920x1080.
- [ ] Windows Focus Assist / Do Not Disturb on, so no notifications pop up.
- [ ] Mic check: record 5 seconds, play it back, check the level.
- [ ] If the App Check strip shows at the top of the page, open the site once with `?debug=0` (https://ksnap-29e78.web.app/?debug=0) so it goes away.
- [ ] Do one dry run of the upload so the cloud model is warm.

## 2. How to record (one take)

- On Windows 10 use either:
  - **OBS Studio** (free): add a "Window Capture" source for Chrome plus your mic, or
  - **Xbox Game Bar**: click into Chrome, then press **Win+Alt+R** to start and stop recording of the active window.
- Settings: 1080p, 30 fps, mic on.
- Talk while you click. Read the voiceover column below.
- If you fumble, stop, stay quiet for 2 seconds, then repeat the whole sentence. Claude will cut the mistakes out later.
- Hard limit: under 3:00. Aim for 2:30. Do not rush; the timings have slack.
- Save the raw file to `C:\Users\Albert\Videos\` (or tell Claude the path). Claude will trim the start and end, cut fumbles, and pull the screenshots below with ffmpeg.
- Upload the finished video to YouTube as **Unlisted** (or to Vimeo), then paste the URL into Devpost.

## 3. The script

| Time | On screen / what to click | Voiceover (say exactly this) |
|---|---|---|
| 0:00 to 0:12 | Home page, "Snap!" with the three steps: Snap / Read In cloud / Finish On device. Hover each step as you name it. | I photograph paper all the time, and then I can never find it again. So I built kSnap. You snap a page. Gemini in the cloud reads it. Gemini Nano, right here in Chrome, files it. |
| 0:12 to 0:28 | Click "How it works". Step through the walkthrough; let the sticky note get added. **SCREENSHOT 1** | First run opens a short walkthrough. It adds a sticky note, and that note becomes my sample document. You have to finish it before the library opens, so nobody starts with an empty screen. |
| 0:28 to 0:45 | Library. Point at the on-device status in the prompt bar. Move the pointer over the cards so they lean. Point at the ticket's date stub and calendar button, then the square sticky note. **SCREENSHOT 2** | This is my library. The search bar says Nano is ready on this device. Tickets get a date stub and a button that adds them to Google Calendar. Sticky notes stay square. |
| 0:45 to 1:10 | Click "Add a document". Pick the math homework photo. Wait on the progress while it reads, then files. **SCREENSHOT 3** (mid-progress) | Now a new page. This is my math homework. I click Add a document and pick the photo. Step one runs in the cloud. Gemini reads every line, writes the math as LaTeX, pulls out dates and totals, and finds the edge of the paper. Step two runs on my laptop. Nano names the page, picks a subject, and adds search labels. |
| 1:10 to 1:25 | Document page opens. Point at the title, then scroll the Overview with the rendered math. **SCREENSHOT 4** | Here's the result. Nano wrote the title. The overview is the typed copy, with every equation rendered from LaTeX. |
| 1:25 to 1:35 | Click "Show scan". Toggle Straightened, then Original. | Show scan flips between the straightened page and my original photo. |
| 1:35 to 1:55 | Click "Details". Show the subject, "Show as" type, fields. Click "Show all labels (N)". Point at the where-it-ran line ("Filed on device · Page 1 read in cloud · 2.1 s"). **SCREENSHOT 5** | Details shows the subject, the fields it found, and all the hidden search labels. This line tells me where each step ran. Filed on device. Page one read in the cloud. About two seconds. |
| 1:55 to 2:05 | Click "Preview print", then "Export" to PDF. | I can print it, or export it as a PDF of the typed copy. |
| 2:05 to 2:22 | Back to the Library. Type "chem homework" in the prompt bar. The chemistry worksheet comes up first. Point at "Searched on device". **SCREENSHOT 6** | Back in the library, I search for chem homework. The chemistry worksheet comes up first, though I never typed that title anywhere. And it says Searched on device. Nano ranked these results on my laptop. |
| 2:22 to 2:40 | Stay on the search results, or cut back to Home. Show the URL in the address bar. | So the cloud does the heavy reading, and Nano does the filing and searching on my device. If Nano isn't there, it falls back to the cloud. App Check guards every AI call, and it works in any normal browser. Try it at ksnap dash two nine e seven eight dot web dot app. Snap your paper now, and find it when you need it. |

### Screenshot moments (Devpost gallery captions)

1. **0:20, walkthrough with the sticky note.** Caption: "How it works: the walkthrough adds a sticky note that becomes your first sample."
2. **0:40, Library with cards leaning.** Caption: "The Library. Tickets get a date stub and a Google Calendar button, and Nano's status sits in the search bar."
3. **1:00, upload progress.** Caption: "A new page is read in the cloud by Gemini, then filed on device by Gemini Nano."
4. **1:20, Overview with rendered math.** Caption: "The typed copy, with math rendered from LaTeX."
5. **1:50, Details with labels and the where-it-ran line.** Caption: "Details show the subject, fields, hidden labels, and where each step ran."
6. **2:15, search results.** Caption: "Searching \"chem homework\" finds the chemistry worksheet, ranked on device."

## 4. Backup lines if Nano isn't available on the day

The app falls back to the cloud and says so on screen. Say it out loud as a feature.

- **At 0:28 (Library status):** "Nano isn't available in this browser right now, and the status bar says so. kSnap keeps working. It sends the filing step to the cloud instead."
- **At 1:35 (where-it-ran line):** "This line says the filing ran in the cloud this time, because Nano wasn't ready. It always tells me where each step ran."
- **At 2:05 (search):** "Search ran in the cloud this time, and the label says so. On a machine with Nano, it stays on device."
- **Closing swap:** "On device when it can, in the cloud when it has to, and it always tells me which."
