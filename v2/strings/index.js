import { useCallback } from 'react';
import { useTranslation, t as appT } from '../../localization';
import commonAr from './common.ar.json';
import commonEn from './common.en.json';
import authAr from './auth.ar.json';
import authEn from './auth.en.json';
import homeAr from './home.ar.json';
import homeEn from './home.en.json';
import attendanceAr from './attendance.ar.json';
import attendanceEn from './attendance.en.json';
import requestsAr from './requests.ar.json';
import requestsEn from './requests.en.json';
import hrAr from './hr.ar.json';
import hrEn from './hr.en.json';
import assistantAr from './assistant.ar.json';
import assistantEn from './assistant.en.json';
import implementorAr from './implementor.ar.json';
import implementorEn from './implementor.en.json';
import stockAr from './stock.ar.json';
import stockEn from './stock.en.json';
import twofactorAr from './twofactor.ar.json';
import twofactorEn from './twofactor.en.json';
import profileAr from './profile.ar.json';
import profileEn from './profile.en.json';
import systemAr from './system.ar.json';
import systemEn from './system.en.json';
import simpleAr from './simple.ar.json';
import simpleEn from './simple.en.json';

/**
 * 2.0 copy. The key is the English text, as in the rest of the app; each module
 * owns one Arabic file (and an English one for plurals). Anything not found here falls back to the 1.x catalogue,
 * so server labels that are already translated keep working.
 *
 * Interpolation is `{{name}}`. Plurals: give `count` and add `key_one`,
 * `key_two`, `key_few`, `key_many`, `key_other` in Arabic; `key_one` and `key_other` in English.
 */
const AR = Object.assign({}, authAr, homeAr, attendanceAr, requestsAr, hrAr, assistantAr, implementorAr, stockAr, twofactorAr, profileAr, systemAr, simpleAr, commonAr);
// English needs entries only for plurals.
const EN = Object.assign({}, authEn, homeEn, attendanceEn, requestsEn, hrEn, assistantEn, implementorEn, stockEn, twofactorEn, profileEn, systemEn, simpleEn, commonEn);

/** Arabic plural category. Written out: Hermes has no Intl.PluralRules. */
export function arabicPlural(n) {
  const value = Math.abs(Number(n)) || 0;
  const mod = value % 100;
  if (value === 0) return 'zero';
  if (value === 1) return 'one';
  if (value === 2) return 'two';
  if (mod >= 3 && mod <= 10) return 'few';
  if (mod >= 11) return 'many';
  return 'other';
}

const fill = (text, options) =>
  options ? text.replace(/{{\s*(\w+)\s*}}/g, (match, name) => (options[name] ?? match)) : text;

/** Arabic text that was asked for and not found. Development and tests only. */
export const missingArabic = new Set();

export function translate(key, options, language) {
  if (typeof key !== 'string' || !key) return '';
  const arabic = language === 'ar';
  const table = arabic ? AR : EN;
  if (options?.count != null) {
    const form = arabic ? arabicPlural(options.count) : options.count === 1 ? 'one' : 'other';
    const plural = table[`${key}_${form}`] ?? table[`${key}_other`];
    if (plural) return fill(plural, options);
  }
  if (table[key]) return fill(table[key], options);
  if (!arabic) return fill(key, options);
  const old = appT(key, options);
  if (__DEV__ && old === fill(key, options) && /[A-Za-z]{2}/.test(key)) missingArabic.add(key);
  return old;
}

/** `{ t, isRTL, language, direction }` for 2.0 screens. */
export function useT() {
  const { language, isRTL, direction } = useTranslation();
  const t = useCallback((key, options) => translate(key, options, language), [language]);
  return { t, language, isRTL, direction };
}
export { AR };
