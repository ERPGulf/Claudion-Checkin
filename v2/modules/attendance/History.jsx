/* eslint-disable react/prop-types */
import React, { useEffect, useMemo, useState } from 'react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import useAttendanceHistory from '../../../hooks/useAttendanceHistory';
import { parseLogTime } from '../../../utils/attendanceHistory';
import { getServerOffset } from '../../../utils/serverClock';
import { SAMPLE_DATA } from '../../flags';
import { useT } from '../../strings';
import { formatClock, formatDay } from '../../format';
import { buildDays, dayKey, formatDuration, monthKey, shiftOn, totals, weekBars, weekDates } from './day';
import HistoryView from './HistoryView';
import { useNow } from './parts';
import readPolicy from './policy';
import { PLACE, SHIFT, WORK_DAYS } from './sample';
import useOnline from './useOnline';

const monthStart = (value) => new Date(new Date(value).getFullYear(), new Date(value).getMonth(), 1);
const shiftMonth = (month, by) => new Date(month.getFullYear(), month.getMonth() + by, 1);
const HOURS = SAMPLE_DATA ? SHIFT : undefined;

/** When the saved list came from the server. `when` picks the sentence; see HistoryView. */
function describeUpdate(at, language) {
  if (!at) return null;
  const time = formatClock(at);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return { when: 'today', time };
  return days === 1 ? { when: 'yesterday', time } : { when: 'on {{date}}', date: formatDay(at, language), time };
}

/** Route `Attendance history` and the History tab. Punches still on the phone are part of the list. `view` draws the page. */
export default function History({ tabbed, view: Page = HistoryView }) {
  const { t, language } = useT();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const history = useAttendanceHistory();
  const { employeeCode, records, data, isLoading, isError, hasNextPage, isFetchingNextPage, loadMore, refetch, refreshAll } = history;
  const [online] = useOnline();
  const [pulling, setPulling] = useState(false);
  const [place, setPlace] = useState('');
  const [offset, setOffset] = useState(0);
  const now = useNow(offset, 60000);
  const [month, setMonth] = useState(() => monthStart(Date.now()));
  const updatedAt = useQueryClient().getQueryState(['attendanceHistory', employeeCode])?.dataUpdatedAt;

  useEffect(() => {
    getServerOffset().then(setOffset);
    readPolicy().then(({ places }) => setPlace(places.length === 1 ? places[0]?.location || '' : '')).catch(() => {});
  }, []);

  const days = useMemo(() => buildDays(records, now), [records, now]);
  const shown = useMemo(() => days.filter(({ key }) => key.startsWith(monthKey(month))), [days, month]);

  // Pages arrive newest record first, so a month is complete once a page ends before it.
  const oldest = parseLogTime(data?.pages?.flat().at(-1)?.creation);
  const complete = !!data && (!hasNextPage || (!!oldest && oldest < month));
  useEffect(() => {
    if (focused && online && !complete && !isError && !isFetchingNextPage) loadMore();
  }, [focused, online, complete, isError, isFetchingNextPage, loadMore]);

  const current = monthKey(month) === monthKey(now);
  const week = weekDates(now).map(dayKey);
  const inWeek = days.filter(({ key }) => week.includes(key));
  const sum = totals(shown, HOURS);
  const dayTarget = HOURS ? (shiftOn(now, HOURS).end - shiftOn(now, HOURS).start) / 60000 : null;
  const older = days.length > 0 && days.at(-1).date < month;

  let state = 'ready';
  if (!records.length) state = data ? 'empty' : isLoading ? 'loading' : 'error';
  else if (!online) state = 'offline';

  return (
    <Page
      state={state}
      tabbed={tabbed}
      place={place}
      dayPlace={SAMPLE_DATA ? PLACE : undefined}
      now={now}
      hours={HOURS}
      month={month}
      onPrevious={hasNextPage || older ? () => setMonth(shiftMonth(month, -1)) : undefined}
      onNext={current ? undefined : () => setMonth(shiftMonth(month, 1))}
      week={current ? { minutes: inWeek.reduce((total, { minutes }) => total + minutes, 0), target: dayTarget && dayTarget * WORK_DAYS.length, dayTarget, bars: weekBars(days, now, { hours: HOURS, workDays: HOURS && WORK_DAYS }) } : null}
      stats={complete ? [
        { label: t('Days worked'), value: sum.count },
        HOURS ? { label: t('Late'), value: sum.late, unit: t('days (unit)', { count: sum.late }) } : { label: t('Worked'), value: formatDuration(sum.minutes, t) },
        HOURS ? { label: t('Overtime'), value: `${Math.floor(sum.overtime / 60)}:${String(sum.overtime % 60).padStart(2, '0')}`, unit: t('h') } : null,
      ].filter(Boolean) : isError ? null : 'loading'}
      days={shown}
      stale={isError}
      loadingOlder={!complete && !isError}
      updated={describeUpdate(updatedAt, language)}
      saved={{ week: inWeek, earlier: days.filter(({ key }) => !week.includes(key)) }}
      onOpen={({ key }) => navigation.navigate('Attendance day', { day: key })}
      onRetry={refetch}
      onBack={navigation.goBack}
      refreshing={pulling}
      onRefresh={() => {
        setPulling(true);
        refreshAll().finally(() => setPulling(false));
      }}
    />
  );
}
