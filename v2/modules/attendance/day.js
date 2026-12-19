import { format } from 'date-fns';
import { describeLogSource, describeLogTrigger, parseLogTime, SYNC_STATUS } from '../../../utils/attendanceHistory';
import { isolateBidi } from '../../../localization';
import { formatClock } from '../../format';

const MINUTE = 60000;
/** A check-out this long after the check-in belongs to another day. */
const LONGEST_SESSION = 20 * 60 * MINUTE;
/** Punches the server will not keep, so they do not count as time worked. */
const NOT_COUNTED = [SYNC_STATUS.NEEDS_CORRECTION, SYNC_STATUS.RESOLVED, SYNC_STATUS.CANCELLED];

// Without the article, as on the week chart; v2/format.js has the longer names.
const WEEKDAYS = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ar: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'] };
export const weekdayName = (day, language) => (WEEKDAYS[language] || WEEKDAYS.en)[day];

export const dayKey = (value) => format(value, 'yyyy-MM-dd');
export const monthKey = (value) => format(value, 'yyyy-MM');

/** "9 h 06 m". */
export function formatDuration(minutes, t) {
  const total = Math.max(0, Math.floor(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? t('{{h}} h {{m}} m', { h, m: String(m).padStart(2, '0') }) : t('{{m}} m', { m });
}

/** "312 m", "1.2 km". */
export const formatMetres = (metres, t) =>
  metres < 1000 ? t('{{value}} m', { value: Math.round(metres) }) : t('{{value}} km', { value: (metres / 1000).toFixed(1) });

/** Start and end of the shift on one date, in ms. `hours`: { start: '08:00', end: '17:00' }; seconds may follow. */
export function shiftOn(date, hours) {
  if (!hours) return null;
  const at = (clock) => {
    const [h, m] = clock.split(':').map(Number);
    const day = new Date(date);
    day.setHours(h, m, 0, 0);
    return day.getTime();
  };
  const start = at(hours.start);
  const end = at(hours.end);
  // A night shift ends the next day.
  return { start, end: end > start ? end : end + 24 * 60 * MINUTE };
}

/**
 * Server and waiting punches as days, newest first. A check-out after midnight
 * stays with its check-in. `minutes` counts closed sessions and, for an open
 * one, the time up to `now`; `closed` leaves the open one out. Breaks are not
 * taken off.
 */
export function buildDays(records, now) {
  const days = new Map();
  let open = null;
  (records || [])
    .map((record) => ({ ...record, at: parseLogTime(record?.time)?.getTime(), out: String(record?.log_type).toUpperCase() === 'OUT' }))
    .filter((row) => row.at)
    .sort((a, b) => a.at - b.at)
    .forEach((row) => {
      const counts = !NOT_COUNTED.includes(row.syncStatus);
      const closes = counts && row.out && open && row.at - open.at < LONGEST_SESSION;
      const key = closes ? open.key : dayKey(row.at);
      if (!days.has(key)) days.set(key, { key, date: new Date(`${key}T00:00:00`), rows: [], minutes: 0, closed: 0, from: null, to: null, open: false, missingOut: false });
      const day = days.get(key);
      day.rows.push(row);
      if (!counts) return;
      if (closes) {
        day.minutes += (row.at - open.at) / MINUTE;
        day.to = row.at;
        open = null;
      } else if (!row.out) {
        open = { at: row.at, key };
        day.from = day.from ?? row.at;
        day.to = null;
      } else {
        day.to = row.at;
      }
    });
  days.forEach((day) => {
    day.closed = day.minutes;
    const last = day.rows.filter((row) => !NOT_COUNTED.includes(row.syncStatus)).at(-1);
    if (!last || last.out) return;
    day.open = now - last.at < LONGEST_SESSION && open?.at === last.at;
    day.missingOut = !day.open;
    if (day.open) day.minutes += Math.max(0, now - last.at) / MINUTE;
  });
  return [...days.values()].reverse();
}

/** Sunday to Saturday of the week that holds `now`. */
export function weekDates(now) {
  const sunday = new Date(now);
  sunday.setHours(0, 0, 0, 0);
  sunday.setDate(sunday.getDate() - sunday.getDay());
  return Array.from({ length: 7 }, (_, i) => new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i));
}

/** A punch still on this phone is never described as sent. */
export function punchStatus(syncStatus, t) {
  if (!syncStatus || syncStatus === SYNC_STATUS.SYNCED || syncStatus === SYNC_STATUS.DUPLICATE) return { label: t('Sent'), tone: 'ok', quiet: true };
  if (syncStatus === SYNC_STATUS.PENDING) return { label: t('Waiting to send'), tone: 'warn' };
  if (syncStatus === SYNC_STATUS.SYNCING) return { label: t('Sending'), tone: 'accent' };
  // The server can't take it yet. Nothing is refused, and the phone keeps trying.
  if (syncStatus === SYNC_STATUS.NEEDS_ADMIN) return { label: t('Waiting to send'), tone: 'warn' };
  if (syncStatus === SYNC_STATUS.RESOLVED) return { label: t('Correction sent'), tone: 'neutral' };
  return { label: t('Needs attention'), tone: 'alert' };
}

const QUEUE_NOTE = {
  [SYNC_STATUS.NEEDS_CORRECTION]: 'Wasn’t accepted · tap to open',
  [SYNC_STATUS.NEEDS_REVIEW]: 'Couldn’t confirm · tap to open',
  [SYNC_STATUS.CANCELLED]: 'Wasn’t sent · tap to open',
};
const WAITING = [SYNC_STATUS.PENDING, SYNC_STATUS.SYNCING, SYNC_STATUS.NEEDS_ADMIN];

/** History record -> punch row. The server sends neither the place nor whether there was a photo. */
export const toPunch = (row, t) => ({
  id: row.name,
  localId: row.localId,
  at: row.at,
  kind: row.out ? 'out' : 'in',
  meta: QUEUE_NOTE[row.syncStatus] ? t(QUEUE_NOTE[row.syncStatus])
    : [describeLogTrigger(row.auto) && t('Automatic'), describeLogSource(row.device_id), WAITING.includes(row.syncStatus) && t('saved on this phone')].filter(Boolean).join(' · '),
  status: punchStatus(row.syncStatus, t),
});

/** Today's breaks from the server -> punch rows. */
export const toBreakPunches = (breaks, t) => (breaks || []).flatMap(({ start, end }) => [
  { id: `break-${start}`, at: parseLogTime(start)?.getTime(), kind: 'break', meta: t('Started'), status: punchStatus(null, t) },
  end ? { id: `back-${end}`, at: parseLogTime(end)?.getTime(), kind: 'back', status: punchStatus(null, t) } : null,
].filter((row) => row?.at));

/** The first punch of the day that the server has not settled, or null. */
export const unsentStatus = (day) => day.rows.map(({ syncStatus }) => syncStatus)
  .find((status) => status && ![SYNC_STATUS.SYNCED, SYNC_STATUS.DUPLICATE, SYNC_STATUS.RESOLVED, SYNC_STATUS.CANCELLED].includes(status)) || null;

/** Whole minutes after the shift start; 0 when on time, null when either is unknown. */
export function lateMinutes(day, hours) {
  const shift = shiftOn(day.date, hours);
  return shift && day.from ? Math.max(0, Math.floor((day.from - shift.start) / MINUTE)) : null;
}

/** { label, tone } of a day, or null when there is nothing to say. An unsent punch comes first. */
export function dayStatus(day, hours, t) {
  const unsent = unsentStatus(day);
  if (unsent) return { ...punchStatus(unsent, t), unsent: true };
  if (day.open) return { label: t('On shift'), tone: 'accent' };
  if (day.missingOut) return { label: t('No check-out'), tone: 'warn' };
  const late = lateMinutes(day, hours);
  if (late == null) return null;
  return late ? { label: t('Late {{time}}', { time: formatDuration(late, t) }), tone: 'warn', late } : { label: t('On time'), tone: 'ok', quiet: true };
}

/** "07:58 – 17:04", "07:58 – now", or the one time there is. */
export function daySpan(day, t) {
  const { from, to, open, rows } = day;
  if (!from && !to) return formatClock(rows[0].at);
  if (open) return `${formatClock(from)} – ${t('now')}`;
  // Isolated: without a letter in it, an Arabic line would show the two times swapped.
  return isolateBidi([from, to].filter(Boolean).map(formatClock).join(' – '));
}

/** Sunday-first bars of the week that holds `now`. `hours` and `workDays` are left out when unknown. */
export function weekBars(days, now, { hours, workDays } = {}) {
  const byKey = new Map(days.map((day) => [day.key, day]));
  const today = dayKey(now);
  return weekDates(now).map((date) => {
    const key = dayKey(date);
    const day = byKey.get(key);
    const minutes = day?.minutes || 0;
    const kind = key === today ? 'today'
      : minutes ? (lateMinutes(day, hours) ? 'late' : 'worked')
        : key > today && workDays?.includes(date.getDay()) ? 'upcoming' : 'off';
    return { key, weekday: date.getDay(), minutes, kind };
  });
}

/** Days worked and hours of one set of days; lateness and overtime only with a shift. */
export function totals(days, hours) {
  const worked = days.filter(({ from, to }) => from || to);
  const target = hours ? (shiftOn(0, hours).end - shiftOn(0, hours).start) / MINUTE : null;
  return {
    count: worked.length,
    minutes: worked.reduce((sum, day) => sum + day.minutes, 0),
    late: hours ? worked.filter((day) => lateMinutes(day, hours)).length : null,
    overtime: target ? worked.reduce((sum, day) => sum + Math.max(0, Math.floor(day.closed) - target), 0) : null,
  };
}
