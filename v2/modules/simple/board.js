/**
 * Simple's Home is made of what this person has, and nothing else: no locked plates, no holes, no "not available".
 * `has` is what the administrator switched on (useHas.js). Pure; __tests__/v2Simple.test.jsx tries every combination.
 */
export const HR = ['leave', 'expense', 'loan', 'complain', 'leaving', 'payslips', 'qr', 'papers', 'news'];
/** Requests with an answer to wait for. Laid open on Home, they need a way to that answer. */
const ANSWERED = ['leave', 'expense', 'loan'];
const WORK = ['work', 'stock', 'chat', 'twofactor'];
/** More than this and the phone needs scrolling, so HR closes into one plate. */
const MOST = 6;

/** The one round button: the first of these the person has. */
const BUTTONS = [['attendance', 'check'], ['stock', 'scan'], ['twofactor', 'codes'], ['chat', 'ask'], ['work', 'tasks']];

export function board(has) {
  const on = (keys) => keys.filter((key) => has[key]);
  // A wrong day is corrected from My days; without that page the correction needs its own plate.
  const time = has.days ? ['days'] : on(['fix']);
  const hr = on(HR);
  const open = [...hr, ...(on(ANSWERED).length ? ['asked'] : [])];
  const work = on(WORK);
  const plates = [...time, ...(time.length + open.length + work.length <= MOST ? open : ['hr']), ...work];
  const [, button] = BUTTONS.find(([key]) => has[key]) || [];
  // Fewer things, larger things.
  const size = plates.length <= 2 ? 'L' : plates.length <= 4 ? 'M' : 'S';
  return { button, plates, size };
}

/** Two in a row; an odd one out takes the whole first row, so no row has a hole. */
export function rows(plates) {
  const first = plates.length % 2 ? [[plates[0]]] : [];
  const rest = plates.slice(first.length);
  return [...first, ...Array.from({ length: rest.length / 2 }, (_, i) => rest.slice(2 * i, 2 * i + 2))];
}
