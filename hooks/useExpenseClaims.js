import { translateMessage, t, useTranslation } from '../localization';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { useMutation, useQuery } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { selectEmployeeCode } from '../redux/Slices/UserSlice';
import {
  createExpenseClaim,
  getExpenseClaims,
  uploadExpenseAttachment,
} from '../services/api';
import { claimMatchesQuery } from '../utils/expenseClaims';
import { hapticsMessage } from '../utils/HapticsMessage';
import { assertCapability, getCapabilitySnapshot } from '../services/capabilityPolicy';
import { getAuthSessionGeneration } from '../utils/authSessionGuard';

/** Claims revealed per "Load more" press. Unchanged from the classic screen. */
export const PAGE_SIZE = 5;

/**
 * The screen-level half of Expense Claims: the history query, the create
 * mutation with its follow-up attachment upload, and the client-side "load
 * more" cursor.
 *
 * Shared by the classic and modern screens so neither can drift from the other.
 * The query key, the sort, the `enabled` guard, the mutation's success path
 * (upload → refetch → Alert → reset the form) and every Alert string are lifted
 * verbatim from the original screen. The only thing dropped in the move is four
 * `console.log` debug lines that printed the raw create response and the picked
 * file; nothing observable changed.
 *
 * The form's own state lives in useExpenseClaimForm — the two are separate
 * because the classic UI puts the form in a child component and the modern UI
 * inlines it, and neither arrangement should force the other to re-render.
 */
export default function useExpenseClaims({ onSent, onFailed } = {}) {
  useTranslation();
  // 2.0 screens show the outcome themselves. Each callback replaces one Alert and
  // is told nothing about the cause. Read through a ref, so a new function per
  // render rebuilds nothing. It also runs when the screen was left while sending:
  // the caller must not navigate then.
  const outcome = useRef({});
  outcome.current = { onSent, onFailed };
  const actionGeneration = useRef(getAuthSessionGeneration()).current;
  const employeeCode = useSelector(selectEmployeeCode);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [resetFormFlag, setResetFormFlag] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');

  // The app is multi-tenant, so an attachment path from the server is only
  // resolvable against the URL this device was provisioned with. Read once here
  // rather than per card, which is what the classic <ExpenseCard> did.
  useEffect(() => {
    let cancelled = false;

    AsyncStorage.getItem('baseUrl').then(stored => {
      if (!cancelled) setBaseUrl(stored || '');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const {
    data: claims = [],
    isLoading: isFetching,
    isError,
    error,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ['expenseClaims', employeeCode],
    queryFn: async () => {
      const res = await getExpenseClaims();

      if (res?.error) {
        throw new Error(res.error);
      }

      return (res?.message || []).sort(
        (a, b) => new Date(b.expense_date) - new Date(a.expense_date),
      );
    },
    enabled: !!employeeCode,
  });

  const { mutate: addClaim, isPending: isCreating } = useMutation({
    mutationFn: async variables => {
      const capabilityScope = await assertCapability('expense_claim', { generation: actionGeneration });
      const response = await createExpenseClaim(variables, { capabilityScope });
      if (response?.error) throw new Error(response.error);
      return { response, capabilityScope };
    },
    onSuccess: async ({ response: res, capabilityScope }, variables) => {
      const docname = res?.id;

      try {
        if (variables.file_url && docname) {
          const upload = await uploadExpenseAttachment(variables.file_url, docname, { capabilityScope });
          if (upload?.error) throw new Error(upload.error);
        }
      } catch (e) {
        Alert.alert(t("Warning"), t("Expense created, but file upload failed."));
      }

      await getCapabilitySnapshot(capabilityScope);
      await refetch();

      hapticsMessage('success');
      if (outcome.current.onSent) {
        setResetFormFlag(prev => !prev);
        outcome.current.onSent();
        return;
      }
      Alert.alert(t("Success"), t("Expense claim submitted successfully!"), [
        {
          text: t("OK"),
          onPress: () => {
            setResetFormFlag(prev => !prev);
          },
        },
      ]);
    },
    onError: err => {
      hapticsMessage('error');
      if (outcome.current.onFailed) outcome.current.onFailed();
      else Alert.alert(t("Error"), translateMessage(err.message || t("Failed to create expense claim.")));
    },
  });

  /* ---------------------------------------------------------------------
   * Search
   *
   * Local, over the whole result set. That is not a compromise here: the
   * endpoint returns every claim in one response, so "the currently loaded
   * history" and "all of it" are the same list — there is no page of results
   * hiding on the server for a query to miss, and no new API call to make.
   *
   * Filtering happens *before* the page slice below, so a search runs over
   * everything and pagination then applies to the matches. Filtering the
   * already-sliced page instead would only ever search the five rows on screen.
   *
   * The classic screen never sets a query, so `filteredClaims` is `claims` for
   * it and every count and cursor below behaves exactly as it always did.
   * ------------------------------------------------------------------- */

  const [searchQuery, setSearchQuery] = useState('');

  const filteredClaims = useMemo(
    () =>
      searchQuery.trim()
        ? claims.filter(claim => claimMatchesQuery(claim, searchQuery, baseUrl))
        : claims,
    [claims, searchQuery, baseUrl],
  );

  // A new query starts at page one. Without this, searching after three pages
  // had been revealed would drop fifteen matches in at once, and clearing the
  // search would leave the cursor somewhere the user never scrolled to.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery]);

  /* ---------------------------------------------------------------------
   * Pagination
   *
   * The reveal itself is unchanged: one page is PAGE_SIZE more rows off the
   * array the query already holds. What is new is that `loadMore` can now be
   * called by a scroll position rather than only by a button press, and a
   * scroll fires it repeatedly — `onEndReached` can come in several times
   * before React has committed the last increment.
   *
   * `pending` blocks everything after the first call until `visibleCount`
   * actually changes, so a burst of end-of-list events advances exactly one
   * page. The classic screen's button is unaffected: one press was always one
   * page, and still is.
   * ------------------------------------------------------------------- */

  const total = filteredClaims.length;
  const hasMore = visibleCount < total;
  const pending = useRef(false);

  useEffect(() => {
    pending.current = false;
  }, [visibleCount]);

  const loadMore = useCallback(() => {
    if (pending.current || visibleCount >= total) return;
    pending.current = true;
    setVisibleCount(prev => prev + PAGE_SIZE);
  }, [visibleCount, total]);

  /**
   * Pull-to-refresh: back to the first page, then refetch.
   *
   * The cursor is reset *before* the request so the list can't briefly show
   * page four of a set that no longer has one. Only the modern screen calls
   * this — the classic screen has no pull gesture, and the mutation's own
   * post-submit `refetch()` deliberately keeps the cursor where it was.
   */
  const refresh = useCallback(() => {
    setVisibleCount(PAGE_SIZE);
    return refetch();
  }, [refetch]);

  const visibleClaims = filteredClaims.slice(0, visibleCount);

  return {
    employeeCode,
    baseUrl,

    // History
    claims,
    filteredClaims,
    visibleClaims,

    isFetching,
    // Surfaced for the modern screen, which tells "couldn't load" apart from
    // "nothing yet". The classic screen never read these and still renders its
    // "No expense claims yet." line for both, exactly as it always did.
    isError,
    error,
    refetch,
    isRefetching,
    refresh,

    // Search — local, and only ever driven by the modern screen
    searchQuery,
    setSearchQuery,
    isSearching: !!searchQuery.trim(),

    // Pagination — same client-side slice the classic screen used
    visibleCount,
    hasMore,
    loadMore,

    // Create
    addClaim,
    isCreating,
    resetFormFlag,
  };
}
