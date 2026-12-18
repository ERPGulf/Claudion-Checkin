# Rust Migration & Performance Feasibility Audit: claudion-checkin

**Date:** 2026-12-15
**Scope:** the whole repository at `main` (`9afd480`), plus the uncommitted working-tree changes in `services/offline/`. Line numbers refer to that working tree.
**Nature:** investigation only. No production code was changed.

**Evidence tags:**
- **[M]** measured. The measurement is cited.
- **[S]** read from source. It shows what the code does, not how long it takes.
- **[I]** engineering inference.

No benchmark was run for this audit. The repository holds two measurements, both cited in §3.1. Every other performance statement here is [S] or [I].

---

## 1. Executive Summary

**Recommendation: do not introduce Rust into this application now.** I found no module where Rust would fix a CPU, memory or JavaScript-thread problem, because there is no such problem on record:
- No module has a measured CPU, heap, frame-rate or database-latency problem. The project's own audits say so explicitly ([docs/audits/03-performance-memory-audit.md](docs/audits/03-performance-memory-audit.md), [docs/production-audit-2026-11-04/performance.md](docs/production-audit-2026-11-04/performance.md)).
- The source shows no CPU-bound workload of meaningful size.

The app's work is bounded by I/O, the network and the operating system:

| Workload | Size and frequency [S] | Bound by |
|---|---|---|
| Geofence monitoring | **1** circular region (`office-main`), a few crossings per employee per day | OS (Play Services / Core Location) |
| Native event journal | Holds only *unacknowledged* crossings, usually 0–2 entries | Storage I/O (`commit()` / fsync) |
| Offline queue drain | ≤ 50 rows per run, **one HTTP request per row**, run one after another | Network |
| Server verification of an uncertain upload | ≤ 25 pages × 20 records, run one after another | Network |
| History merge | ≤ 200 queue rows + 20 × pages of server rows, memoized | Negligible CPU |
| Location math | One Vincenty distance per configured office per manual tap; one haversine per presence check | Negligible CPU |
| Crypto | None owned by the app. Uses native `expo-crypto` CSPRNG and SHA-256 | Native already |
| Images | Passed as file URIs to native multipart upload; bytes never enter JS | Native already |

The hardest logic is already native code:
- FIFO ordering, check-in/check-out pairing, dependency holds, deduplication and atomic claims are **SQL statements executed by SQLite's C engine** ([AttendanceQueueRepository.js:157-212](services/offline/AttendanceQueueRepository.js#L157-L212), [:740-770](services/offline/AttendanceQueueRepository.js#L740-L770)).
- Geofencing is done by the OS.
- Rewriting the surrounding JavaScript in Rust would change orchestration code that spends its time waiting on `await`, not computing.

**The one credible case for Rust is correctness through a single implementation, not speed:**
- The native geofence event journal and the presence rules (haversine distance plus an accuracy-aware inside/outside test) are implemented twice, in Kotlin and in Swift.
- The presence rule exists a third time in JavaScript.
- I verified two behavioural divergences between the Kotlin and Swift versions (§6.3).

A Rust crate with Kotlin and Swift bindings, called from inside the existing Expo module, could remove that duplication without touching the JS API or OTA compatibility. This is **P2 and conditional**. It is worth doing only if all of the following hold:
1. The auto-attendance SDK extraction ([docs/auto-attendance-sdk/](docs/auto-attendance-sdk/)) goes ahead.
2. A cheaper step comes first: shared conformance test vectors and a decision on each divergence.
3. The team accepts a third toolchain in a repository that has no checked-in CI.

**The measurable performance items this audit found can each be fixed in place, without Rust:**
1. The native journals parse and rewrite the whole journal on every mutation. On a host this was measured at 3.36 ms per append with a 500-entry backlog [M]. The fix is a storage-design change, and it can be made in Kotlin and Swift.
2. The unread badge downloads the employee's **entire, unbounded** notification list just to count it, on every foreground push. The fix is a backend count endpoint.
3. `Intl.DateTimeFormat` / `Intl.NumberFormat` objects are constructed on every format call, which happens per history-card render and per expense-search keystroke. The fix is to cache the formatters in JS.
4. A sync-scope assertion does 4 AsyncStorage reads each time it runs, and it runs several times per queued row. The fix is a single `multiGet`, which keeps the read-at-request-time rule.
5. The queue table is never purged (`purgeSynced` returns 0), while claim predicates use correlated subqueries and `json_extract`. The fix is to benchmark the query plan and fix the SQL if needed.

**What Rust would cost here:**
- A third native toolchain.
- New store binaries on both platforms and a runtime-version bump in two places.
- An `unsafe` FFI boundary in code that is memory-safe today.
- Android 16 KB page-size alignment work.
- Moving the offline engine native would also need either a second SQLite connection (no `busy_timeout` is configured) or a second token-refresh path, which `CLAUDE.md` forbids.
- It would turn every fix to the most actively changed subsystem from an OTA update into a store release.

---

## 2. Repository Architecture Overview

### 2.1 Stack

| Layer | Technology | Location |
|---|---|---|
| App | Expo SDK 57, React Native 0.86.3, React 19.2, Hermes | [package.json](package.json), [ios/Podfile.properties.json](ios/Podfile.properties.json) |
| Architecture | New Architecture only. RN ≥ 0.82 cannot enable the legacy architecture; `newArchEnabled=true` in the generated `android/gradle.properties` | — |
| UI | React Navigation 7, NativeWind, core `Animated` on the native driver, SectionList (FlashList only in legacy history) | `screens/`, `components/`, `navigation/` |
| State | Redux Toolkit with redux-persist (the **entire** root reducer under key `root`), TanStack Query for server caches | [redux/Store.js:41-49](redux/Store.js#L41-L49) |
| Networking | Axios `apiClient` (single shared 401 refresh), `plainAxios`, and the `expo/fetch` transport for `@erpgulf/auth-sdk` | [services/api/apiClient.js](services/api/apiClient.js), [services/api/mobileAuth.service.js](services/api/mobileAuth.service.js) |
| Offline engine | expo-sqlite (WAL), schema v6, 8,344 lines of JS | [services/offline/](services/offline/) |
| Native module | Local Expo module: Kotlin 1,866 lines, Swift 1,734 lines | [modules/expo-auto-attendance/](modules/expo-auto-attendance/) |
| iOS app shell | Windowless React root for background wakes | [native/ios/AttendanceBackgroundRuntime.swift](native/ios/AttendanceBackgroundRuntime.swift), [plugins/withAttendanceBackgroundRuntime.js](plugins/withAttendanceBackgroundRuntime.js) |
| Build | EAS (`requireCommit`, local versioning). `ios/` is committed; `android/` is generated and gitignored. No CI workflow is checked in | [eas.json](eas.json), [AGENTS.md](AGENTS.md) |

### 2.2 Execution flow of an automatic punch

```mermaid
flowchart LR
  OS["OS geofence callback<br/>(Play Services / Core Location)"] --> J["Native journal append<br/>GeofenceStore (.kt/.swift)<br/>persist, then emit"]
  J -->|"Android: WorkManager pass<br/>iOS: 25 s assertion + windowless root"| JS["JS runtime start<br/>+ redux-persist rehydrate"]
  J -->|"app alive"| JS
  JS --> I["ingestPendingNativeEvents<br/>SQLite auto_attendance_events<br/>ON CONFLICT(eventId) DO NOTHING"]
  I -->|"ack after commit"| J
  I --> P["processRow: validate provenance,<br/>registration fingerprint, policy"]
  P --> T["performSessionTransition<br/>(promise-chain lock spans execute)"]
  T --> Q{"submitAutoAttendance"}
  Q -->|"transport + success"| ON["add_log_based_on_employee_field"]
  Q -->|"offline / transient"| DB[("attendance_queue<br/>UNIQUE dedupe")]
  DB --> D["syncPendingAttendance<br/>atomic UPDATE … RETURNING claim<br/>one record per request"]
  D --> V["verifyQueuedAttendance<br/>(uncertain outcomes only)"]
```

Manual punches take the same `performSessionTransition` path, but they are online-only and never queued ([AttendanceQueueService.js:438](services/offline/AttendanceQueueService.js#L438), [:975](services/offline/AttendanceQueueService.js#L975)).

### 2.3 Persistence inventory

| Store | Holds | Owner |
|---|---|---|
| AsyncStorage | Provisioning, tokens, session state (`attendanceSessionState`), session owner, server clock offset, legacy mirrors | JS |
| AsyncStorage `root` | Persisted Redux: small flags and IDs. The largest value is the office GeoJSON string in `employeeLocationPolicy.geometryKey` ([services/employeeAutoAttendancePolicy.js:38-40](services/employeeAutoAttendancePolicy.js#L38-L40)) | JS |
| SQLite `claudion-attendance.db` | `attendance_queue` and `auto_attendance_events`, WAL, one connection per process ([AttendanceDatabase.js:378-386](services/offline/AttendanceDatabase.js#L378-L386)) | JS via expo-sqlite |
| Android SharedPreferences `expo_auto_attendance` | Journal as a single JSON string `event_journal_v1`, written with `commit()` | Kotlin |
| iOS `ApplicationSupport/ExpoAutoAttendance/pending-events.json` | Journal plus registration state, written `.atomic` with `completeFileProtectionUntilFirstUserAuthentication`, then fsync | Swift |

### 2.4 Cryptographic and security-sensitive code

- **The app implements no cryptography of its own.**
- `expo-crypto` supplies `getRandomValues`, installed behind a capability probe ([utils/mobileAuthCrypto.js](utils/mobileAuthCrypto.js)). The auth SDK draws random bytes from it for managed passwords.
- Crashlytics hashes the employee ID with native SHA-256 (`digestStringAsync`).
- `@erpgulf/server-lookup` decodes the company-code lookup token in JS: an RC4-style keystream XOR plus an FNV-1a checksum over at most 16 KB, once per lookup ([node_modules/@erpgulf/server-lookup/dist/index.js:120-190](node_modules/@erpgulf/server-lookup/dist/index.js)). See §11.7.

---

## 3. Existing Performance Bottlenecks

### 3.1 What has actually been measured

| Item | Result | Source |
|---|---|---|
| iOS journal store, host (macOS, `swiftc -O`, unchanged production `GeofenceStore.swift`) | 100 retained captures: 1.58 ms mean append, 2.24 ms acknowledge. 500 retained: 3.36 ms mean append, 6.35 ms acknowledge, 174 KB file | [M] [docs/production-audit-2026-11-04/geofencing.md](docs/production-audit-2026-11-04/geofencing.md) "RES-JOURNAL" |
| Hermes bytecode bundle | Android 7,601,798 B; iOS 7,583,508 B | [M] [docs/production-audit-2026-11-04/performance.md](docs/production-audit-2026-11-04/performance.md) |

Both audits state that **no startup, render, DB-latency, heap, CPU, frame or battery measurement has been taken**. Nothing in this repository therefore shows a performance problem that Rust would address.

### 3.2 Source observations

These are ranked by how likely each is to matter on a device. None of them is a CPU-bound problem.

| ID | Location | Observation [S] | Bound by | Would Rust help? | Cheaper fix |
|---|---|---|---|---|---|
| **B1** | [GeofenceStore.kt:132-162, :191-210](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceStore.kt#L132-L162); [GeofenceStore.swift:250-264](modules/expo-auto-attendance/ios/GeofenceStore.swift#L250-L264) | Every journal mutation parses and rewrites the whole journal. Android `appendEvent` builds the journal twice per capture (`:198`, `:202`), so it parses twice. iOS fsyncs on every write. Cost grows with the backlog (§3.1). A realistic backlog is small: entries are acknowledged on the next JS run | Storage I/O | **No.** A Rust port of the same design does the same I/O | Batched `acknowledgeEvents(ids)`, one parse per append; an append-oriented format only if BM2 justifies it |
| **B2** | [AttendanceBackgroundSync.js:29-47](services/offline/AttendanceBackgroundSync.js#L29-L47), [AttendanceSyncWorker.kt:168-169](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/AttendanceSyncWorker.kt#L168-L169), [AttendanceBackgroundSync.swift:9](modules/expo-auto-attendance/ios/AttendanceBackgroundSync.swift#L9) | Every background pass first starts Hermes, loads the ~7.6 MB bytecode bundle and rehydrates the whole persisted Redux tree (polled every 250 ms) before any attendance work. iOS gives 25 s; Android gives 140 s headless inside a 150 s worker. **Unmeasured; probably the largest fixed cost of a background pass** [I] | Runtime start-up | Only by moving delivery out of JS, which needs a second auth/refresh path. Forbidden (§7.3) | Measure (BM1). Narrow what the background pass rehydrates if it dominates |
| **B3** | [fcm.service.js:675-693](services/notifications/fcm.service.js#L675-L693) | `syncUnreadCountFromServer` downloads **every** notification the employee has ever had just to count unread ones. It runs on each foreground FCM message, on notification open and at login. Per the backend reference, `get_notification` has no limit. The response is `JSON.parse`d on the JS thread | Network + payload | **No**; the payload is the problem | Backend unread-count endpoint, or a limit |
| **B4** | [localization/index.js:134-149](localization/index.js#L134-L149) | `formatDate` / `formatTime` / `formatNumber` construct a new `Intl.*Format` on every call. Callers: each `AttendanceHistoryCard` render (2–4 per row, the component is not memoized) and expense search, which rebuilds each claim's search index on every keystroke ([utils/expenseClaims.js:224-270](utils/expenseClaims.js#L224-L270)) | JS CPU (small) | **No.** Moving `Intl` across FFI per call would be slower | Cache formatters by `(locale, options)` |
| **B5** | [attendanceQueueProvenance.js:28-35](services/offline/attendanceQueueProvenance.js#L28-L35), [:65](services/offline/attendanceQueueProvenance.js#L65) | `assertAttendanceQueueScope` does 4 `AsyncStorage.getItem` calls each time it runs. The drain, upload, photo and verification paths call it at every `await` boundary, so several times per row and once per verification page | Native-bridge I/O | **No** | One `multiGet`; still read at request time, as `CLAUDE.md` requires |
| **B6** | [AttendanceQueueRepository.js:157-212](services/offline/AttendanceQueueRepository.js#L157-L212), [:1319](services/offline/AttendanceQueueRepository.js#L1319) | Retention is suspended (`purgeSynced` returns 0), so the table only grows. The claim predicate runs correlated `NOT EXISTS` subqueries, and `json_extract(payload, '$.sourceParentEventId')` cannot use an index. It runs on every claim and on every `hasBackgroundSyncWork` check. Growth is a few rows per employee per day, so it is probably negligible for years [I] | SQLite (native C) | **No.** Rust would run the same SQL | BM3 query plans at 10k/50k rows; if needed, an expression index or a real column |
| **B7** | [AttendanceSyncService.js:64, :680](services/offline/AttendanceSyncService.js#L680); [AttendanceVerification.js:55](services/offline/AttendanceVerification.js#L55) | Requests run one after another: one per row (≤ 50 per run) and verification pages one at a time (≤ 25). **This is deliberate**: FIFO order, one record per request, and halting on the first transient failure | Network | **No** | None. These are correctness constraints |
| B8 | [utils/attendanceLocations.js:77-107](utils/attendanceLocations.js#L77-L107), [utils/locationAccessState.js:15-36](utils/locationAccessState.js#L15-L36), [utils/attendanceHistory.js](utils/attendanceHistory.js), [AttendanceQueueRepository.js:115-127](services/offline/AttendanceQueueRepository.js#L115-L127) | Each of these is microseconds-scale on bounded inputs [I]: <ul><li>geolib Vincenty: ≤ 100 iterations, rounded to 1 m</li><li>haversine: about 20 floating-point operations</li><li>history merge and sort: ≤ 200 + 20n rows, memoized</li><li>`hydrate` JSON parse: ≤ 200 rows</li><li>QR base64 decode: ≤ ~3 KB, once per scan</li><li>1 Hz UI timers that re-render about once per minute</li></ul> | — | **No**; FFI call overhead would exceed the work | None |

No large synchronous work on the JS thread was found. Lists are virtualized or bounded. Image bytes never enter JS. No JS code tracks location continuously. Also, `react-native-base64` is a dead dependency: nothing in the app imports it.

---

## 4. Rust Migration Opportunities

### 4.1 Classification

**A. Strong Rust candidates: none on performance grounds.** None of the prompt's category-A signals is present:
- No CPU-intensive algorithm, large-scale JSON or compression workload exists.
- The validation logic is not complex enough to qualify.
- Cryptography is already native.

**One module qualifies on the shared-logic ground ("reusable business logic shared across platforms")**, conditionally: the native journal core together with the presence and attribution rules (C1–C3 below). On this repository's evidence that makes it a B, not an A.

**B. Potential candidates (correctness and reuse only):**
- C1 native journal core
- C2 presence and access policy
- C3 capture attribution and registration identity

**C. Keep in the existing implementation:** everything else. See §4.3 and §5.

### 4.2 Candidate detail

#### C1: Native geofence event journal core

| Field | Detail |
|---|---|
| Current language | Kotlin + Swift (two implementations) |
| Location | <ul><li>[GeofenceEventJournal.kt](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceEventJournal.kt) (132 lines, already a pure state machine with injected `readState`/`writeState`)</li><li>The journal half of [GeofenceStore.kt:132-244](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceStore.kt#L132)</li><li>[GeofenceStore.swift](modules/expo-auto-attendance/ios/GeofenceStore.swift) (394 lines, mixing state logic with file I/O and registration state)</li></ul> |
| What it does | <ul><li>Assigns `eventId` (UUID) and `sequence`</li><li>Appends crossings and access-loss/recovery events</li><li>Acknowledges only by exact ID</li><li>Migrates the legacy single-slot event</li><li>Keeps one access-loss episode and a recovery barrier</li><li>Never evicts</li></ul> |
| Why Rust might help | One implementation of a durability-critical state machine, tested once and called from both platforms. It runs in OS callbacks (receiver with an 8 s `goAsync` budget, iOS launch before JS), where pure native code is appropriate |
| Expected performance impact | **None to low.** The measured cost is the read-everything / rewrite-everything storage design and fsync, not computation. If Kotlin and Swift keep doing the I/O (the recommended split), performance is unchanged |
| Complexity | **High** for the code size. Needs: <ul><li>byte-compatible reading of two existing on-disk formats</li><li>migration that survives a process kill</li><li>FFI plumbing</li><li>a release on both platforms</li><li>device validation of the receiver and relaunch paths (still an open release gate, GEO-R1)</li></ul> |
| Memory / CPU | Negligible either way. Adds library load time on a cold receiver start (measure in BM8) |
| Risks | Lost or duplicated crossings during migration; panic handling at the boundary; a third toolchain; the divergences in §6.3 must be *decided* before they can be unified |
| Worth it? | **Only if** the SDK extraction proceeds, conformance vectors exist (§12, step 0), and the divergences are confirmed as bugs. Otherwise, no |

#### C2: Presence geometry and location-access policy

| Field | Detail |
|---|---|
| Current language | Kotlin, Swift **and** JavaScript |
| Location | <ul><li>[LocationAccessPolicy.kt:7-36](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/LocationAccessPolicy.kt#L7-L36)</li><li>[LocationAccessRecovery.swift:6-34](modules/expo-auto-attendance/ios/LocationAccessRecovery.swift#L6-L34)</li><li>[utils/locationAccessState.js:15-36](utils/locationAccessState.js#L15-L36)</li><li>JS re-checks native's verdict at [AutoAttendanceEventProcessor.js:149](services/offline/AutoAttendanceEventProcessor.js#L149)</li></ul> |
| What it does | Spherical haversine in metres plus a tri-state result: `inside` if distance + accuracy ≤ radius, `outside` if distance − accuracy > radius, otherwise `uncertain`. It also maps OS authorization to a tri-state with a reason string |
| Why Rust might help | Removes three copies of one rule. The three use different floating-point orderings (§6.4) |
| Expected performance impact | **None.** About 20 floating-point operations, once per recovery fix. Calling Rust *from JS* for this would be slower than the JS it replaces, because the JSI call and argument conversion cost more than the arithmetic |
| Complexity | Low, but only as part of C1's crate. On its own it does not justify a toolchain |
| Risks | Parity is still not guaranteed unless JS also calls the Rust code. `f64::sin`/`cos` use the platform's libm, so results are bitwise identical only if every caller goes through the same compiled code, or through a pure-Rust `libm` |
| Worth it? | Only folded into C1. On its own: **no**. Use shared test vectors instead |

#### C3: Capture attribution and registration identity

| Field | Detail |
|---|---|
| Current language | Kotlin, Swift, JS |
| Location | <ul><li>`GeofenceStore.captureMetadata` ([GeofenceStore.kt:164-189](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceStore.kt#L164-L189))</li><li>Swift capture attribution in [GeofenceManager.swift](modules/expo-auto-attendance/ios/GeofenceManager.swift) (around `:525-570`)</li><li>The same-intent checks in [GeofenceManager.kt:168-174](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceManager.kt#L168-L174) and [GeofenceManager.swift:456-469](modules/expo-auto-attendance/ios/GeofenceManager.swift#L456-L469)</li><li>`createRegistrationId` / `nativeRadiusMatchesRequested` ([utils/autoAttendanceRegistration.js:9-21](utils/autoAttendanceRegistration.js#L9-L21))</li></ul> |
| What it does | Decides whether a callback belongs to the current registration (stale or unknown), whether a re-registration is "the same intent" (keep the generation), and how a radius survives Android's `Float` conversion ([GeofenceManager.kt:167](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceManager.kt#L167)) and iOS's clamp ([GeofenceManager.swift:430](modules/expo-auto-attendance/ios/GeofenceManager.swift#L430)) |
| Why Rust might help | Same as C1. These rules decide whether a crossing becomes attendance or `needs_review` |
| Expected performance impact | None |
| Complexity | Medium. The rules are intertwined with platform storage reads |
| Worth it? | Only together with C1 |

#### C4: Offline queue and synchronization engine

| Field | Detail |
|---|---|
| Current language | JavaScript orchestrating SQL (SQLite, C) |
| Location | [services/offline/](services/offline/): <ul><li>`AttendanceQueueRepository.js` (1,808 lines)</li><li>`AttendanceQueueService.js` (1,171)</li><li>`AttendanceSyncService.js` (816)</li><li>`AutoAttendanceEventProcessor.js` (580)</li></ul> |
| What it does | Admission, deduplication, FIFO claims, pairing, retry ladders, four failure states, verification-before-resend, provenance scoping (§7) |
| Why Rust might help | It is the textbook "offline sync engine" from the prompt's list. In this repository, however, the hard parts are already SQL, and the rest waits on the network |
| Expected performance impact | **None measurable** [I]. See B5–B7 |
| Complexity | **Very high.** <ul><li>46 test files (~758 `it`/`test` cases) encode its contracts in JS</li><li>A Rust engine would need its own HTTP and auth, or a callback into JS for every request</li><li>It would need a second SQLite connection</li></ul> |
| Worth it? | **No (P3).** §7.3 explains why |

### 4.3 Migration matrix

| Module | Current Language | Repository Location | Rust Candidate | Expected Benefit | Complexity | Priority |
|---|---|---|---|---|---|---|
| Native event journal core | Kotlin + Swift | `modules/expo-auto-attendance/android/.../GeofenceEventJournal.kt`, `GeofenceStore.kt`; `ios/GeofenceStore.swift` | Conditional (B) | One implementation of a durability rule; no speed gain | High | **P2** |
| Presence geometry + access policy | Kotlin + Swift + JS | `LocationAccessPolicy.kt`, `LocationAccessRecovery.swift`, `utils/locationAccessState.js` | Only inside the C1 crate | Removes three copies; perf none | Low (inside C1) | **P2** (with C1) |
| Capture attribution / registration identity | Kotlin + Swift + JS | `GeofenceStore.kt:164-189`, `GeofenceManager.kt:168-174`, `GeofenceManager.swift`, `utils/autoAttendanceRegistration.js` | Only inside the C1 crate | Consistency | Medium | **P2** (with C1) |
| Native journal storage design (append / batched ack) | Kotlin + Swift | `GeofenceStore.kt`, `GeofenceStore.swift` | **No**; fix in place | Removes O(backlog) work per mutation | Medium | Non-Rust, gated on BM2 |
| SQLite queue repository | JS + SQL | `services/offline/AttendanceQueueRepository.js`, `AttendanceDatabase.js` | No | None; SQLite already native | Very high | **P3** |
| Sync drain / upload / verification | JS | `services/offline/AttendanceSyncService.js`, `AttendanceVerification.js`, `AttendanceApi.js` | No | None; network-bound | Very high | **P3** |
| Queue admission / submit | JS | `services/offline/AttendanceQueueService.js` | No | None | High | **P3** |
| Auto-attendance event processor | JS | `services/offline/AutoAttendanceEventProcessor.js`, `AutoAttendanceEventRepository.js` | No | None; tied to session lock and SQLite | High | **P3** |
| Session state machine + lock | JS | `utils/attendanceSessionState.js` | No | None; the lock is held across a network call | High | **P3** |
| Error classification | JS | `services/offline/attendanceErrors.js` | No | None; a few regexes per failure | Low | **P3** |
| Manual location gate (geolib) | JS | `utils/attendanceLocations.js`, `services/api/attendance.service.js:242`, `services/offline/offlineAttendanceGate.js` | No | None; FFI costs more than the math | Low | **P3** |
| Server clock / timestamp backdating | JS | `utils/serverClock.js`, `attendance.service.js:91` | No | None | Low | **P3** |
| History merge / grouping | JS | `utils/attendanceHistory.js` | No | None; bounded, memoized | Low | **P3** |
| API client / token refresh | JS | `services/api/apiClient.js` | No | None; and a second refresh path is forbidden | — | **P3** |
| Mobile auth / server lookup / crypto | JS packages + native expo-crypto | `services/api/mobileAuth.service.js`, `utils/mobileAuthCrypto.js`, `@erpgulf/*` | No | None; vendor-owned, run once per sign-in | — | **P3** |
| Redux / persistence / React Query | JS | `redux/`, `hooks/` | No | None | — | **P3** |
| Geofence registration, monitoring, WorkManager, receivers, iOS background runtime | Kotlin + Swift | `GeofenceManager.*`, `*Receiver.kt`, `AttendanceSync*.kt`, `AttendanceBackgroundSync.swift`, `native/ios/` | **Never** | — | — | Stays native |
| UI, hooks, navigation, notifications | JS/JSX | `screens/`, `components/`, `hooks/`, `navigation/`, `services/notifications/` | **Never** | — | — | Stays JS |

---

## 5. Modules That Should Remain Native (and JS)

| Module | Stays in | Reason |
|---|---|---|
| Geofence registration (`GeofencingClient`, `CLCircularRegion`, `NEVER_EXPIRE`, `INITIAL_TRIGGER_ENTER`, 20 s / 30 s timeouts) | Kotlin / Swift | OS API surface; the platform owns delivery |
| Broadcast and boot receivers (`goAsync`, 8 s budget), capture queue executor | Kotlin | Android process lifecycle |
| `AttendanceSyncWorker` / `AttendanceSyncScheduler` (unique work, `APPEND_OR_REPLACE`, never `Result.retry()`, separate retry timer) | Kotlin | WorkManager semantics. Changing them can strand attendance ([docs/android-background-attendance.md](docs/android-background-attendance.md)) |
| `CLLocationManager` delegate, launch subscriber, initial-state retries, 25 s background assertion, windowless runtime | Swift | Core Location and UIKit lifecycle; main-thread ownership |
| Location-access reads, fresh-fix requests (`getCurrentLocation`, `startUpdatingLocation`) | Kotlin / Swift | Permissions and OS location services |
| File protection, `commit()`, atomic write + fsync | Kotlin / Swift | Platform durability primitives. Keep them even if a Rust core is adopted |
| Push registration (RNFirebase), Crashlytics | JS + vendor native | Vendor SDKs |
| UI, hooks, navigation, Redux, React Query | JS | Presentation and orchestration; fixes ship over the air |
| Offline engine, session machine, API client | JS + SQLite | See §7.3 |

---

## 6. Geofencing and Background Execution Assessment

### 6.1 Responsibility map

| Responsibility | Android | iOS | JS | Must stay platform? | Rust-eligible pure logic |
|---|---|---|---|---|---|
| Geofence registration | `GeofenceManager.kt` (serialized main-looper queue, new ID per registration) | `GeofenceManager.swift` (one region, radius clamped to `maximumRegionMonitoringDistance`) | `utils/autoAttendanceRegistration.js` picks the nearest office and builds `registrationId` | Yes | Same-intent and radius-identity rules (C3) |
| Location monitoring | No continuous tracking. One fresh fix for access recovery (`LocationAccessMonitor.kt`, 15 s) | `LocationAccessRequest` (15 s) | No `watchPosition` anywhere | Yes | — |
| Background services | WorkManager worker (150 s), retry timer (30 s → 15 min), boot/package-replaced receiver | Per-wake assertion (25 s), windowless React root | Headless task / iOS task run the same JS pass | Yes | — |
| Event capture and persistence | `GeofenceBroadcastReceiver` → `GeofenceStore.appendEvent` | `GeofenceManager` → `GeofenceStore.appendEvent` | — | I/O yes | **Journal state machine (C1)** |
| Distance calculation | `LocationAccessPolicy.distance` (haversine) | `LocationAccessGeometry.classify` (haversine) | `locationAccessDistance` (haversine); `geolib.getPreciseDistance` (Vincenty) for manual and registration | — | Haversine (C2) |
| Accuracy validation | `presence(distance, accuracy, radius)` | `classify(distance:accuracy:radius:)` | `classifyOfficePresence` | — | C2 |
| Radius validation | `toFloat()` storage + `requestedRadius` rescue (`GeofenceStore.kt:43-73`) | Clamp + `requestedRadius` | `nativeRadiusMatchesRequested` (`Math.fround`) | — | C3 |
| Attendance event generation | — | — | `processRow` → `performSessionTransition` → `submitAutoAttendance` | JS (session lock, SQLite, auth) | No |
| Duplicate prevention | UUID `eventId` | UUID `eventId` | `ON CONFLICT(eventId) DO NOTHING`; queue UNIQUE `(tenantKey, employeeId, timestamp, action)`; unique `sourceEventId`; state-machine refusal; server refuses the same employee + time | JS / SQLite | No |
| Offline processing | — | — | §7 | JS / SQLite | No |

### 6.2 Delivery guarantees today [S]

1. Each crossing is persisted natively **before** it is emitted.
2. JS copies it into SQLite and acknowledges the native copy only **after** commit ([AutoAttendanceEventProcessor.js:104-131](services/offline/AutoAttendanceEventProcessor.js#L104-L131)).
3. Replays are idempotent ([AutoAttendanceEventRepository.js:81](services/offline/AutoAttendanceEventRepository.js#L81)).

So delivery is at-least-once with deduplicated ingestion. Any Rust adoption must preserve this ordering exactly. The safest way is to keep persistence calls in Kotlin and Swift and have Rust compute only the next state (§13).

On Android, the per-instance `@Synchronized` locks on `GeofenceEventJournal` are redundant, because a new instance is created per call. Real serialization comes from the `object GeofenceStore` monitor and the single-thread `GeofenceCaptureQueue`. This is correct today, but it is the kind of implicit invariant a port must not lose.

### 6.3 Verified Kotlin ↔ Swift differences

| Rule | Kotlin | Swift | Assessment |
|---|---|---|---|
| Access-loss deduplication | Skips if **any** episode exists ([GeofenceEventJournal.kt:87](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceEventJournal.kt#L87)) | Skips only an episode with the **same registration generation** ([GeofenceStore.swift:306](modules/expo-auto-attendance/ios/GeofenceStore.swift#L306)) | **Behavioural divergence.** It can produce a different number of loss events after re-registration. Needs a decision |
| Loss-reason priority when several are lost | services → foreground → **precise → background** ([LocationAccessPolicy.kt:8](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/LocationAccessPolicy.kt#L8)) | services → foreground → **background → precise** ([GeofenceManager.swift:259-277](modules/expo-auto-attendance/ios/GeofenceManager.swift#L259-L277)), which follows the shape of iOS's authorization API | **Behavioural divergence** in the reported reason only. Low impact; decide whether the reason must match |
| Initial ENTER after recovery | `recoveryBarrier` / `suppressInitialEnter` | `lastAccessRecovery` + `initialPresence` + 60 s cooldown | Different mechanisms. Equivalence is **unverified** |
| Same-intent check includes `geotagging` | Yes ([GeofenceManager.kt:174](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceManager.kt#L174)) | No ([GeofenceManager.swift:458-466](modules/expo-auto-attendance/ios/GeofenceManager.swift#L458-L466)) | **No behavioural effect.** `registrationId` already encodes `geotagging` ([autoAttendanceRegistration.js:9-10](utils/autoAttendanceRegistration.js#L9-L10)) |
| Capture-issue values | `stale-registration` | adds `unknown-registration` ([GeofenceManager.swift:553](modules/expo-auto-attendance/ios/GeofenceManager.swift#L553)) | JS treats any `captureIssue` as invalid, so the outcome is the same |

These differences are the strongest argument for a single implementation. They are an equally strong argument for **shared conformance vectors first**: vectors would expose these differences without any new toolchain.

### 6.4 Floating-point parity of the presence rule

The three haversine implementations use different operation orders:

| | Degrees to radians | Squaring | Clamp |
|---|---|---|---|
| JS | `value * Math.PI / 180` | `** 2` | `max(0, angle)` |
| Kotlin | `Math.toRadians` | `x * x` | `coerceIn(0, 1)` |
| Swift | `x * (Double.pi / 180)` | `pow(_, 2)` | `max(0, min(1, a))` |

Results can differ in the last few units of precision (nanometres) [I]. JS re-classifies native's recovery verdict and treats a mismatch as `invalid-native-event`, which routes to `needs_review`, never to a lost punch ([AutoAttendanceEventProcessor.js:149](services/offline/AutoAttendanceEventProcessor.js#L149)). With real GPS accuracy values the probability is negligible.

Rust would remove this only if **every** caller, JS included, called the same compiled function. That means adding a JSI module for about 20 floating-point operations. Cheaper alternatives:
- shared golden vectors, including boundary cases;
- a tolerance band in the JS re-check.

### 6.5 Manual and automatic distance semantics differ by design

- **Manual check-in** uses ellipsoidal Vincenty rounded to whole metres, with no accuracy margin ([attendanceLocations.js:89-103](utils/attendanceLocations.js#L89-L103)).
- **Automatic recovery** uses a spherical haversine with an accuracy margin.

This is a product rule, not a performance issue. A shared Rust geometry crate would not settle it; the decision belongs to product.

### 6.6 What may move to Rust, and what may not

| May move (pure, deterministic, no OS calls) | Must stay Kotlin / Swift |
|---|---|
| Journal state transitions: append, acknowledge, legacy migration, loss episode, recovery validation | Every OS API: registration, callbacks, permission reads, fixes, WorkManager, assertions, receivers |
| Haversine + accuracy tri-state | Storage I/O, commit/fsync, file protection, SharedPreferences |
| Same-intent and attribution predicates | Threading: the main-looper queue, capture executor, main-thread Core Location |
| Radius identity checks | Timeouts and budgets (8 s, 20/30 s, 25 s, 150 s) |

---

## 7. Offline Synchronization Assessment

### 7.1 Where each guarantee lives

| Guarantee | Mechanism | Location |
|---|---|---|
| One row per punch | UNIQUE index `(IFNULL(tenantKey,''), employeeId, timestamp, action)` + `ON CONFLICT DO NOTHING` | [AttendanceDatabase.js](services/offline/AttendanceDatabase.js) `CREATE_DEDUPE_INDEX`; [AttendanceQueueRepository.js:215](services/offline/AttendanceQueueRepository.js#L215) |
| One row per native event | Partial UNIQUE `(tenantKey, employeeId, sourceEventId)` | `MIGRATE_V5` |
| FIFO + dependency holds + check-in/check-out pairing | `OLDER_DEPENDENCY_SQL` / `CLAIM_DEPENDENCIES_SQL` inside one `UPDATE … RETURNING` | [AttendanceQueueRepository.js:157-212, :740-770](services/offline/AttendanceQueueRepository.js#L740-L770) |
| No double claim | Single-statement claim + lease (`claimOwner`, `claimExpiresAt`, 120 s) | same |
| Duplicate counts as success; resend only after history shows absence and 10 minutes have passed | `mayResend`, `RESEND_AFTER_MS` | [AttendanceSyncService.js:156-176](services/offline/AttendanceSyncService.js#L156-L176) |
| Unknown failure → `blocked`, never `rejected` | Positive message matching only | [attendanceErrors.js:164-225](services/offline/attendanceErrors.js#L164) |
| Session integrity | Promise-chain mutex held across `execute` | [attendanceSessionState.js:203-210, :321-401](utils/attendanceSessionState.js#L321-L401) |
| Tenant/employee isolation | Scope re-read at every `await` boundary | [attendanceQueueProvenance.js:65-81](services/offline/attendanceQueueProvenance.js#L65-L81) |
| Crash-safe migrations | One transaction per version step, `PRAGMA user_version` | [AttendanceDatabase.js](services/offline/AttendanceDatabase.js) `migrate` |

### 7.2 Performance character

- Idle cost: a foreground heartbeat every 60 s, which is one indexed `SELECT 1 … LIMIT 1` when nothing is due ([AttendanceQueueRepository.js:1723-1745](services/offline/AttendanceQueueRepository.js#L1723-L1745)).
- Active cost: one network round trip per row, plus B5's AsyncStorage reads.
- CPU: JSON parsing of a handful of small rows.

The engine is network-bound by design.

### 7.3 Why moving it to Rust is P3

1. **The logic is already native.** The ordering, pairing and deduplication rules are SQL executed by SQLite. A Rust engine would run the same SQL through `rusqlite` and gain nothing.
2. **A second connection changes concurrency behaviour.** Today there is one expo-sqlite connection per process. No `busy_timeout` is set ([AttendanceDatabase.js:381-386](services/offline/AttendanceDatabase.js#L381-L386)), because nothing contends. A second (Rust) connection writing to the same WAL database would introduce `SQLITE_BUSY` on concurrent writes in a payroll path.
3. **Delivery needs authentication.** Uploads need the bearer token and the shared 401 refresh in `apiClient`. A native engine would either duplicate refresh, which `CLAUDE.md` forbids ("never add a second refresh path"), or call back into JS for every request, which removes any reason to be native.
4. **No performance gain is available.** See B7.
5. **The contracts are encoded in JS tests.** 46 suites (~758 cases), including WASM-SQLite integration tests, pin behaviour that took several schema versions and forensic audits to get right ([docs/attendance-sync-forensic-audit.md](docs/attendance-sync-forensic-audit.md)).
6. **Every fix would need a store release.** This subsystem changes often: there are uncommitted changes to its resend rule in the working tree as of this audit. In JS a fix ships as an OTA update within the runtime version; in native code each fix becomes a store release on two platforms.

### 7.4 Improvements that are worth doing (non-Rust)

- **B5:** collapse the scope reads into one `multiGet`.
- **B6:** before retention is reinstated, check query plans at large row counts (BM3), and design an archive policy. The code already notes that retention needs a separately reviewed archive policy ([AttendanceQueueRepository.js:1314-1319](services/offline/AttendanceQueueRepository.js#L1314-L1319)).

---

## 8. Rust Integration Architecture Comparison

| Approach | Call performance | Integration complexity | Maintenance | Expo compatibility | New Architecture | Build requirements | Debugging | Production readiness |
|---|---|---|---|---|---|---|---|---|
| **Rust lib + hand-written C FFI** (JNI from Kotlin, C interop from Swift) | Best | High: manual JNI/C glue, manual memory ownership across the boundary | High; every signature change touched three times | Works inside the local Expo module | Unaffected (not JS-facing) | cargo-ndk, Rust iOS targets, xcframework | Hard: mixed-language stack traces | Mature primitives; risk lives in your glue |
| **UniFFI → Kotlin + Swift bindings**, called from the existing Expo module | Good. Kotlin bindings load the library through JNA, which adds per-call overhead; irrelevant at a few calls per crossing | Medium: generated bindings, `Result` → exceptions | Medium: regenerate on interface change | **Fits the current architecture**; the JS API is unchanged | Unaffected (not JS-facing) | Same as above, plus JNA dependency and R8 keep rules | Medium | UniFFI's Kotlin/Swift backends are its longest-established targets |
| **Rust + JSI** (C++ `HostObject` wrapping a C ABI) | Best JS-facing latency | Very high: C++ bridge code, both platforms' CMake/podspec | High | Possible, but outside the Expo Modules API | Native fit | NDK + CMake, C++ in the podspec | Hard | Proven pattern, mostly hand-built |
| **TurboModule (codegen) wrapping Rust** | Good | High: codegen spec + C++/ObjC++/JNI layers + Rust | High | Autolinked, but the project chose Expo Modules for this feature ([03-NATIVE_REQUIREMENTS.md:242-243](docs/auto-attendance-sdk/03-NATIVE_REQUIREMENTS.md)) | Native fit | Codegen + C++ toolchain | Hard | Mature |
| **uniffi-bindgen-react-native** (generates TS + C++ JSI TurboModule) | Good | Medium for a new library. Scaffolding assumes `create-react-native-library` / builder-bob; I found no documented Expo-module path | Medium; pre-1.0 (0.31.0-x), and the maintainers plan to rename it to `uniffi-bindgen-javascript` | Unverified | Yes (JSI) | Rust + C++ + codegen | Medium–hard | Pre-1.0; churn risk |
| **Expo config plugin** (supporting role only) | — | Needed only if linking must edit the generated native projects | Low | Yes | — | — | — | Not needed if artifacts are vendored inside `modules/expo-auto-attendance` |

### Recommendation, if Rust is ever adopted

Use **UniFFI-generated Kotlin and Swift bindings, consumed by the existing `modules/expo-auto-attendance` Kotlin/Swift code. Do not expose Rust to JavaScript.** Reasons:

- The only qualifying logic (C1–C3) runs in native callbacks, often before or without a JS runtime. A JS-facing binding would serve nobody.
- The JS bridge surface (`requireOptionalNativeModule`, capability probes in [modules/expo-auto-attendance/index.js](modules/expo-auto-attendance/index.js)) stays byte-for-byte the same. An OTA to an older binary therefore cannot hit a missing Rust symbol. My saved notes from earlier work here say that a `try/catch` around a lazy `require` does **not** stop Metro reporting a fatal error after startup, so keeping Rust off the JS surface avoids that whole class of crash.
- It needs no C++ layer, no new autolinking path and no config plugin. Ship prebuilt `.so` files in the module's `src/main/jniLibs/<abi>/` and an `.xcframework` via the module podspec's `vendored_frameworks`.
- JS-facing Rust (JSI or uniffi-bindgen-react-native) should be reconsidered only if a JS-side workload ever shows a measured CPU problem. None does today.

**Bridge overhead:** for every JS-side function in this repository, the cost of crossing into native code (call dispatch, argument conversion and string/object marshalling) is larger than the work itself (§3.2 B8) [I]. Moving such code to Rust would make it slower.

---

## 9. Android and iOS Compatibility

### Android

| Item | Value | Implication for Rust |
|---|---|---|
| minSdk / target / compile | 24 / 36 / 36 (RN version catalog) | Build Rust targets for API 24 |
| NDK | 27.1.12297006 (RN catalog) | Pin the same NDK for cargo-ndk |
| ABIs | 4 (`reactNativeArchitectures` in the generated `android/gradle.properties`) | Build `aarch64`, `armv7`, `i686` and `x86_64` Android targets |
| 16 KB page size | Google Play requires 16 KB page support for apps targeting Android 15+ | Link Rust `.so` files with 16 KB max page size and verify ELF alignment on every build |
| `android/` gitignored, prebuilt by EAS | — | All configuration must live in `modules/expo-auto-attendance/android/` (gradle, `jniLibs`), never in `android/` |
| Release minification | — | Keep rules for JNA and the generated bindings. Verify on a minified release build, not a debug one |
| Receiver budget | `goAsync`, 8 s ([GeofenceBroadcastReceiver.kt:111](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceBroadcastReceiver.kt#L111)) | Library load happens on first use in a cold process, inside this budget. Measure it (BM8) |

### iOS

| Item | Value | Implication for Rust |
|---|---|---|
| Deployment target | 16.4 | Set `IPHONEOS_DEPLOYMENT_TARGET` for cargo builds |
| Linking | `ios.useFrameworks: static`; module podspec is a `static_framework` | A static `.xcframework` via `vendored_frameworks` fits |
| Targets | Device arm64 + simulator arm64 (+ x86_64 only if Intel simulators matter) | Three slices at most |
| `ios/` committed | — | `pod install` and commit `Podfile.lock` |
| File protection + fsync | `.completeFileProtectionUntilFirstUserAuthentication` ([GeofenceStore.swift:257-263](modules/expo-auto-attendance/ios/GeofenceStore.swift#L257-L263)) | Keep all file I/O in Swift so region wakes before first unlock behave exactly as today |
| Threading | Core Location on the main thread; `NSRecursiveLock` around the store | Rust calls must be synchronous, short and thread-agnostic |

### Release and OTA

- A native library requires **new store binaries on both platforms** and a runtime-version bump in `app.json` **and** `ios/ClaudionCheckin/Supporting/Expo.plist`; `app.json`'s `runtimeVersion` is ignored on iOS ([docs/architecture/releases-and-versioning.md](docs/architecture/releases-and-versioning.md)).
- The recommended native-only design changes no JS API, so it adds no new OTA crash risk.
- Expo Go is irrelevant; the app already ships development and production builds.
- **EAS / CI:** do not assume EAS build images contain a Rust toolchain. Build the artifacts reproducibly with a pinned toolchain in CI and vendor or download them before the native build. The repository has no CI workflow today ([AGENTS.md](AGENTS.md)), so adopting Rust also means creating and owning one.
- **Binary size:** measure the per-ABI size increase. Rust's standard library adds size that the current pure-Kotlin/Swift module does not have.

---

## 10. Performance Benchmarking Recommendations

Use release builds on the **slowest supported Android device** and the **oldest supported iPhone** (iOS 16.4+), with ≥ 30 runs per scenario, reporting p50 and p95. Use identical data and network conditions before and after any change. Record a baseline **before** any migration. Each benchmark has a decision threshold so the result triggers a decision rather than an opinion.

| ID | Benchmark | Method | Act if… | Likely action |
|---|---|---|---|---|
| **BM1** | Background wake breakdown | Timestamp each stage: OS callback → journal persisted → JS runtime ready → Redux rehydrated → SQLite ingest committed → request dispatched → pass complete. Use the native diagnostics rings ([AttendanceSyncDiagnostics.kt](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/AttendanceSyncDiagnostics.kt), [AttendanceBackgroundSync.swift](modules/expo-auto-attendance/ios/AttendanceBackgroundSync.swift)) plus `performance.now()` marks. Run cold and warm, Android worker and iOS windowless root | Runtime start + rehydrate > 50% of the iOS 25 s budget at p95 | Narrow the background rehydrate. Not Rust |
| **BM2** | Native journal on device | Extend [native-tests/ios/GeofenceJournalWorkload.swift](native-tests/ios/GeofenceJournalWorkload.swift) and [GeofenceJournalHarness.kt](modules/expo-auto-attendance/android/journal-tests/GeofenceJournalHarness.kt) to run on device with real SharedPreferences and the real file protection class. Backlogs of 0/1/5/20/100/500. Measure append, acknowledge and reopen | Append p95 > 100 ms at a realistic backlog, or > 1 s at 100 | Batched acknowledge / single parse in Kotlin and Swift |
| **BM3** | SQLite query plans and latency at scale | Seed 1k/10k/50k rows across several employees and tenants. Run `EXPLAIN QUERY PLAN` and time `claimNextPending`, `hasBackgroundSyncWork`, `listForHistory` and `countByStatus` on device | Any claim > 20 ms p95 at 10k rows, or a full scan where an index exists | SQL change (expression index / column). Not Rust |
| **BM4** | JS-thread profile | Hermes sampling profiler / React Native DevTools on Attendance History (200 queued rows + 10 server pages) and on expense search with 100 claims while typing | Frames over 16 ms attributable to JS | Formatter cache (B4), `React.memo` on the history card |
| **BM5** | Unread-count sync | Payload bytes and `JSON.parse` time with a real long-tenured employee's notifications | Payload > 100 KB or parse > 16 ms | Backend count endpoint (B3) |
| **BM6** | Bridge calls per drained row | Count AsyncStorage and SQLite calls per row with a counting mock (deterministic), then time on device | More than ~10 storage calls per row | `multiGet` (B5) |
| **BM7** | Cold start | Release-build time to first useful screen; redux-persist rehydrate duration and `root` key size | Regression vs baseline | Not Rust |
| **BM8** | Only if a Rust prototype exists | FFI micro-benchmark of journal append (Kotlin/Swift vs Rust core); library load time in a cold receiver process; per-ABI size increase | Load time is a meaningful fraction of the 8 s receiver budget | Abandon or lazy-load |

Do not use Jest timings, simulator timings or the host-only RES-JOURNAL numbers as device evidence.

---

## 11. Security and Reliability Considerations

### 11.1 Memory safety
All current code is in memory-safe managed languages (JS, Kotlin, Swift). **Adding Rust does not improve memory safety here. It adds an FFI boundary**, which is generated `unsafe` code plus library loading, where none exists today. Rust's safety benefit applies when it replaces C or C++, which this repository does not have.

### 11.2 Thread safety
Rust's `Send`/`Sync` guarantees would make the journal's locking explicit, which is a real but modest benefit given the implicit Android invariant in §6.2. The recommended pure core holds no state and starts no threads, so locking stays with the platform shell, where it is today. Do not add an async runtime (for example tokio) to code running inside receivers and background assertions.

### 11.3 Race conditions
- The session lock is a single-runtime promise chain ([attendanceSessionState.js:203](utils/attendanceSessionState.js#L203)). This is correct because the Android headless task uses the shared `ReactHost` and iOS runs one JS runtime.
- Database claims are also leased and atomic, so they are safe across runtimes.
- Rust changes none of this. Moving the claim logic out of SQLite would weaken it.

### 11.4 Offline consistency and duplicate attendance events
There are six independent layers of protection (§6.1, "Duplicate prevention"). The biggest risk to them is migration itself: a format or ordering change in the journal or queue could lose or replay crossings. Any C1 work must:
- read the existing formats;
- migrate in a way that survives a process kill;
- keep "persist, then emit" and "acknowledge only after commit";
- run in shadow mode before taking authority (§12).

### 11.5 Database transaction safety
- Migrations are one transaction per version, with a rollback on failure ([AttendanceDatabase.js:388-394](services/offline/AttendanceDatabase.js#L388-L394)).
- A second connection would need `busy_timeout` and retry handling on both sides (§7.3). That is a behaviour change in a payroll path for no gain.

### 11.6 Error propagation, panics, cancellation and native resources
- **Errors:** UniFFI maps Rust `Result` errors to Kotlin/Swift exceptions. The existing contract is "a failed write throws and never returns an event", and it must hold across the boundary.
- **Panics:** use `panic = "unwind"` (never `abort`) so a bug surfaces as a catchable exception instead of killing the process mid-capture inside a receiver.
- **Cancellation:** the pure core needs no cancellation. Budgets (8 s, 25 s, 150 s) stay enforced by the platform code. Calls must be bounded and synchronous.
- **Native resources:** no handles, files or sockets live in Rust under the recommended split.

### 11.7 Cryptography
- The app owns no cryptographic implementation. CSPRNG and SHA-256 come from `expo-crypto`. **Do not replace them.**
- `@erpgulf/server-lookup` decodes lookup tokens with an RC4-style keystream and a non-cryptographic checksum, keyed by `EXPO_PUBLIC_SERVER_LOOKUP_SECRET`, which is inlined into the shipped JS bundle.
  - Compiling this into a Rust binary would **not** make the secret secret. Native binaries are routinely reverse-engineered.
  - If the confidentiality of lookup tokens matters, that is a protocol decision for the package and backend owners, independent of Rust.

### 11.8 Logging and privacy
Any Rust code must follow the existing rule: never log tokens, passwords, OTPs, raw payloads or employee location data. The native diagnostics rings already filter with an allowlist. Rust logging must route through them, not through its own logger.

---

## 12. Ranked Migration Roadmap

### P0: High-impact, low-risk Rust opportunities
**None.** No Rust change in this repository is both high-impact and low-risk.

The following **non-Rust prerequisites** are low-risk and should be done regardless, because each either fixes a measured or observed cost or produces the evidence that any future Rust decision depends on:

1. **Conformance vectors.** Create a shared JSON vector set for the presence rule (boundary cases included) and the journal transitions. Run it in Jest, the Kotlin JVM harness and the Swift harness. The current Swift harness does not test `GeofenceStore` at all.
2. **Decide the two behavioural divergences** in §6.3 and record the decisions.
3. **Establish baselines** BM1–BM7.
4. **Cheap fixes:**
   - B4: formatter cache
   - B5: `multiGet`
   - B3: backend unread count, raised with backend owners
   - B1: single parse in Android `appendEvent` and batched acknowledge, if BM2 shows growth
   - remove the unused `react-native-base64` dependency

### P1: High-impact Rust opportunities requiring moderate effort
**None.** No candidate is high-impact on performance. The shared-logic benefit of C1–C3 is real but moderate, and it carries high migration risk.

### P2: Potential improvements requiring benchmarking or conditions

| Item | Why P2 | Gate conditions (all required) |
|---|---|---|
| **R1 = C1 + C2 + C3: one `attendance-core` crate** (journal transitions, presence, attribution predicates) consumed by the existing Expo module via UniFFI Kotlin/Swift bindings | Removes duplicated, already-diverging durability logic. No speed gain. High migration risk | <ol><li>SDK extraction approved</li><li>P0 vectors exist and pass on both platforms</li><li>Divergences decided</li><li>The team accepts owning a Rust toolchain and CI</li><li>BM8 prototype shows acceptable load time and size</li></ol> |

These are one crate and one integration, not three projects.

**If R1 is triggered, phase it:**
1. Write the spec and vectors (done in P0).
2. Build the crate, passing the same vectors.
3. **Shadow mode:** Kotlin/Swift stay authoritative. Each journal transition is also computed by Rust, and mismatches go to the debug diagnostics ring.
4. Hand authority to Rust per platform in a new binary, keeping the on-disk format and the platform I/O.
5. Delete the duplicated Kotlin/Swift logic after a full release cycle with no shadow mismatches.

### P3: Not worth migrating to Rust
- the offline queue repository and sync engine (§7.3)
- the event processor
- the session state machine
- error classification
- verification matching
- geolib and the manual gate
- the server clock
- history merge
- the API client and refresh
- mobile auth, server lookup and crypto
- Redux, persistence and React Query
- all UI, hooks and navigation
- every OS integration (§5)

Each is either I/O- or network-bound, already native (SQLite, OS), too small for FFI to pay off, vendor-owned, or bound by a project rule (single refresh path, OTA-deliverable fixes).

---

## 13. Recommended Rust Project Structure

This applies only if R1 is triggered.

```text
rust/
  Cargo.toml                      # workspace; pinned toolchain via rust-toolchain.toml
  rust-toolchain.toml
  crates/
    attendance-core/              # pure logic: no I/O, threads, clock or RNG
      src/lib.rs
      src/journal.rs              # State + Command -> (State, Effects); versioned
      src/presence.rs             # haversine + accuracy tri-state (+ access reason policy)
      src/attribution.rs          # same-intent, stale/unknown capture, radius identity
      tests/conformance.rs        # runs ../../conformance/vectors/*.json
    attendance-ffi/               # #[uniffi::export] surface only; maps errors; panic=unwind
      src/lib.rs
  conformance/
    vectors/presence.json         # shared with Jest, Kotlin harness, Swift harness
    vectors/journal.json
  scripts/
    build-android.sh              # cargo-ndk, 4 ABIs, NDK 27.1, 16 KB page alignment check
    build-ios.sh                  # device + simulator slices -> AttendanceCore.xcframework
    generate-bindings.sh          # uniffi-bindgen -> Kotlin + Swift sources

modules/expo-auto-attendance/
  android/src/main/jniLibs/<abi>/libattendance_ffi.so     # CI artifact, not hand-built
  android/src/main/java/expo/modules/autoattendance/generated/  # UniFFI Kotlin
  ios/Frameworks/AttendanceCore.xcframework               # vendored via podspec
  ios/Generated/                                          # UniFFI Swift
```

**Design rules:**
- **Functional core, platform shell.** Rust receives the current state (decoded from the existing JSON) and a command, and returns the next state plus effects (persist, emit, schedule). Kotlin and Swift keep `commit()`, atomic write + fsync, file protection, locks and OS calls. `GeofenceEventJournal.kt` already has this shape (injected `readState`/`writeState`).
- **Inject time, UUIDs and randomness**, so the vectors are deterministic.
- **Read the existing formats unchanged:** `event_journal_v1` (Android SharedPreferences) and `pending-events.json` (iOS, `sortedKeys`). Any format change gets a new `version` with dual-read.
- **Configure release builds** with `panic = "unwind"`, `lto = true` and `opt-level = "s"`, and measure binary size per ABI.
- **Keep the JS module API unchanged.**

---

## 14. Final Engineering Recommendation

**Do not migrate any module to Rust today.**

The application is I/O-, network- and OS-bound. Its algorithmically interesting parts already run in native engines (SQLite, Play Services, Core Location). Its JS hot paths are bounded and small. Its own performance audits found no CPU or memory problem and took no device measurements.

Introducing Rust would add a toolchain, an FFI boundary, store-release coupling and CI ownership, for no measurable user-facing gain. The performance items this audit did find are cheaper and safer to fix in place: the journal rewrite pattern, the unbounded notification download, formatter construction, and scope-read chatter.

The single place where Rust has a genuine engineering argument is **shared native business logic**: the geofence journal and its presence and attribution rules, duplicated in Kotlin and Swift with verified divergences. Even there, the first move is conformance vectors and divergence decisions, which deliver most of the correctness benefit with no new toolchain. Revisit Rust (as R1, via UniFFI Kotlin/Swift bindings inside the existing Expo module, never JS-facing) only when the SDK extraction is approved and those prerequisites are in place.

### "If this were your production React Native application, which exact 3–5 modules would you migrate to Rust first, and which modules would you deliberately leave untouched?"

**Migrate first.** Only once the gate conditions in §12 P2 are met, and as one crate. Without those conditions, the answer is **none**.

1. **The native event journal state machine**: [GeofenceEventJournal.kt](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceEventJournal.kt) and the journal logic in [GeofenceStore.kt:132-244](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/GeofenceStore.kt#L132) / [GeofenceStore.swift](modules/expo-auto-attendance/ios/GeofenceStore.swift). Rust computes transitions; Kotlin and Swift keep the storage I/O. Chosen because it is durability-critical, duplicated, already diverging, and runs without JS.
2. **Presence geometry and access policy**: [LocationAccessPolicy.kt](modules/expo-auto-attendance/android/src/main/java/expo/modules/autoattendance/LocationAccessPolicy.kt) and [LocationAccessRecovery.swift](modules/expo-auto-attendance/ios/LocationAccessRecovery.swift). It is tiny, but it belongs with the journal because recovery validation depends on it.
3. **Capture attribution and registration-identity predicates**: `GeofenceStore.captureMetadata`, the same-intent checks in both `GeofenceManager`s, and the radius-identity rules. They decide whether a crossing becomes attendance or review, and they belong with the journal.

I would stop at three. There is no fourth or fifth module with a credible case; the offline engine is the obvious-looking candidate and §7.3 explains why it is the wrong one.

**Deliberately leave untouched:**
- the SQLite queue and sync engine (`services/offline/AttendanceQueueRepository.js`, `AttendanceSyncService.js`, `AttendanceQueueService.js`, `AttendanceVerification.js`)
- the event processor (`AutoAttendanceEventProcessor.js`)
- the session state machine (`utils/attendanceSessionState.js`)
- `services/api/apiClient.js` and token refresh
- mobile auth, server lookup and `expo-crypto`
- `utils/attendanceLocations.js` / geolib and the manual gate
- `attendanceErrors.js`, `serverClock.js` and history merge
- Redux, persistence and React Query
- all UI, hooks and navigation
- every OS integration: `GeofenceManager.*`, the receivers, `AttendanceSyncWorker`/`Scheduler`, `AttendanceBackgroundSync.swift`, `native/ios/AttendanceBackgroundRuntime.swift`

---

### External references

- [React Native 0.82: A New Era](https://reactnative.dev/blog/2025/10/08/react-native-0.82): New Architecture only from 0.82.
- [Expo: New Architecture guide](https://docs.expo.dev/guides/new-architecture)
- [Mozilla Hacks: Introducing UniFFI for React Native](https://hacks.mozilla.org/2024/12/introducing-uniffi-for-react-native-rust-powered-turbo-modules/)
- [uniffi-bindgen-react-native documentation](https://jhugman.github.io/uniffi-bindgen-react-native/print.html) and [release 0.31.0-4](https://newreleases.io/project/github/jhugman/uniffi-bindgen-react-native/release/0.31.0-4): scaffolding, WASM target, planned rename.
