import { differenceInCalendarDays } from 'date-fns';
import { describeDocumentStatus, EXPIRY_WARNING_DAYS, formatFieldLabel, formatFieldValue, isExpiryField, isRemainingField, isStatusField, parseRemainingDays } from '../../../utils/shortcutDetails';
import { formatDay, toDate } from '../../format';

/**
 * The company picks up to five Employee fields per document, so there is no
 * fixed shape: what a field means is read from its name, as in 1.x.
 */
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;
// ERPNext's own passport field is "valid_upto", which the shared helper misses.
const isExpiry = (key) => isExpiryField(key) || /valid_?up_?to/i.test(key);

/** Field names of ERPNext and of the sample data, in the design's words. */
const LABELS = {
  number: 'Number', passport_number: 'Number', full_name: 'Full name', employee_name: 'Full name',
  issued: 'Issued', issue_date: 'Issued', date_of_issue: 'Issued', issued_in: 'Issued in', place_of_issue: 'Issued in',
  expires: 'Expires', valid_upto: 'Expires', expiry_date: 'Expires', status: 'Status',
};

/** A known word, the 1.x translation, or the field name as a sentence. */
function fieldLabel(key, t) {
  if (LABELS[key]) return t(LABELS[key]);
  const label = formatFieldLabel(key);
  return /^[A-Z]/.test(label) ? label[0] + label.slice(1).toLowerCase() : label;
}

const ICONS = [
  [/resid|permit|iqama|identity|\bid\b|إقامة|هوية/i, 'person-circle-outline'],
  [/insur|health|medical|تأمين|صحي/i, 'shield-checkmark-outline'],
];
const SERVER_TONES = { error: 'alert', warning: 'warn', success: 'ok', neutral: 'neutral' };

/** The state from the days left. A document is still good on its last day; a countdown at 0 has run out. */
function stateOf(countdown, untilExpiry, t) {
  const days = countdown ?? untilExpiry;
  if (days == null) return null;
  if (countdown != null ? days <= 0 : days < 0) return { tone: 'alert', label: t('Expired') };
  return days <= EXPIRY_WARNING_DAYS ? { tone: 'warn', label: t('Renew soon'), days } : { tone: 'ok', label: t('Valid'), quiet: true };
}

/**
 * One document in display words, or null when HR has filled nothing in.
 * `rows`: { key, label, value, code, tone }, in the server's order.
 */
export function describeDocument(data, title, t, language, now = new Date()) {
  const entries = Object.entries(data || {}).filter(([, value]) => value != null && String(value).trim() !== '');
  if (!entries.length) return null;
  const valueOf = (test) => entries.find(([key]) => test(key))?.[1];

  const expiryText = valueOf(isExpiry);
  const expiry = ISO_DAY.test(expiryText) ? toDate(expiryText) : null;
  const own = stateOf(parseRemainingDays(valueOf(isRemainingField)), expiry && differenceInCalendarDays(expiry, now), t);
  const status = valueOf(isStatusField);
  const server = status == null ? null : describeDocumentStatus(status);
  // "Cancelled" from HR is stronger than a date that is still far away.
  const state = server && (!own || (server.tone === 'error' && own.tone !== 'alert')) ? { tone: SERVER_TONES[server.tone], label: server.label } : own;

  const day = expiry ? formatDay(expiry, language, { year: true }) : '';
  return {
    title,
    icon: ICONS.find(([test]) => test.test(title))?.[1] || 'document-text-outline',
    state,
    meta: day ? t(own?.tone === 'alert' ? 'Expired {{date}}' : 'Expires {{date}}', { date: day }) : '',
    rows: entries.map(([key, value]) => ({
      key,
      label: fieldLabel(key, t),
      value: ISO_DAY.test(value) ? formatDay(value, language, { year: true }) : formatFieldValue(value),
      code: /number|_no$|^no$|code|_id$/i.test(key) && /\d/.test(value),
      tone: isExpiry(key) && ['warn', 'alert'].includes(own?.tone) ? own.tone : undefined,
    })),
  };
}
