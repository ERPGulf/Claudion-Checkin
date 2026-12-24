# Building a 2.0 screen

Read this, then `CLAUDE.md` and `AGENTS.md`. Their rules on attendance, sign-in, offline punches and privacy win over everything here.

## Where things are

| Path | What |
| --- | --- |
| `docs/claudion-2/ref/en-light/<CODE>.png`, `ref/ar-dark/<CODE>.png` | The design, 393 pt wide. The source of truth for layout and wording, except where rule 14 differs (the pictures predate it) |
| `docs/claudion-2/ar-reference.json` | English → Arabic for the design's text. Use this wording |
| `docs/claudion-2/COMPONENT_SPECS.md` | Sizes of parts the kit does not have. `grep` the part you need. Exported from Figma before rule 14: ignore its Glow effect, boxed row icons, Bold titles and greeting |
| `docs/claudion-2/FLOWS.md` | What each button opens |
| `v2/ui` | Shared components. Read the source once; it is short |
| `v2/theme` | `useTheme()` gives `c` (colours), plus `SPACE`, `RADIUS`, `SIZE`, `shadow` |
| `v2/strings` | `useT()` gives `t`, `isRTL`, `language` |
| `v2/format.js` | Dates, times and durations in both languages |
| `v2/modules/<module>/` | Your module |
| `v2/modules/simple/` | The second design, for people who do not read easily: [SIMPLE.md](SIMPLE.md) |

## Files of a module

```
v2/modules/<module>/
  index.js       export const routes = [{ name, component }]; export const tabs = [{ name, label, icon, component }]
  gallery.jsx    export default { B1: <Frame …><TodayView … /></Frame>, … }   one entry per design code
  sample.js      made-up data for gallery and test builds (if the module needs it)
  *.jsx          screens
```

Split each screen in two:

- **View**: props in, pixels out. No hooks that touch Redux, navigation, network or storage. The gallery renders this.
- **Screen**: the default export used by the route. Calls the existing hooks, maps their values to View props, handles navigation.

Several design codes are usually one View in different states. Do not write a file per code.

## Rules

1. **Own only your files:** `v2/modules/<module>/`, `v2/strings/<module>.{ar,en}.json`, `docs/claudion-2/progress/<module>.json`, `docs/claudion-2/api/<module>.md`, and new tests named `__tests__/v2<Module>*.test.jsx`. Other agents are working at the same time. Do not edit `v2/ui`, `v2/theme`, `v2/navigation`, `v2/gallery`, `common.*.json`, `App.js`, `package.json` or another module. If the kit is missing something, build it in your folder and say so in your report. If the kit has a bug, report it.
2. **Reuse the logic.** The hooks in `hooks/` already talk to the server, the queue and storage. Never copy, re-implement or "improve" punch, queue, sign-in or permission logic. If the logic is trapped inside a 1.x screen, move it unchanged into a new hook in `hooks/`, make the 1.x screen use that hook, and keep every existing test passing.
3. **Honest data.** If the app cannot get a value today, take it from `sample.js` only when `SAMPLE_DATA` (`v2/flags.js`) is true (Home's cards: `useSample()`, which a development test role also turns on); otherwise hide that part. Never show an invented number in a release. Describe what the server must send in `docs/claudion-2/api/<module>.md`: purpose, suggested method name, fields in, fields out, which screens need it.
4. **Keep route names.** Existing names (`Attendance action`, `Leave request`, `Notifications`, …) must stay exactly as they are. A 2.0 route with the same name replaces the 1.x screen. New names are plain words, like `Task detail`.
5. **Text.** Every visible string goes through `t('English text')`, with the Arabic in your `.ar.json`. Values use `{{name}}`. Counts use `count` with `_one/_two/_few/_many/_other` in Arabic and `_one/_other` in English. Text from the server is shown as it is, never translated. Copy the design's wording exactly.
6. **Errors** are our own plain sentences. Never show a server or SDK message, code or URL (the hooks' curated messages are fine).
7. **Right to left.** Use `start`/`end`, never `left`/`right`. `Icon` mirrors arrows by itself. Codes, times and phone numbers get the `ltr` prop.
8. **Colours** come from `c`. No hex values. One `primary` button per screen. `ok`, `warn` and `alert` mean status only.
9. **Wording rules:** "Waiting to send" is never called "Sent". There is no "Paused" automatic state. Phone makers "may stop or delay" the app. A count of zero is a valid count.
10. **Touch and screen readers.** At least 44 pt to tap, a label on every icon button, no fixed heights around text (people enlarge it).
11. **Native traps:** no shadow on a focused input; no `overflow: 'hidden'` around content on Android; no `Intl.ListFormat`, `PluralRules` or `RelativeTimeFormat`; no new packages. A native module that is not installed is loaded with a check first, or left as a clearly marked step.
12. **Small code.** No unused options, no wrappers for later. Comments only for what the code cannot say.
13. **Depth and motion come from the kit.** `shadow(c, kind)` draws the Figma effect styles with `boxShadow`, so Android matches iOS; never write `elevation` or `shadow*` by hand. Motion uses the core `Animated` API with the native driver, never Reanimated (DESIGN.md). Wrap content that replaces a skeleton in `<Reveal>`. Something that arrives because of a state change goes in `<Appear when={key} rise={6}>` (or `useAppear` for your own `Animated.View`): it fades in and settles, and keeps only the fade under reduced motion. `useEnter(key)` is the raw 0 → 1 value; reduced motion is then yours to handle. `tick()` is the selection haptic for a control that changed value; outcome haptics come from the hooks (`hapticsMessage`), never twice. Curves are `EASE_OUT` (entering) and `EASE_IN_OUT` (moving), 180–260 ms, nothing over 320 ms, no bounce. Buttons and rows (press), switches, segmented controls, module tabs, sheets, banners, dialogs, `Result`, field errors and `Punch` already animate, and `RootFade` fades between sign-in and the app. Tab switches and screen pushes keep the platform's own behaviour. Do not stagger list rows, count numbers up, or fade in what a pushed screen shows on its first paint. A two-factor code rolls in only the digits that changed (`Rolling` in `twofactor/parts.jsx`), never when it first shows. Press-and-hold (`HoldButton`) is for approving a two-factor sign-in only: a 1 s hold that a tap cannot trigger, a screen reader's activate approves at once, and it has no haptic of its own (the result screen gives one). No other press-and-hold and no swipe actions: important actions use a `Dialog`.
14. **Quiet chrome, one rich moment.** Each module keeps one place with colour and detail: the teal attendance card, the two-factor code card, the stock viewfinder, the payslip amount. Around it:
    - Row and card-head icons are a bare `Glyph` (a 24 pt column in the tone's colour). `Tile` is only for pictures: intros, results, empty states and approval steps.
    - A `Status` pill marks a state that needs attention or differs from normal (Pending, Overdue, Waiting to send, At risk). The normal answer (Sent, Verified, On time, Valid, On track, Open) carries `quiet: true` and shows no pill; its words stay in the screen-reader label. A row with a pill keeps a neutral icon, so the state is said once.
    - Counts beside headings are plain text. Secondary buttons are text only; a primary button keeps its + or →. No coloured glow under anything.
    - Titles and headings are SemiBold (600); size makes the hierarchy. Home's top line is the date and shift, never a greeting.
    - On Home, attendance leads: its card is the one teal card (`Card teal`, `CardHead onTeal`, `Punch onTeal`) with the same 16 pt inner edge as the white cards. "Needs you" is a group of its own, 24 pt above the module cards.

## Check your work

```bash
node tools/preview/shot.mjs B1 B2 B3          # design beside ours, English light
node tools/preview/shot.mjs B1 B2 B3 --ar     # Arabic dark
npx jest --watchman=false v2Screens -t "attendance screens"
npx eslint v2/modules/attendance --ext .js,.jsx
```

The first command prints the path of one picture; open it with Read. Put three or four codes in one picture, and look again only after a change. The preview runs in a browser, so small differences in text width are normal. Compare spacing, order, size, colour and wording.

A screen is `checked` when both pictures match the design, allowing for rule 14. Update `progress/<module>.json` (`ui`: `built`/`checked`, `data`: `live`/`none`/`partial`/`sample`, a short `note`) as soon as each screen is finished, not at the end: if the session stops, that file is what survives.

## Data in the pictures

The people are in `v2/gallery/Frame.jsx`: Khalid (manager, six modules), Sara (office, Attendance and HR), Bilal (field worker, Attendance only), Ahmed (warehouse, Stock only). "Today" in the design is Tuesday 15 December 2026.
