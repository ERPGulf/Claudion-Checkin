import { SAMPLE_DATA } from '../../flags';
import { formatDay, formatRange, toDate } from '../../format';

/**
 * Kinds of attendance request. `value` is what the server stores in `reason`.
 * The server has no missed-punch request yet (docs/claudion-2/api/requests.md, 2),
 * so that one exists only in sample-data builds. Its form is A6 of the attendance module.
 */
export const TYPES = [
  { value: 'Work From Home', title: 'Work from home', hint: 'Working from home for a day or more', icon: 'home-outline' },
  { value: 'On Duty', title: 'On duty', hint: 'Working somewhere else for the company', icon: 'navigate-outline' },
  { value: 'Missed punch', title: 'Missed punch', hint: 'You forgot to check in or out', icon: 'time-outline', sample: true, route: 'Missed punch' },
];
export const offeredTypes = TYPES.filter((type) => SAMPLE_DATA || !type.sample);

/** The server answers with one page of at most this many, so a full page has no honest total. */
const PAGE = 20;
export const isComplete = (items) => items.length < PAGE;

const STATES = {
  open: { key: 'pending', tone: 'warn', label: 'Pending' },
  draft: { key: 'pending', tone: 'warn', label: 'Pending' },
  approved: { key: 'approved', tone: 'ok', label: 'Approved' },
  rejected: { key: 'rejected', tone: 'alert', label: 'Rejected' },
  cancelled: { key: 'cancelled', tone: 'neutral', label: 'Cancelled' },
};

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "Tuesday 15 December". Arabic has only one form, so the short one is right. */
export function longDay(value, language) {
  const date = toDate(value);
  if (!date) return '';
  return language === 'ar' ? formatDay(date, 'ar', { weekday: true }) : `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** "8:00:00" or "08:00:00" from the server as "08:00". */
export const clockText = (value) => {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value ?? ''));
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : '';
};

export const countDays = (from, to) => Math.round((new Date(to).setHours(12, 0, 0, 0) - new Date(from).setHours(12, 0, 0, 0)) / 86400000) + 1;

/** One server record in display words. Text the server owns is returned as it is. */
export function describeRequest(item, t, language) {
  const type = TYPES.find(({ value }) => value === item.reason);
  const state = STATES[String(item.status ?? '').trim().toLowerCase()];
  const from = toDate(item.from_date);
  const to = toDate(item.to_date) || from;
  const days = from ? countDays(from, to) : 0;
  const when = days > 1 ? formatRange(from, to, language) : formatDay(from, language, { weekday: true });
  const length = item.detail || (item.half_day ? t('half day') : days > 1 ? t('{{count}} days', { count: days }) : t('full day'));
  return {
    id: item.name,
    icon: type?.icon || 'document-text-outline',
    title: type ? t(type.title) : item.reason || t('Attendance request'),
    when,
    meta: [when, length].filter(Boolean).join(' · '),
    days,
    state: state ? { ...state, label: t(state.label) } : { key: 'other', tone: 'neutral', label: item.status || t('Unknown') },
    from,
    to,
  };
}

/** Consecutive items of one month under one heading. The order is the caller's. */
export function groupByMonth(items, t, now = new Date()) {
  const groups = [];
  items.forEach((item) => {
    const key = item.from ? `${item.from.getFullYear()}-${item.from.getMonth()}` : '';
    if (groups.at(-1)?.key !== key) {
      const month = item.from ? t(MONTHS[item.from.getMonth()]) : t('No date');
      groups.push({ key, title: item.from && item.from.getFullYear() !== now.getFullYear() ? `${month} ${item.from.getFullYear()}` : month, items: [] });
    }
    groups.at(-1).items.push(item);
  });
  return groups;
}
