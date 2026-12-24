import { normalizeType } from '../../../utils/notifications';
import { formatClock, formatDay, toDate } from '../../format';

/** What the server's `type` means here: area name, picture, and the screen that lists such records. */
const TYPES = {
  attendance: { area: 'Attendance', icon: 'time-outline', tone: 'brand', route: 'Attendance history', action: 'See attendance history' },
  leave: { area: 'HR', icon: 'calendar-clear-outline', tone: 'brand', route: 'Leave request', action: 'See your leave requests' },
  expense: { area: 'HR', icon: 'receipt-outline', tone: 'brand', route: 'Expense claim', action: 'See your expenses' },
  salary: { area: 'HR', icon: 'cash-outline', tone: 'neutral' },
  meeting: { icon: 'people-outline', tone: 'neutral' },
  announcement: { icon: 'megaphone-outline', tone: 'neutral' },
  system: { icon: 'settings-outline', tone: 'neutral' },
};
TYPES.expenseclaim = TYPES.expense;
const typeOf = (item) => TYPES[normalizeType(item?.type)] || { icon: 'notifications-outline', tone: 'neutral' };

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
/** Calendar days ago; daylight saving changes do not matter after rounding. */
const daysAgo = (date, now) => Math.round((startOfDay(now) - startOfDay(date)) / 86400000);

const GROUPS = ['Today', 'Yesterday', 'Earlier this week', 'Earlier'];
/** The week starts on Sunday, as in the attendance calendar. */
function groupOf(date, now) {
  if (!date) return 'Earlier';
  const days = daysAgo(date, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return days <= now.getDay() ? 'Earlier this week' : 'Earlier';
}

function when(date, now, language) {
  if (!date) return '';
  const days = daysAgo(date, now);
  if (days <= 1) return formatClock(date);
  // Within a week the weekday is enough: "Sun".
  return days < 7 ? formatDay(date, language, { weekday: true }).split(' ')[0] : formatDay(date, language, { year: date.getFullYear() !== now.getFullYear() });
}

/** Server list → [{ title, unread, items }], newest group first. Server text is shown as it is. */
export function groupNotifications(list, t, language, now = new Date()) {
  const groups = new Map(GROUPS.map((name) => [name, { title: t(name), unread: 0, items: [] }]));
  list.forEach((item, index) => {
    const date = toDate(item.date);
    const group = groups.get(groupOf(date, now));
    const { area, icon, tone } = typeOf(item);
    const unread = Number(item.read) === 0;
    if (unread) group.unread += 1;
    const text = String(item.notification || '').replace(/\s+/g, ' ').trim();
    const time = when(date, now, language);
    group.items.push({ key: item.name || `n-${index}`, source: item, kind: normalizeType(item.type), icon, tone, unread, title: item.title || t('Notification'), when: time, text, meta: [area && t(area), time, text].filter(Boolean).join(' · ') });
  });
  return [...groups.values()].filter((group) => group.items.length);
}

/** The opened notification. `route` is set only when the app has a screen for that type. */
export function describeNotification(item, t, language, now = new Date()) {
  const { area, route, action } = typeOf(item);
  const date = toDate(item.date);
  const days = date ? daysAgo(date, now) : null;
  const time = formatClock(date);
  const stamp = !date ? '' : days === 0 ? t('today, {{time}}', { time }) : days === 1 ? t('yesterday, {{time}}', { time }) : `${formatDay(date, language, { weekday: true })} · ${time}`;
  return { kind: normalizeType(item.type), title: item.title || t('Notification'), body: item.notification || '', foot: [area && t(area), stamp].filter(Boolean).join(' · '), route, action: action && t(action) };
}
