import { navigateSafely } from '../../../navigation/rootNavigation';
import { describeRecoveryRow } from '../../../utils/attendanceRecovery';
import { formatLogDate, formatLogTime, parseLogTime } from '../../../utils/attendanceHistory';
import { t as appT } from '../../../localization';
import { formatClock } from '../../format';

/**
 * A saved punch in 2.0 words. The category comes from the 1.x rules
 * (utils/attendanceRecovery), so both interfaces agree on what is settled.
 *
 * - waiting: the phone sends it on its own. "Waiting to send", never "Sent".
 * - attention: a person has to look. An unknown failure is here, never "rejected".
 * - done: the server has it. A duplicate answer counts.
 */
export function describePunch(row, context) {
  const attention = { kind: 'attention', tone: 'alert', label: 'Needs attention' };
  const waiting = { kind: 'waiting', tone: 'warn', label: 'Waiting to send' };
  const { category } = describeRecoveryRow(row, context);

  if (!row.tenantKey) return { ...attention, reason: 'Claudion can’t tell which company this punch belongs to. Ask your HR team.' };
  if (category === 'success') return { kind: 'done', tone: 'ok', label: 'Sent', reason: 'Your company’s system has this punch.' };
  if (row.status === 'resolved') return { kind: 'done', tone: 'neutral', label: 'Correction sent', reason: 'An attendance request covers this punch.' };
  if (row.status === 'rejected') {
    return { ...attention, canCorrect: true, reason: row.failureClass === 'dependent'
      ? 'Its check-in wasn’t accepted, so this check-out was held back. Ask for a correction.'
      : 'Your company’s system didn’t accept this punch. Ask for a correction.' };
  }
  if (row.status === 'cancelled') return { ...attention, canCorrect: true, reason: 'This punch wasn’t sent and won’t be sent again. Ask for a correction.' };
  if (category === 'attention') return { ...attention, reason: 'Claudion couldn’t confirm this punch. Open it to try again.' };
  if (row.status === 'syncing') return { kind: 'waiting', tone: 'accent', label: 'Sending', reason: 'It’s being sent now.' };
  if (row.uploadAttemptAt) return { kind: 'waiting', tone: 'warn', label: 'Checking', reason: 'It was sent, but not confirmed yet. Claudion checks again on its own.' };
  if (row.status === 'blocked' && row.failureClass === 'unknown') return { ...attention, reason: 'The server couldn’t take this punch. It stays on this phone and Claudion tries again.' };
  if (row.status === 'blocked' && row.failureClass === 'auth') return { ...waiting, reason: 'Claudion needs you to sign in again before it can send this.' };
  if (row.status === 'blocked') return { ...waiting, reason: 'Your company’s server isn’t ready for saved punches yet. Your administrator can turn this on.' };
  return { ...waiting, reason: 'Saved on this phone. Claudion sends it on its own.' };
}

export const isCheckOut = (row) => row.action === 'checkout';
export const punchClock = (row) => formatClock(parseLogTime(row.timestamp));

/** Same hand-over as AttendanceSyncSheet: the request form opens with the punch filled in. */
export function askForCorrection(row) {
  const date = parseLogTime(row.timestamp);
  navigateSafely('Attendance request', {
    prefill: {
      date,
      time: date,
      logType: isCheckOut(row) ? 'OUT' : 'IN',
      reason: appT('Offline attendance could not be recorded automatically ({{action}} at {{time}} on {{date}}).', { action: appT(isCheckOut(row) ? 'check-out' : 'check-in'), time: formatLogTime(date), date: formatLogDate(date) }),
      queueRowId: row.id,
    },
  });
}

export const openPunch = (row) => navigateSafely('Punch detail', { id: row.id });
