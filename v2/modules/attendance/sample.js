/** Made-up values for the gallery and for sample-data builds only (v2/flags.js). */
const at = (clock, day = 15) => new Date(`2026-12-${String(day).padStart(2, '0')}T${clock}`).getTime();
export { at as sampleTime };

/** The server does not send the shift yet (docs/claudion-2/api/attendance.md, 1). */
export const SHIFT = { start: '08:00', end: '17:00' };
/** Sunday to Thursday, as JavaScript week days. */
export const WORK_DAYS = [0, 1, 2, 3, 4];
export const PLACE = 'Head office';
export const APPROVER = 'Khalid Nasser';
export const COMPANY = 'Rimal Facilities Co.';
