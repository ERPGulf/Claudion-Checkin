# Claudion 2.0 final QA

Branch `feat/claudion-2.0`. Each line says where it can be signed off:

- **Local**: Jest, `tools/preview`, or the emulator/simulator on a sample-data build. No backend.
- **Mock**: emulator/simulator against `test-utils/locationAccessQa/mock_backend.py`. Proves what the app sends and how it reacts, not how Frappe behaves.
- **Server**: a real Frappe/ERPNext test tenant running `employee_app`. Needed to sign off anything the server decides.
- **Phone**: a physical iPhone and Android phone (real GPS, background wakes, Face ID, push).

## Two kinds of build

| Build | What it shows |
| --- | --- |
| Release (no `EXPO_PUBLIC_V2_SAMPLE_DATA`) | Attendance, plus HR self-service when the tenant's HR switch is on. Home appears only with two or more modules. Two-factor, Implementor, Stock and the AI assistant are hidden, so "Needs you" never shows yet. |
| Sample (`EXPO_PUBLIC_V2_SAMPLE_DATA=1`) | All six modules. The four without a server method run on invented data and can only be checked for UI. |
| Development (`npm start`) | As a release, plus **Profile → Test role**: Worker, Warehouse worker, Office worker, Remote worker, Manager. A role changes only what the 2.0 screens show; attendance rules and requests keep the server's real answer. Modules without a server method show invented data under a role. Roles are in `settings/testRole.js`. |

## Before release (decisions, not tests)

- [ ] **Version and runtime.** This branch still has version 1.2.1 and runtime `1.2.1-sdk57-background-sync-v1`, the same as the 1.2.1 builds in the stores, but newer Expo native packages than those builds (57.0.27 to 57.0.34, updated 2026-12-29; list in `ios/Podfile.lock`). An OTA would run the newer JS on the older native code. An OTA from this branch to `production` would replace the 1.x interface on every installed 1.2.1. Decide between a new binary (bump `app.json`, `Info.plist`, `Expo.plist`; see `docs/architecture/releases-and-versioning.md`) and a deliberate OTA.
- [ ] **No switch back.** `V2_UI` in `v2/flags.js` is a constant, so a build from this branch has no way back to 1.x except rollback to the previous OTA or binary. Note the rollback group before publishing.
- [ ] **Upgrade path** (Server, Phone). Install 1.2.1, sign in, queue an automatic punch offline, then update. Expect: still signed in, the saved punch is sent, nothing in the persisted Redux state breaks the new screens.

## 1. Attendance, check in and out

- [ ] Check in and out inside the office: one record each on the server with the right time and type; Home and Today update. (Server, Phone or emulator with injected location)
- [ ] Outside the office, location off, precise location off: our own sentence, never a server message; nothing sent. (Server)
- [ ] Photo-required tenant: camera step, then the punch. (Server, Phone)
- [ ] Break: start and end when the policy allows it, "Break not allowed" when it does not. (Server)
- [ ] Automatic attendance only when tenant `attendance_action.geo_tagging` is `true` and the employee's `geotagging` is 2; otherwise the card says off. (Mock for the rule, Server to sign off)
- [ ] Geofence entry and exit wake the app in the background and punch once each, on both platforms. (Phone, Server)
- [ ] History and day detail match the server. "On time" and "Sent" show no pill (screen readers still say them); "Late", "No check-out" and "Waiting to send" do. (Server)
- [ ] Home's top line shows the assigned shift; no shift means the date alone. (Server)
- [ ] A shift left open for days shows when it began, never "1001 h". (Local, covered by Jest)

## 2. Two-factor sign-in approval

The server has no two-factor methods yet (`docs/claudion-2/api/twofactor.md`), so only the UI can be signed off.

- [ ] Release build: the module, its Home card and "Needs you" do not appear. (Local)
- [ ] Sample build: a tap on "Hold to approve" does nothing; a 1 s hold approves; letting go early cancels; Deny works. (Local, covered by `v2TwoFactor`)
- [ ] Screen reader: activating "Hold to approve" approves at once. (Local, emulator/simulator)
- [ ] Codes roll only the digits that change; unlock fails closed in a release. (Local)
- [ ] End-to-end approval with ERPNext: blocked until the server methods exist. (Server, later)

## 3. Home and module navigation

- [ ] Attendance + HR person sees Home: the teal attendance card first, then HR. Attendance-only goes straight to Attendance. (Server for the real switches; Local for the views)
- [ ] Every card head and button opens the exact screen; Back returns to Home. (Local, covered by `v2Home`; Phone for a pass by hand)
- [ ] Server switches: HR off hides the HR card; attendance requests off hides Attendance's Requests tab. (Server)
- [ ] Avatar opens Profile, bell opens Notifications, the module switcher lists only enabled modules. (Local)
- [ ] Sample build: "Needs you" sits 24 pt above the module cards; the teal approve button does not run into the teal card. (Local)

## 4. Light and dark

- [ ] Profile → Appearance: Light, Dark and Match phone apply at once, without a restart. (Local)
- [ ] Dark is soft gray, not black; the teal cards, mint buttons and remaining pills read clearly. (Local)
- [ ] Status bar icons readable in both themes on both platforms. (Local, iOS and Android separately)

## 5. English, Arabic, right to left

- [ ] Profile → Language: English, Arabic and Match phone apply at once; the layout mirrors; arrows and chevrons flip. (Local)
- [ ] Times, codes and phone numbers stay left to right inside Arabic text. (Local)
- [ ] Home's date and shift line wraps only at "·", never inside "08:00 – 17:00". (Local, covered by `v2Home`)
- [ ] Text from the server (names, places, leave types) appears as sent, untranslated. (Server)
- [ ] No crash on screens with counts and lists in Arabic (Profile, Loan, Expense): Hermes has no `Intl.PluralRules` or `ListFormat`. (Phone or emulator)

## 6. Small screens

- [ ] Android at 360 dp (`adb shell wm density 480` on a 1080 px emulator, `wm density reset` after) and an iPhone SE simulator: Home, Today, the two-factor card, a form with the keyboard open, a sheet. (Local)
- [ ] Largest system font size: text wraps instead of clipping; buttons grow. (Local)
- [ ] Keyboard never covers the focused field; every screen scrolls to its last button; content clears the notch and home indicator. (Local)
- [ ] Known and accepted: Arabic "Hold to approve" takes two lines at 360 dp.

## 7. Accessibility and announcements

- [ ] TalkBack and VoiceOver read each card head as title and subtitle, and each row as title, detail and status, including states without a pill ("Sent", "On time", "This device"). (Local, emulator/simulator)
- [ ] A chosen option in Language and Appearance is announced as selected. (Local)
- [ ] TalkBack announces the check-in button's new state without interrupting; on iOS its label carries the new state. (Local)
- [ ] Section titles are headings; every icon-only button has a label; targets are at least 44 pt. (Local)
- [ ] Reduce Motion on: things fade without moving. (Local)

## 8. Offline and sync

- [ ] Checking in by hand needs a connection: offline it is refused, never saved for later. (Mock)
- [ ] An automatic punch while offline is saved ("Waiting to send") and sent on reconnect, oldest first, check-in before its check-out; a duplicate counts as sent; a failure the phone can't classify is kept and retried, never shown as refused. (Mock for the mechanics, Server for real acceptance)
- [ ] Tenant `offline_attendance` off: new punches are not saved, but punches already saved are still sent. (Mock, Server)
- [ ] Signing out keeps saved punches; Profile and the sign-out warning show the count. (Mock)
- [ ] Android: saved punches go out after the app is swiped away (background sync). (Phone or emulator, Mock or Server)
- [ ] Test offline on a release-like build: airplane mode also cuts Metro, so a dev build runs stale code.

## 9. Regression against 1.x behaviour

- [ ] Full suite and lint pass: `npx jest --watchman=false`, `npm run lint` (0 errors, 19 warnings is the baseline). (Local)
- [ ] QR sign-in, and mobile sign-in by company code and by server address, including OTP. (QR: Mock; mobile and OTP: Server)
- [ ] A 401 refreshes the token once; a terminal rejection ends the session and shows "Session ended". (Server: mocked tests do not prove this)
- [ ] Push notifications open the right screen from killed, background and foreground. (Server, Phone)
- [ ] HR: leave, expense, loan and complaint requests, documents, payslip PDF download. (Server)
- [ ] "Update ready" appears for a new OTA on the build's channel, and Restart applies it. (Server: EAS preview channel)
- [ ] No new crashes in Crashlytics from a release build. (Phone)
