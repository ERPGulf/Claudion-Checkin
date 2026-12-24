import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useFeatureEnabled } from '../../../hooks/useFeatureSettings';
import { selectCheckin, selectCheckinTime, selectLocation } from '../../../redux/Slices/AttendanceSlice';
import { selectEmployeeCode } from '../../../redux/Slices/UserSlice';
import { readAttendanceConfig } from '../../../services/offline/attendanceConfigCache';
import { ATTENDANCE_FEATURES } from '../../../utils/featureSettings';
import { SAMPLE_DATA } from '../../flags';
import { formatClock, formatDay, formatMinutes, formatRange, toDate } from '../../format';
import { useServerOffset } from '../attendance/parts';
import { money } from '../hr/requests';

const line = (...parts) => parts.filter(Boolean).join(' · ');

/** "08:14", or "Mon 14 Dec 08:14" when the shift was left open overnight. */
function since(time, now, language) {
  const date = toDate(time);
  if (!date) return '';
  const today = date.toDateString() === new Date(now).toDateString();
  return today ? formatClock(date) : `${formatDay(date, language, { weekday: true })} ${formatClock(date)}`;
}

/**
 * The line above the name on Home: "Tue 15 Dec", and the shift when it is known. The shift's
 * spaces do not break, so a narrow screen wraps at the dot, never inside "08:00 – 17:00".
 */
export const todayLine = (now, shift, t, language) => line(formatDay(now, language, { weekday: true }), shift && t('shift {{from}} – {{to}}', shift).replace(/ /g, '\u00A0'));

/** Text of the Attendance card. The button only opens the module; nothing here punches. The shift is in the line above the name. */
export function attendanceCard({ checkin, checkinTime, place, photo, now }, t, language) {
  const time = checkin ? since(checkinTime, now, language) : '';
  if (checkin) {
    const start = toDate(checkinTime);
    // A shift left open for days shows only when it began, not "1001 h".
    // Full minutes only, like the Attendance screen.
    const minutes = start ? Math.floor((now - start.getTime()) / 60000) : NaN;
    return {
      subtitle: line(time ? t('Checked in {{time}}', { time }) : t('Checked in'), place),
      short: time ? t('On shift since {{time}}', { time }) : t('On shift'),
      punch: {
        state: 'out',
        title: t('Check out'),
        subtitle: time ? line(t('On shift since {{time}}', { time }), minutes < 24 * 60 && formatMinutes(minutes, t)) : t('On shift'),
      },
    };
  }
  return {
    subtitle: t('Not checked in'),
    short: t('Not checked in'),
    punch: { state: 'in', title: t('Check in'), subtitle: line(photo && t('Photo needed'), place), icon: photo ? 'camera-outline' : undefined },
  };
}

/**
 * Rules saved on the phone by the attendance code: the photo rule and, when
 * there is exactly one, the assigned place. Reads storage only.
 */
export function useSavedRules() {
  const employee = useSelector(selectEmployeeCode);
  const photoOn = useFeatureEnabled(ATTENDANCE_FEATURES.PHOTO_UPLOAD);
  const [config, setConfig] = useState(null);
  useFocusEffect(useCallback(() => {
    let live = true;
    readAttendanceConfig().then((saved) => { if (live) setConfig(saved); });
    return () => { live = false; };
  }, []));
  const mine = config && config.employeeId === employee ? config : null;
  return {
    place: mine?.locations.length === 1 ? mine.locations[0]?.location : undefined,
    photo: photoOn && mine?.rules?.photo === 1,
    // The server does not send the shift yet (docs/claudion-2/api/home.md).
    shift: SAMPLE_DATA ? { from: '08:00', to: '17:00' } : null,
  };
}

/** The check-in on the company's clock, as the Attendance screen says it; "now" needs the same `offset`. Read again when `key` changes. */
export function useAttendanceState(key) {
  const checkin = useSelector(selectCheckin);
  const checkinTime = useSelector(selectCheckinTime);
  const location = useSelector(selectLocation);
  const offset = useServerOffset(key);
  const start = toDate(checkinTime);
  return { checkin, checkinTime: start && start.getTime() + offset, offset, place: checkin ? location?.locationName : undefined };
}

const STATUS = {
  open: ['Pending', 'warn'], pending: ['Pending', 'warn'], submitted: ['Pending', 'warn'], unpaid: ['Unpaid', 'warn'],
  draft: ['Pending', 'warn'], approved: ['Approved', 'ok'],
};
const keyOf = (item) => String(item?.status ?? '').trim().toLowerCase();

/** Requests that still wait for somebody. An approved expense waits to be paid. */
export function openRequests({ leaves = [], expenses = [] }, t, language) {
  const status = (item) => { const [label, tone] = STATUS[keyOf(item)]; return { label: t(label), tone }; };
  const isOpen = (item) => keyOf(item) in STATUS && keyOf(item) !== 'approved';
  return [
    ...leaves.filter(isOpen).map((item) => ({
      key: `leave-${item.name || item.from_date}`,
      leave: formatRange(item.from_date, item.to_date, language),
      title: line(t('Leave'), formatRange(item.from_date, item.to_date, language)),
      meta: line(item.leave_type, Number(item.total_leave_days) > 0 && t('{{count}} days', { count: Number(item.total_leave_days) })),
      status: status(item),
    })),
    ...expenses.filter((item) => keyOf(item) in STATUS).map((item) => ({
      key: `expense-${item.name || item.expense_date}`,
      title: line(t('Expense'), item.expense_type || item.title),
      meta: line(money(item.amount, item.currency, t), formatDay(item.expense_date, language)),
      status: status(item),
    })),
  ];
}

/** One line about HR. `requests` is null while nothing has been loaded. */
export function hrLine(requests, t, { compact } = {}) {
  if (!requests) return t('Leave, expenses and other requests');
  if (compact && requests[0]?.leave) return t('Leave {{range}} · pending', { range: requests[0].leave });
  return requests.length ? t('{{count}} requests in progress', { count: requests.length }) : t('No requests in progress');
}
