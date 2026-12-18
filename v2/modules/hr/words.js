import { formatDay } from '../../format';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "21–24 Dec" with the whole month name. "Mon 21" stays: a weekday stands before a day number. */
export const longMonths = (text) => text.replace(/\b[A-Z][a-z]{2}\b(?! \d{1,2}\b)/g, (short) => MONTHS.find((month) => month.startsWith(short)) || short);
export const longDay = (value, language, options) => longMonths(formatDay(value, language, options));

/** A date in half a row: Arabic weekday names are too long to fit. */
export const fieldDay = (value, language) => formatDay(value, language, { weekday: language !== 'ar' });

export const calendarDays = (count, t) => t('{{count}} calendar days', { count });

/** Typed amounts: Arabic digits and separators become the plain number the server reads. */
export const toAmount = (text) => text.replace(/[٠-٩]/g, (digit) => digit.charCodeAt(0) - 0x660).replace(/٫/g, '.').replace(/[^\d.]/g, '');

/** Name and size for an AttachField. The document picker gives no size. */
export function describeFile(file, t, prefix) {
  if (!file) return null;
  const kb = Number(file.size) / 1024;
  const size = !kb ? (/\.(\w{2,4})$/.exec(file.name)?.[1] || '').toUpperCase() : kb < 1000 ? t('{{size}} KB', { size: Math.max(1, Math.round(kb)) }) : t('{{size}} MB', { size: (kb / 1024).toFixed(1) });
  return { name: file.name, meta: [prefix, size].filter(Boolean).join(' · ') };
}

/** Leave types are the company's own words. Only the app's own "Remote" is translated. */
export const leaveTypeLabel = (type, t) => (type === 'Remote' ? t('Remote') : type);
