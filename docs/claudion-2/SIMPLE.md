# The Simple design

About half of the people who use Claudion are labourers, and many do not read easily. Simple is a second design for them, next to the standard one: big signs, few words, one round button.

**Who sees it.** `settings/appDesign.js` decides: the person's own choice (Profile → App design), then the company's (`app_design` in the settings answer; the app reads it, the server does not send it yet: [API_REQUESTS.md](API_REQUESTS.md)), then `standard`.

**What it covers.** Home, My days, the check-in camera, HR, asking for leave, the answer to a request, Notifications and Profile (`v2/modules/simple/`). Every other place opens the standard page; "More settings" in Profile is the standard Profile (`all: true` on the same route). Routes, gates, attendance logic and sending are those of the standard design: the standard pages (`Today`, `History`, `Camera`, `RequestDetail`, `Notifications`, `Profile`) take a `view`, and Simple only gives them another one (`PAGES` in `index.jsx`).

**Home shows only what the person has.** `useHas.js` reads the administrator's switches and `board.js` lays them out: no locked plates, no gaps, at most six plates. With more, HR closes into one plate. `__tests__/v2Simple.test.jsx` tries every combination.

## Rules

1. Circle: do this. One on a page. Square: a place to go. Triangle: stop and look, the only yellow.
2. A sign and a word together, never a sign alone. No text under 17 pt.
3. The full-page tick appears only after the person's own tap and only when the server has the punch. A punch saved on the phone shows "Waiting to send" instead. The tick replaces the success message; errors always show.
4. Check-out, a second check-in and a break ask once more.
5. The button in the corner says where it leads: a house when Home is behind the page, an arrow for any other page. `Bar` finds out by itself.
6. No new packages. Signs come from `MaterialCommunityIcons`, rings are borders, motion is the core `Animated`.

## Android, seen in the real app

- The last page to set the clock icons wins, also one that lies under another. `StatusIcons` waits until its page is on top.
- Set both `borderLeftWidth` and `borderRightWidth` when a view changes sides. A width that is only left out stays at its old value.
- Arabic needs room below the line, or the dots of ي are cut off. `T` in `kit.jsx` gives it, in whole pixels: with a fraction Android leaves the padding out.
- A centred Arabic text needs the width of its parent, or its last word disappears.

Pictures: `node tools/preview/shot.mjs Y1` (codes in `v2/modules/simple/gallery.jsx`).
