import React, { useEffect, useMemo, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import useAttendanceHistory from '../../../hooks/useAttendanceHistory';
import { useFeatureEnabled } from '../../../hooks/useFeatureSettings';
import { getTodayBreaks } from '../../../services/api/attendance.service';
import { SYNC_STATUS } from '../../../utils/attendanceHistory';
import { ATTENDANCE_FEATURES } from '../../../utils/featureSettings';
import { getServerOffset } from '../../../utils/serverClock';
import { SAMPLE_DATA } from '../../flags';
import { useT } from '../../strings';
import { askForCorrection } from '../requests/punches';
import { buildDays, dayKey, dayStatus, toBreakPunches, toPunch } from './day';
import DayView from './DayView';
import { useNow } from './parts';
import { PLACE, SHIFT } from './sample';

/** Route `Attendance day`, params { day: 'YYYY-MM-DD' }. Reads the same list as History. */
export default function Day() {
  const { t } = useT();
  const navigation = useNavigation();
  const { day: key } = useRoute().params;
  const { records, employeeCode, isLoading } = useAttendanceHistory();
  const breaksOn = useFeatureEnabled(ATTENDANCE_FEATURES.EMPLOYEE_CHECKIN_BREAK);
  const [offset, setOffset] = useState(0);
  useEffect(() => { getServerOffset().then(setOffset); }, []);
  const now = useNow(offset, 60000);
  const day = useMemo(() => buildDays(records, now).find((item) => item.key === key), [records, now, key]);

  // The server answers for today only, whatever the date.
  const { data: breaks } = useQuery({
    queryKey: ['attendanceTodayBreaks', employeeCode, key],
    queryFn: () => getTodayBreaks(employeeCode, key.split('-').reverse().join('-')),
    enabled: !!employeeCode && breaksOn && key === dayKey(now),
  });

  const punches = day ? [...day.rows.map((row) => toPunch(row, t)), ...toBreakPunches(breaks?.breaks, t)].sort((a, b) => a.at - b.at) : [];
  const refused = day?.rows.find(({ syncStatus }) => syncStatus === SYNC_STATUS.NEEDS_CORRECTION);
  let onCorrect;
  if (refused) onCorrect = () => askForCorrection({ id: refused.localId, action: refused.out ? 'checkout' : 'checkin', timestamp: refused.time });
  else if (SAMPLE_DATA) onCorrect = () => navigation.navigate('Missed punch', { day: key });

  return (
    <DayView
      date={new Date(`${key}T00:00:00`)}
      day={day}
      loading={isLoading}
      status={day && dayStatus(day, SAMPLE_DATA ? SHIFT : undefined, t)}
      place={SAMPLE_DATA ? PLACE : undefined}
      punches={punches}
      breakMinutes={breaks?.total_minutes}
      verified={SAMPLE_DATA ? punches.length : undefined}
      onCorrect={onCorrect}
      onOpenPunch={(id) => navigation.navigate('Punch detail', { id })}
      onBack={navigation.goBack}
    />
  );
}
