import { useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFeaturesEnabled } from '../../../hooks/useFeatureSettings';
import useRequestHistory from '../../../hooks/useRequestHistory';
import { getExpenseClaims, getLeaveApplications } from '../../../services/api';
import { getLoanApplications } from '../../../services/api/loanApplication.service';
import { FEATURES } from '../../../utils/featureSettings';
import { useT } from '../../strings';
import { describe } from './requests';

// The query keys are those of the form hooks, so a request that was just sent is
// in the list without another call.
const LISTS = [
  ['leave', FEATURES.LEAVE_REQUEST, { queryKey: 'leaveApplications', fetcher: getLeaveApplications, sortBy: 'posting_date' }],
  ['expense', FEATURES.EXPENSE_CLAIM, { queryKey: 'expenseClaims', fetcher: getExpenseClaims, sortBy: 'expense_date' }],
  ['loan', FEATURES.LOAN_APPLICATION, { queryKey: 'loanApplications', fetcher: getLoanApplications, sortBy: 'posting_date' }],
];
const PATHS = LISTS.map(([, path]) => path);
// A feature that is switched off is never asked for.
const OFF = { queryKey: 'hrOff', fetcher: async () => ({ message: [] }) };
/** The server returns at most this many leave and loan records, so a full page has no honest total. */
const PAGE = 20;

export default function useHrRequests() {
  const { t, language } = useT();
  const on = useFeaturesEnabled(PATHS);
  const pick = ([, path, query]) => (on[path] ? query : OFF);
  const leaves = useRequestHistory(pick(LISTS[0]));
  const expenses = useRequestHistory(pick(LISTS[1]));
  const loans = useRequestHistory(pick(LISTS[2]));
  const all = [leaves, expenses, loans];
  const [pulling, setPulling] = useState(false);

  const rows = useMemo(
    () => [leaves.items, expenses.items, loans.items]
      .flatMap((items, i) => items.map((item) => describe(LISTS[i][0], item, t, language)))
      .sort((a, b) => (b.from || 0) - (a.from || 0)),
    [leaves.items, expenses.items, loans.items, t, language],
  );
  const retry = () => Promise.all(all.filter((list) => list.isError).map((list) => list.refetch()));
  return {
    rows,
    loading: all.some((list) => list.isLoading),
    failed: all.some((list) => list.isError),
    complete: leaves.items.length < PAGE && loans.items.length < PAGE,
    retry,
    refreshing: pulling,
    onRefresh: async () => {
      setPulling(true);
      try { await Promise.all(all.map((list) => list.refetch())); } finally { setPulling(false); }
    },
  };
}

/** Attachment paths from the server are relative to the company's own address. */
export function useBaseUrl() {
  const [baseUrl, setBaseUrl] = useState('');
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem('baseUrl').then((stored) => { if (live) setBaseUrl(stored || ''); });
    return () => { live = false; };
  }, []);
  return baseUrl;
}
