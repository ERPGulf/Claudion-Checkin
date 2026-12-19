# Claudion 2.0 tracker

Start here in every new session. This file says what is done, what is next and how to continue.

- **Folder:** `/Volumes/DevSSD/Projects/claudion-checkin-2.0` (a git worktree, so 1.x work in `claudion-checkin` is not disturbed)
- **Branch:** `feat/claudion-2.0`, started from `main` at `9afd480` on 17 Dec 2026
- **Design:** Figma, page "Swiss Utility". Approved by the team. Local copies of all 139 screens are in `ref/` (not in git; export them again from Figma if the folder is missing)
- **How to build a screen:** [GUIDE.md](GUIDE.md)
- **What the backend team must provide:** [API_REQUESTS.md](API_REQUESTS.md)

## How to continue

1. Run `node tools/preview/tracker.mjs` to refresh the tables below.
2. Read "Next steps", then pick screens whose UI column is `todo` or `built`.
3. Build them as GUIDE.md describes and update `progress/<module>.json` as each one is finished.
4. Finish with `npx jest --watchman=false --silent` and `npm run lint`.
5. Add one line to the session log.

## Phases

| Phase | What | Status |
| --- | --- | --- |
| 0 | Branch, design pictures, specs, Arabic wording, tracker | Done 17 Dec |
| 1 | Colours, fonts, shared components, module navigation, preview tool, tests | Done 17 Dec |
| 2a | Sign-in, App-wide, Home, Profile, Notifications, Attendance, Requests, HR (88 screens, five agents) | Done 18 Dec |
| 2b | Implementor, AI assistant, Stock, Two-factor (51 screens on sample data, three agents) | Done 18 Dec. G6 (speak a question) is a view only: it needs a native speech package |
| 3 | Put the modules together, fix what does not match, test on iPhone and Android | Started 18 Dec: Home buttons open the exact screens |
| 4 | Connect to the new server methods as the backend team delivers them | Waiting for backend |
| 5 | Remove the 1.x screens, new store build, release | Not started |

## Progress

<!-- summary -->
| Module | Screens | Built | Checked against design | Works now | Partly | Sample data only |
| --- | --- | --- | --- | --- | --- | --- |
| Sign-in | 10 | 10 | 10 | 9 | 1 | 0 |
| Home | 5 | 5 | 5 | 1 | 3 | 1 |
| Attendance and checking in | 21 | 21 | 21 | 14 | 6 | 1 |
| Automatic attendance and requests | 17 | 17 | 17 | 14 | 3 | 0 |
| HR self-service | 21 | 21 | 21 | 15 | 2 | 4 |
| AI assistant | 9 | 9 | 8 | 0 | 0 | 9 |
| Implementor | 15 | 15 | 15 | 0 | 0 | 15 |
| Stock | 13 | 13 | 13 | 0 | 0 | 13 |
| Two-factor | 14 | 14 | 14 | 1 | 0 | 13 |
| Profile and notifications | 7 | 7 | 7 | 5 | 2 | 0 |
| App-wide states | 7 | 7 | 7 | 7 | 0 | 0 |
| **Total** | 139 | 139 | 138 | 66 | 17 | 56 |
<!-- /summary -->

**UI:** `todo`, `built` (exists and passes the tests), `checked` (compared with the design in English and Arabic).
**Data:** `live` (uses the app's real logic), `none` (needs no data), `partial` (real, with a part missing until the server sends it), `sample` (made-up data, only in test builds), `todo`.

## Next steps

Updated at the end of each session.

1. Phase 3: work through the list below, then run the app on an iPhone and an Android phone (not only the preview pictures).
2. Before committing: full Jest suite, `npm run lint`, `npx expo export --platform ios`. On 18 Dec: 178 suites and 3,596 tests passed, lint 0 errors and 19 warnings (as before 2.0), the iOS bundle built (8.6 MB).
3. Send `docs/claudion-2/API_REQUESTS.md` and `docs/claudion-2/api/*.md` to the backend team.
4. Final QA with `docs/claudion-2/QA.md`. Decide the version and runtime first: this branch still has 1.2.1's, so an OTA would reach every 1.2.1 install.
5. Update the Figma "Swiss Utility" page to GUIDE rule 14, then export `COMPONENT_SPECS.md` again.
6. `assets/fonts/Archivo_700Bold.ttf` and `NotoSansArabic_700Bold.ttf` are no longer loaded or referenced (about 315 KB, not in the bundle). Delete them unless Figma goes back to Bold.

## To do when the modules are together (phase 3)

- Read the saved shift (`shift` in `services/offline/attendanceConfigCache.js`) on Home and Today. The server already sends it.
- One Arabic wording for texts used by more than one module, with a check in `scripts/validate-localization.cjs`.
- `v2/modules/profile/SyncSheet.jsx` and `v2/modules/requests/SyncSheet.jsx` both list unsent punches: keep one.
- On a phone: Arabic alignment of codes and addresses in inputs, notices over the action bar, "Open battery settings" on Android.
- Screens outside HR must check that `HR notice` and `Payslips` exist before opening them: a release does not have those routes.
- `isExpiryField` in `utils/shortcutDetails.js` misses ERPNext's `valid_upto`. HR works around it; fix it in the shared file.
- Existing bug, not from 2.0: in `hooks/useComplaint.js`, a failed attachment upload reports the complaint as not sent although the server created it, so sending again makes a duplicate.
- One word for a saved punch the server can't take yet: Today says "Waiting to send", Requests says "Needs attention" (`v2/modules/attendance/day.js`, `v2/modules/requests/punches.js`). Decide together with the SyncSheet merge.
- Arabic Stat numbers use the Arabic font's digits, not Archivo.
- Preview tool: set `dir` on the root view instead of patching `LocalizedText`, so Arabic pictures align like the phone.
- Two-factor: "On · {{accounts}} accounts · {{devices}} devices" has no Arabic plural forms. The `Space` cards stay after a sample answer.
- Stock and AI assistant: the kit's `Txt align` is physical, so screens set Arabic alignment by hand. A `start`/`end` value would remove that.
- Stock H2/K90: Warehouse and Shelf values end at the edge in the design; entries have no chevrons there.
- Arabic sentences that are not in `ar-reference.json` were written by the agents (for example Stock K5/K6, "Thanks, we got your feedback."). Have a native speaker check them.
- Ask the team: in Stock, the count field starts at the last count; the design shows 118 beside "Last count was 116".
- Ask the team: how P1–P4 map to the server's urgency values (Emergency, Urgent, Normal, Low) in Implementor.
- Ask the team: a one-module person's attendance page is titled "Today" (H1, A7), but C1–C8 say "Attendance". The app says "Today".
- Ask the team: should the HR banner (E21) word "offline" and "refused" differently? The design's "Last working day" is saved as the resignation date, so the live form says "Resignation date".

## Decisions

| Date | Decision |
| --- | --- |
| 17 Dec | Light and dark "Swiss Utility" design approved. Dark mode is soft gray. |
| 17 Dec | Screens without a server method use sample data in test builds only. In a release the module or the part stays hidden. |
| 17 Dec | 1.x screens stay in the code until 2.0 is complete. `v2/flags.js` switches between them. |
| 17 Dec | Check-in, offline queue and sign-in logic is reused, not rewritten. |
| 17 Dec | Manager approvals are not in this version. |
| 17 Dec | Fonts are files in `assets/fonts`, so they need no new native package. |
| 19 Dec | Visual polish approved (GUIDE rule 14). The code leads; Figma is updated afterwards. |
| 19 Dec | Attendance leads Home: its card is the one teal card. |

## Session log

| Date | Done |
| --- | --- |
| 17 Dec | Phases 0 and 1. Starting point: 165 test suites and 3,342 tests passed, lint 0 errors. Phase 2 started; the first run stopped on the usage limit before any screen was written, then restarted in two waves. |
| 18 Dec | HR (E1–E21), Sign-in, App-wide states, Profile and Home H3–H5 done. Requests C1–C9 and D1–D8 done. HR's Documents tab now follows the records switch (`guard` on a module tab). Home shows amounts without a made-up currency. Attendance (A1–A7, B1–B11, D9–D11) and Two-factor (F1–F14, sample only, unlock fails closed in a release) done. The automatic card opens the A7 settings sheet when the phone no longer asks. Arabic no longer stretches the line height of clock, mono and code text. Implementor (T1–T15, sample only) done; its existing server methods are listed in `api/implementor.md`. D9–D11 were counted twice; the total is now 139, as in the design. AI assistant (G1–G9) and Stock (K1–K13, H2 as K90) done on sample data. All 139 screens built, 138 checked. Home buttons open the exact screens. Full suite, lint and iOS bundle pass. First run on the Android emulator: shifts open for days no longer show "1001 h"; the Requests tab hides when attendance requests are off. Polish pass: Figma shadows via boxShadow on both platforms, sliding switch and segmented control, banners/dialogs/check-in button animate, content fades in after loading, status-bar backdrop with a hairline on scroll, one-line name on Home. |
| 19 Dec | Motion pass, eight agents (one per flow) on a shared kit: `Appear`/`useAppear` (fade + small rise, fade only under reduced motion; `initial={false}` for values that change in place), `Screen` keeps what it shows on its first paint still, `usePulse`, `RootFade` between sign-in and the app, sliding module-tab indicator, `Result`/field errors/`CheckRow`/`Quantity` feedback. No Reanimated, gestures, hold-to-confirm or new packages. Fixed: the saved-punches sheet (`QueueCard`) reopening by itself, `codeRow` key spread. Full suite 184/3,619 and lint 0 errors; checked on the Android emulator in English and Arabic. Open: scan screen may navigate to Count twice while the barcode stays in view (existing). Later: hold-to-approve (`HoldButton`) on both two-factor Approve buttons (Home card and the two-factor space), and two-factor codes roll in only the digits that changed; list-row codes are now read aloud. Checked on the Android emulator: a tap does nothing, a held press approves, a mid-roll frame moves only the changed digits. Later: visual polish (GUIDE rule 14): no mint glow, bare row icons, pills only for states that need attention, plain counts, SemiBold titles, text-only secondary buttons, no sparkles for the assistant, a calendar for leave, the date and shift above the name on Home. Then the attendance-led Home: the attendance card on Home is teal, and "Needs you" sits 24 pt above the module cards. |

## Screens

<!-- screens -->
### Sign-in

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| S1 | Find your company | checked | live | Company code is looked up with the mobile number on S4, because the sign-in flow sends both together. |
| S2 | Company not found | checked | live | Shown after Continue on S4 when the lookup says the company does not exist. Error icon position is the kit's. |
| S3 | Scan company QR | checked | live | Also has camera-not-allowed and scan-again states. |
| S4 | Mobile number | checked | live | Button says Continue, not Send code: the server decides between code and password after this step. 'Sign in with a password' shows only on a phone that has a scanned company QR. |
| S5 | One-time code | checked | live | No 'It fills in by itself': WhatsApp codes do not autofill. Last digit submits. |
| S6 | Welcome back | checked | live | 'Forgot password?' only in mobile sign-in, where the server supports a reset. |
| S7 | Create a password | checked | live | Second password field and 'Both passwords match', because the flow requires them. 'Includes a number' and 'Not your name' are not rules today, so not shown. |
| S8 | Setting up | checked | partial | Real only for the moment after a mobile sign-in; the app list is not known there. |
| S9 | Location, explained | checked | live | Longer text than the design: Google Play requires 'even when the app is closed or not in use'. Site name not available. No 'Not now' on iOS (Apple rule). Needs App.js to use v2/modules/auth/LocationOnboarding. |
| S10 | Allow location all the time | checked | live | Opens after Continue only when the phone will not ask again. Android has its own steps. |

### Home

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| H1 | Field worker · Today (Arabic, offline, 360 × 800) | checked | live | Built as Attendance Today (attendance gallery A90): title “Today” for a one-module person, “Waiting to send” on the clock card, the automatic-attendance offline text. Shown when automatic attendance is on, saved punches are allowed and no saved-punch card is visible. |
| H2 | Warehouse staff · Scan (Stock only) | checked | sample | Built as the Stock Scan tab (stock gallery K90, v2/modules/stock/ScanTabView.jsx). Sample data until the Stock module is live. Compared 18 Dec: matches, except the design ends Warehouse/Shelf values at the edge and has no chevrons on entries. |
| H3 | Office employee · Home (Attendance + HR) | checked | partial | Attendance, leave and expenses are live; shift time and HR notice need the server (sample builds only) |
| H4 | Manager · Home (six modules) | checked | partial | Attendance and HR are live; Needs you, AI, Implementor, Stock and Two-factor cards are sample data |
| H5 | Manager · switch module | checked | partial | Attendance and HR lines are live; the other lines are sample data |

### Attendance and checking in

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| A1 | Today · on shift | checked | partial | Live punch, clock and punches. Shift line from the saved attendance config (hidden when there is none). GPS accuracy is not sent, so it is hidden. |
| A2 | Today · outside the work area | checked | live | Distance and allowed radius come from the hook; rechecked every 30 s while open. |
| A3 | Today · on break | checked | live | Breaks of today come from the server. Break reason is asked as in 1.x. |
| A4 | History | checked | partial | Real punches (server + phone queue). The history API sends no shift, so lateness, target, overtime and the legend are sample only; a release shows days worked and hours. Month totals wait until the month is loaded. |
| A5 | Day detail | checked | partial | Real punches; breaks only for today (the endpoint ignores the date). Place, verified count and lateness are sample only. Correction: real for a refused saved punch, otherwise the sample-only Missed punch. |
| A6 | New request · missed punch | checked | sample | Sample builds only (route registered only when SAMPLE_DATA). The server takes only Work From Home and On Duty: api/attendance.md item 5. |
| A7 | Location access · hand-off to Settings | checked | live | LocationSheet.jsx, for AutoCard when the phone no longer asks; not wired yet (AutoCard still shows the 1.x Alert). |
| B1 | Not checked in | checked | partial | Live punch, clock and punches. Shift line from the saved attendance config (hidden when there is none). GPS accuracy is not sent, so it is hidden. |
| B2 | Checking your location | checked | live | Shown after a tap or a recheck; a check in progress never blocks the punch. |
| B3 | Take the photo | checked | live | 1.x logic moved to hooks/useAttendanceCamera.js. Adds the review step, switch camera and camera permission, which the design does not draw. Company name is sample only. Live feed not seen on a device yet. |
| B4 | Sending your check-in | checked | partial | Live punch, clock and punches. Shift line from the saved attendance config (hidden when there is none). GPS accuracy is not sent, so it is hidden. |
| B5 | Checked in | checked | partial | Live punch, clock and punches. Shift line from the saved attendance config (hidden when there is none). GPS accuracy is not sent, so it is hidden. |
| B6 | Check out early | checked | live | Shown only when the shift end is known and not reached; 1.x has no such check. Confirm runs the same punch. |
| B7 | Day finished | checked | live | Button stays usable: a finished day can be reopened. |
| B8 | Location is off | checked | live | Reads the permission, never asks by itself. |
| B9 | Location not allowed | checked | live | Reads the permission, never asks by itself. |
| B10 | Needs a connection | checked | live | Manual punches stay online only. |
| B11 | First check-in · location explained | checked | live | Shown once, before the phone asks. No Not now on iOS (Apple rule). |
| D9 | History · loading | checked | live | Built in History (attendance). Gallery codes D9–D11, also A91–A93. |
| D10 | History · couldn’t load | checked | live | Built in History (attendance). Gallery codes D9–D11, also A91–A93. |
| D11 | History · offline, saved data | checked | live | Built in History (attendance). Gallery codes D9–D11, also A91–A93. |

### Automatic attendance and requests

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| C1 | Inside · checked in automatically | checked | live | AutoCard.jsx. Site, last crossing and check-in time come from the phone. The attendance module places the card on Today. |
| C2 | Outside · waiting to arrive | checked | live | Same card, after leaving the site. "Outside" is the last crossing the phone reported, not a new GPS reading. |
| C3 | Notifications on the lock screen | checked | partial | Picture only (LockScreen.jsx). Real notifications exist for check-outs only and with other words; native files and bootstraps not changed. |
| C4 | Keep it working · Android | checked | live | Route Auto attendance. Battery part on Android only. Not tried on a phone: the battery settings page opens by its Android name, with the app page as fallback. |
| C5 | Needs permission | checked | live | Allow runs the permission flow of hooks/useAutoAttendance. |
| C6 | Waiting to send · offline | checked | live | QueueCard.jsx. In the gallery it sits under the clock: TodayView has no place for it above the clock yet. |
| C7 | Back online · sent | checked | live | QueueCard shows the toast once, when the last saved punch is accepted. |
| C8 | A punch needs attention | checked | live | QueueCard.jsx. One punch opens its detail, more open the saved punches sheet. Same place question as C6. |
| C9 | Punch detail · needs attention | checked | live | Route Punch detail, param id. Try again only asks the server again for a punch that was sent; nothing is sent twice. |
| D1 | Requests | checked | live | Counts are hidden when the server sends a full page of 20 |
| D2 | Requests · all | checked | live | The server never answers "Rejected", only Open, Approved and Cancelled |
| D3 | Request detail · approval steps | checked | partial | Approver, sent time and approval steps only with sample data |
| D4 | New request · choose a type | checked | live | Missed punch is offered only with sample data: no server method |
| D5 | Work from home form | checked | partial | The reason note is shown only with sample data: the server has no field for it |
| D6 | Form with errors | checked | live | Reason error only with sample data |
| D7 | Request sent | checked | live | Toast shows at the top, where the app has its toast host |
| D8 | No requests yet | checked | live |  |

### HR self-service

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| E1 | Overview | checked | partial | Requests, employee code and links are live. Leave balance and payslips exist only in sample data: the server has no endpoint (docs/claudion-2/api/hr.md). |
| E2 | New request · choose a type | checked | live | Types that HR turned off are left out. |
| E3 | Requests | checked | live | Leave, expenses and loans in one list. The server sends at most 20 leave and 20 loan records, so counts are hidden when a page is full. No currency is shown for expenses and loans: the server does not send it. |
| E4 | Request detail · approval steps | checked | partial | Fields of the request are live. The steps and the sent time exist only in sample data. |
| E5 | Leave form | checked | live | Dates stay empty until one is picked |
| E6 | Leave form · choose a type | checked | live | Sick and unpaid leave keep the app's medkit and wallet icons; the design's are placeholders |
| E7 | Leave form · remote work policy | checked | live | Attachment field kept: the server accepts it for remote days too |
| E8 | Expense claim form | checked | live | No currency from the server, so the amount has none |
| E9 | Loan form | checked | live | Repayment method (needed by the server, one option) is sent without a field; the note on the page says it |
| E10 | Complaint form | checked | live |  |
| E11 | Resignation form | checked | live | Live screens say 'Resignation date', not 'Last working day': that is the field the server stores. See api/hr.md |
| E12 | Resignation · confirm | checked | live | Same wording note as E11 |
| E13 | Resignation · sent | checked | live | Same wording note as E11. 'Sent' is the phone's clock |
| E14 | Documents | checked | live | The three record documents the company set up. A document with no filled field is left out. The state comes from a countdown or expiry field, if the company chose one. |
| E15 | Document detail | checked | live | Route HR document { slot } and Shortcut1-3. Fields, their order and other labels are the company's choice. |
| E16 | My QR code | checked | live | The server picture; if HR made no code, an error with Try again is shown. |
| E17 | Notices | checked | sample | No server method. The tab exists only with SAMPLE_DATA; a release has three tabs. |
| E18 | Notice detail | checked | sample | Route HR notice { id }, only with SAMPLE_DATA. |
| E19 | Payslips | checked | sample | Route Payslips, only with SAMPLE_DATA. The row on Overview also. |
| E20 | Payslip detail | checked | sample | Route Payslip { id }, only with SAMPLE_DATA. Download says that sample data has no files. |
| E21 | Couldn’t send · form kept | checked | live | All five forms. If the phone was online the text says to try again or tell HR |

### AI assistant

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| G1 | Ask | checked | sample | Sample data (v2/modules/assistant/data.js). Answers are server text, so they stay English in Arabic. |
| G2 | Thinking | checked | sample | Sample data (v2/modules/assistant/data.js). Answers are server text, so they stay English in Arabic. |
| G3 | Number answer | checked | sample | Sample data (v2/modules/assistant/data.js). Answers are server text, so they stay English in Arabic. |
| G4 | Table answer | checked | sample | Sample data (v2/modules/assistant/data.js). Answers are server text, so they stay English in Arabic. |
| G5 | Couldn’t answer | checked | sample | Sample data (v2/modules/assistant/data.js). Answers are server text, so they stay English in Arabic. |
| G6 | Speak your question | built | sample | View only (VoiceSheet in ChatView.jsx), not wired: needs a native audio/speech package and a new store build. The mic is hidden until a screen passes onMic. |
| G7 | Conversations | checked | sample | Sample data. Needs a saved-conversations backend. |
| G8 | Answer feedback | checked | sample | Sample data, kept in memory. Needs a feedback backend. |
| G9 | Offline | checked | sample | Sample data (v2/modules/assistant/data.js). Answers are server text, so they stay English in Arabic. |

### Implementor

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| T1 | Implementor · Overview | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T2 | Tasks · filtered list | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T3 | Tasks · filter sheet | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T4 | Task detail | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T5 | New task | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T6 | Projects | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T7 | Project detail | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T8 | To-dos | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T9 | New to-do | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T10 | Add a work note | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T11 | Change a task | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T12 | Delete a task · confirm | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T13 | New project | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T14 | Add a milestone | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |
| T15 | No tasks match | checked | sample | Runs on sample data (v2/modules/implementor/data.js); filters, search, counts and due dates are real; required fields checked in the form. |

### Stock

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| K1 | Scan an item | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K2 | Count the item | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K3 | Count saved · ready for the next | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K4 | Counting zero | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K5 | Item not found | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K6 | Type the barcode | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K7 | Choose a shelf | checked | sample | Sample data. Shelf list needs a backend method (docs/claudion-2/api/stock.md). |
| K8 | Items | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay in English in Arabic. |
| K9 | Item detail | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay English in Arabic. |
| K10 | Entries | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay English in Arabic. |
| K11 | Correct an entry | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay English in Arabic. |
| K12 | Camera not allowed | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay English in Arabic. |
| K13 | Offline | checked | sample | Sample data (v2/modules/stock/data.js). Server names and units stay English in Arabic. |

### Two-factor

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| F1 | Two-factor · approval waiting, codes locked | checked | sample | Sample data, test builds only. Unlock is a stub; no secrets. Needs server + expo-local-authentication |
| F2 | Two-factor · codes unlocked | checked | sample | Sample data, test builds only. Unlock is a stub; no secrets. Needs server + expo-local-authentication |
| F3 | Add account · type the first code in ERPNext | checked | sample | Sample data; first code is a fixed string |
| F4 | Approved | checked | sample | Sample data, test builds only. Answer is local state; needs server approve/deny |
| F5 | Denied | checked | sample | Sample data, test builds only. Answer is local state; needs server approve/deny |
| F6 | Request ran out of time | checked | sample | Sample data, test builds only. Answer is local state; needs server approve/deny |
| F7 | Scan the setup QR | checked | sample | Frame only, no camera; tap continues with sample data |
| F8 | Account added | checked | sample | Sample data |
| F9 | Account detail | checked | sample | Sample data; removal is the admin job |
| F10 | Trusted devices | checked | sample | Sample data; removal is local state until the server exists |
| F11 | Sign-in history | checked | sample | Sample data; needs server history |
| F12 | Lost or new phone | checked | none | Static information |
| F13 | No accounts yet | checked | sample | Sample data, test builds only. Unlock is a stub; no secrets. Needs server + expo-local-authentication |
| F14 | Offline · codes still work | checked | sample | Sample data, test builds only. Unlock is a stub; no secrets. Needs server + expo-local-authentication |

### Profile and notifications

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| N1 | Notifications | checked | live | Uses the 1.x inbox. Place, approver and result colours need the server; the real text is shown instead |
| N2 | No notifications | checked | live |  |
| N3 | Notification opened | checked | partial | The button opens the list for that type (attendance, leave, expense). "See the day" needs the record link from the server |
| P1 | Profile · office employee | checked | partial | Live: name, employee ID, place, company (QR sign-in), settings, sync, version. Job title, department, shift and leave balance need the server; Help and support is hidden until we have an address |
| P2 | Language | checked | live |  |
| P3 | Appearance | checked | live |  |
| P4 | Sign out · punches waiting | checked | live | Count comes from the saved punches on the phone |

### App-wide states

| Code | Screen | UI | Data | Note |
| --- | --- | --- | --- | --- |
| X1 | Loading | checked | none | LoadingView. Not connected: Home has no loading state of its own today. |
| X2 | Home · offline | checked | live | OfflineNotice (floating, same states as the 1.x OfflineBanner) is live once App.js mounts AppNotices. OfflineCard is the in-page banner; Home has to place it. Kit Punch has no refresh icon in the offline state. |
| X3 | Update ready | checked | live | UpdateNotice, live once App.js mounts AppNotices. Update logic moved unchanged to hooks/useAppUpdate.js. A tap on the text hides it until the app is opened again. |
| X4 | Update needed | checked | none | UpdateNeededView only. The server has no minimum version today: see api/system.md. |
| X5 | App not turned on | checked | live | ModuleOffView. Live once v2/navigation/gate.jsx uses it. |
| X6 | Something went wrong | checked | live | ProblemView for a page that did not load; CrashScreen for ErrorBoundary, without Get help because the navigator is gone there. |
| X7 | Session ended | checked | live | SessionEnded. Live once App.js calls markSessionEnded on forced sign-out. It shows over the sign-in screen, not over Home: the app is already signed out. The kit sheet also shows a close button. |
<!-- /screens -->
