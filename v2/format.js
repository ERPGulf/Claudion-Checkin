import { parseISO } from 'date-fns';

// Written out instead of Intl: the design wants "Tue 15 Dec", and Hermes lacks
// part of Intl. Gregorian calendar and Latin digits in both languages.
const DAYS = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] };
const MONTHS = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};
const pad = (n) => String(n).padStart(2, '0');

/** Date, timestamp, ISO text or Frappe "YYYY-MM-DD HH:mm:ss" as a local Date; null when unusable. */
export function toDate(value) {
  if (value == null || value === '') return null;
  const date = typeof value === 'string' ? parseISO(value.trim().replace(' ', 'T')) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "15 Dec", with `weekday` "Tue 15 Dec", with `year` "15 Dec 2026". */
export function formatDay(value, language = 'en', { weekday, year } = {}) {
  const date = toDate(value);
  if (!date) return '';
  const l = language === 'ar' ? 'ar' : 'en';
  return [weekday && DAYS[l][date.getDay()], date.getDate(), MONTHS[l][date.getMonth()], year && date.getFullYear()].filter(Boolean).join(' ');
}

/** "21–24 Dec", "30 Dec – 2 Jan", or one day. */
export function formatRange(from, to, language = 'en') {
  const a = toDate(from);
  const b = toDate(to);
  if (!a || !b) return formatDay(a || b, language);
  if (a.toDateString() === b.toDateString()) return formatDay(a, language);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${a.getDate()}–${formatDay(b, language)}`;
  return `${formatDay(a, language)} – ${formatDay(b, language)}`;
}

/** 24-hour "07:58". */
export function formatClock(value) {
  const date = toDate(value);
  return date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '';
}

/** "6 h 28 m" from minutes. `t` is the 2.0 translate function. */
export function formatMinutes(minutes, t) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return t('{{m}} m', { m });
  return m ? t('{{h}} h {{m}} m', { h, m }) : t('{{h}} h', { h });
}
