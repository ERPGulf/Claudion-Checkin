import React, { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import { useFeatureEnabled } from '../../../hooks/useFeatureSettings';
import useRequestHistory from '../../../hooks/useRequestHistory';
import { getExpenseClaims } from '../../../services/api/expense.service';
import { getLeaveApplications } from '../../../services/api/leave.service';
import { FEATURES } from '../../../utils/featureSettings';
import { SAMPLE_DATA } from '../../flags';
import { useModules } from '../../navigation/modules';
import { useT } from '../../strings';
import HomeView from './HomeView';
import sampleCards from './sample';
import { attendanceCard, hrLine, openRequests, useAttendanceState, useSavedRules } from './summary';

const none = async () => ({ message: [] });

export const greetingKey = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');

export default function Home() {
  const { t, language } = useT();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const modules = useModules();
  const state = useAttendanceState();
  const rules = useSavedRules();

  // Home never unmounts: the greeting and the time on shift follow the clock.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!focused) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [focused]);

  // Same cache entries as the Leave and Expense screens. A switched-off feature
  // is never asked for: its request would be refused.
  const canLeave = useFeatureEnabled(FEATURES.LEAVE_REQUEST);
  const canExpense = useFeatureEnabled(FEATURES.EXPENSE_CLAIM);
  const leaves = useRequestHistory({ queryKey: canLeave ? 'leaveApplications' : 'off', fetcher: canLeave ? getLeaveApplications : none, sortBy: 'posting_date' });
  const expenses = useRequestHistory({ queryKey: canExpense ? 'expenseClaims' : 'off', fetcher: canExpense ? getExpenseClaims : none, sortBy: 'expense_date' });

  const { refetch: refetchLeaves } = leaves;
  const { refetch: refetchExpenses } = expenses;
  useFocusEffect(useCallback(() => {
    // Joins the request the first mount already started instead of sending a second one.
    refetchLeaves({ cancelRefetch: false });
    refetchExpenses({ cancelRefetch: false });
  }, [refetchLeaves, refetchExpenses]));

  const loaded = !leaves.isLoading && !expenses.isLoading && !leaves.isError && !expenses.isError;
  const requests = loaded ? openRequests({ leaves: leaves.items, expenses: expenses.items }, t, language) : null;
  const compact = modules.length > 2;
  const sample = SAMPLE_DATA ? sampleCards(t) : {};

  return (
    <HomeView
      greeting={t(greetingKey(new Date(now).getHours()))}
      modules={modules}
      go={navigation.navigate}
      cards={{
        ...sample,
        attendance: attendanceCard({ ...rules, ...state, place: state.place || rules.place, now }, t, language),
        hr: { subtitle: hrLine(requests, t, { compact }), rows: compact ? [] : (requests || []).slice(0, 2), notice: compact ? undefined : sample.notice, canLeave, canExpense },
      }}
    />
  );
}
