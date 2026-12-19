import { formatNumber } from '../../../localization';
import { resolveAttachments } from '../../../utils/expenseClaims';
import { formatDay, formatRange, toDate } from '../../format';
import { calendarDays, leaveTypeLabel, longMonths } from './words';

const PENDING = { open: true, label: 'Pending', tone: 'warn' };
const STATES = {
  open: PENDING, draft: PENDING, pending: PENDING, submitted: PENDING,
  unpaid: { open: true, label: 'Unpaid', tone: 'warn' },
  approved: { label: 'Approved', tone: 'ok' },
  paid: { label: 'Paid', tone: 'ok' },
  rejected: { label: 'Rejected', tone: 'alert' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

const line = (...parts) => parts.filter(Boolean).join(' · ');

/**
 * The server sends no currency today (docs/claudion-2/api/hr.md), so a release
 * shows the plain number. Arabic has its own word and endings for riyals.
 */
export function money(amount, currency, t) {
  const value = Number(amount);
  if (amount == null || amount === '' || !Number.isFinite(value)) return '';
  const text = formatNumber(value, { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 });
  if (!currency) return text;
  return currency === 'SAR' ? t('SAR {{amount}}', { amount: text, count: value }) : `${currency} ${text}`;
}

/** "Mon 21 – Thu 24 Dec". */
function weekdays(from, to, language) {
  const first = formatDay(from, language, { weekday: true });
  const last = formatDay(to, language, { weekday: true });
  if (first === last || !to) return first;
  const sameMonth = toDate(from)?.getMonth() === toDate(to)?.getMonth();
  return `${sameMonth ? first.split(' ').slice(0, 2).join(' ') : first} – ${last}`;
}

const days = (item, t) => (Number(item.total_leave_days) > 0 ? t('{{count}} days', { count: Number(item.total_leave_days) }) : '');

const KINDS = {
  leave: {
    icon: 'calendar-clear-outline',
    sent: (item) => item.posting_date,
    title: (item, t) => leaveTypeLabel(item.leave_type, t) || t('Leave'),
    meta: (item, t, language) => line(item.from_date === item.to_date ? formatDay(item.from_date, language, { weekday: true }) : formatRange(item.from_date, item.to_date, language), days(item, t)),
    subtitle: (item, t, language) => line(longMonths(formatRange(item.from_date, item.to_date, language)), days(item, t)),
    rows: (item, t, language) => [
      [t('Dates'), weekdays(item.from_date, item.to_date, language)],
      Number(item.total_leave_days) > 0 && [t('Duration'), calendarDays(Number(item.total_leave_days), t)],
      [t('Reason'), item.reason || t('None')],
    ],
    file: 'Attachment',
  },
  expense: {
    icon: 'receipt-outline',
    sent: () => null,
    title: (item, t) => t('Expense claim'),
    meta: (item, t) => line(item.expense_type, money(item.amount, item.currency, t)),
    rows: (item, t, language) => [
      [t('Date'), formatDay(item.expense_date, language, { weekday: true, year: true })],
      [t('Type'), item.expense_type],
      [t('Amount'), money(item.amount, item.currency, t)],
      [t('Description'), item.description || t('None')],
    ],
    file: 'Receipt',
  },
  loan: {
    icon: 'cash-outline',
    sent: (item) => item.posting_date,
    title: (item, t) => t('Loan'),
    meta: (item, t) => money(item.loan_amount, item.currency, t),
    subtitle: (item, t) => line(item.loan_product, money(item.loan_amount, item.currency, t)),
    rows: (item, t) => [
      [t('Loan product'), item.loan_product],
      [t('Amount'), money(item.loan_amount, item.currency, t)],
      [t('Pay back each month'), Number(item.repayment_amount) > 0 && money(item.repayment_amount, item.currency, t)],
      [t('Reason'), item.reason || t('None')],
    ],
    file: 'Attachment',
  },
};

/** One server record in display words. Text the server owns is returned as it is. */
export function describe(kind, item, t, language) {
  const k = KINDS[kind];
  const state = STATES[String(item.status ?? '').trim().toLowerCase()];
  // One claim can hold several expenses, and each is its own row.
  const part = kind === 'expense' ? `:${item.expense_date}:${item.expense_type}:${item.amount}` : '';
  return {
    id: `${kind}:${item.name ?? item.id}${part}`,
    kind,
    item,
    icon: k.icon,
    title: k.title(item, t),
    meta: k.meta(item, t, language),
    // A word we do not know is shown as the server wrote it. The final answers
    // are all known, so it counts as still waiting.
    state: state ? { ...state, label: t(state.label) } : { open: true, tone: 'neutral', label: item.status || t('Unknown') },
    from: toDate(k.sent(item) || item.expense_date),
  };
}

/** `id` may be the whole row id or "leave:HR-LAP-…", which is all another screen knows. */
export const findRequest = (rows, id) => rows.find((row) => row.id === id || row.id.startsWith(`${id}:`));

/** Everything on the detail page (E4), from the fields the server returned. */
export function describeDetail(row, t, language, baseUrl) {
  const { kind, item } = row;
  const k = KINDS[kind];
  const file = resolveAttachments(item.file_url, baseUrl)[0];
  const sent = k.sent(item);
  return {
    title: row.title,
    subtitle: (k.subtitle || k.meta)(item, t, language),
    state: row.state,
    sent: sent ? t('Sent {{when}}', { when: formatDay(sent, language) }) : '',
    rows: k.rows(item, t, language).filter((entry) => entry && entry[1]),
    fileLabel: t(k.file),
    // A private file needs the session, which the browser does not have.
    file: file ? { name: file.name, url: baseUrl && !file.url.includes('/private/') ? file.url : null } : null,
  };
}

/** What a person can ask HR for (E2). `route` carries the server switch. */
export const NEW_REQUESTS = [
  { route: 'Leave request', title: 'Leave', hint: 'Annual, sick, remote and more', icon: 'calendar-clear-outline' },
  { route: 'Expense claim', title: 'Expense claim', hint: 'Get money back for work costs', icon: 'receipt-outline' },
  { route: 'Loan application', title: 'Loan', hint: 'Ask for a company loan', icon: 'cash-outline' },
  { route: 'Complaints', title: 'Complaint', hint: 'Tell HR about a problem', icon: 'chatbubble-ellipses-outline' },
  { route: 'Resignation', title: 'Resignation', hint: 'Tell HR you’re leaving', icon: 'exit-outline', tone: 'neutral' },
];
