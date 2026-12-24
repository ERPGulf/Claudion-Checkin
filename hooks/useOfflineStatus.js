import { useTranslation } from '../localization';
import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { selectIsLoggedIn } from "../redux/Slices/AuthSlice";
import { selectBaseUrl, selectEmployeeCode } from "../redux/Slices/UserSlice";
import {
  addNetworkChangeListener,
  fetchIsOnline,
  isOnline as readIsOnline,
} from "../services/offline/NetworkListener";
import {
  addSyncListener,
  isSyncing as readIsSyncing,
  SYNC_PHASE,
} from "../services/offline/AttendanceSyncService";
import {
  addQueueChangeListener,
  getQueueCounts,
  getUnresolvedRows,
} from "../services/offline/AttendanceQueueService";
import {
  describeOfflineStatus,
  OFFLINE_PHASE,
  resolveOfflinePhase,
  STALE_PENDING_MS,
  SYNCED_VISIBLE_MS,
} from "../utils/offlineStatus";
import {
  addCapabilityListener,
  getOfflineCapability,
  hydrateOfflineCapability,
} from "../services/offline/offlineCapability";
import useOfflineSyncAlerts from "./useOfflineSyncAlerts";
import { selectFeatureSettings } from "../redux/Slices/FeatureSettingsSlice";
import {
  ATTENDANCE_FEATURES,
  isFeatureEnabled,
} from "../utils/featureSettings";
import { assertAttendanceQueueScope, captureAttendanceQueueScope, normalizeAttendanceTenantKey } from "../services/offline/attendanceQueueProvenance";
import { getAuthSessionGeneration } from "../utils/authSessionGuard";

const EMPTY_COUNTS = {
  pendingCount: 0, blockedCount: 0, rejectedCount: 0, reviewCount: 0,
  unresolvedCount: 0, awaitingServerCount: 0, oldestPendingAt: null,
};

/**
 * Drives the connectivity banner.
 *
 * Entirely event-driven — connectivity edges, sync lifecycle, queue changes —
 * with no polling. A banner that exists to reassure people about a background
 * process must not itself be a background process running a timer every second.
 *
 * The one timer is the success state retiring itself after two seconds, which is
 * a deliberate, bounded delay rather than a poll.
 */
export default function useOfflineStatus() {
  useTranslation();
  const isLoggedIn = useSelector(selectIsLoggedIn);
  const employeeCode = useSelector(selectEmployeeCode);
  const baseUrl = useSelector(selectBaseUrl);
  const identity = JSON.stringify([isLoggedIn, employeeCode, baseUrl, getAuthSessionGeneration()]);
  const identityRef = useRef(identity);
  identityRef.current = identity;
  const readSequence = useRef(0);
  const { enabled: alertsEnabled } = useOfflineSyncAlerts();
  const [capability, setCapability] = useState(() => getOfflineCapability());

  /**
   * Two different questions, deliberately kept apart and then combined:
   *
   *  - `capability` — CAN this server do offline attendance (does the bulk
   *    endpoint exist)? Learned by trying.
   *  - `adminEnabled` — SHOULD it, for this tenant? Declared by the admin.
   *
   * Either one saying no means no. They are reported through the single
   * `offlineSyncSupported` value the UI already understands, so every existing
   * consumer — the banner, the sync sheet, the Profile row — handles an
   * administratively disabled tenant with the copy it already has, rather than
   * needing a second "disabled" state threaded through all of them.
   */
  const adminEnabled = useSelector(state =>
    isFeatureEnabled(
      selectFeatureSettings(state),
      ATTENDANCE_FEATURES.OFFLINE_ATTENDANCE,
    ),
  );

  const [online, setOnline] = useState(() => readIsOnline());
  const [syncing, setSyncing] = useState(() => readIsSyncing());
  // Each count is named for what it means. They used to be one derived
  // `unsynced` shared by three callers wanting three different things, which is
  // exactly how a status added later breaks a consumer silently.
  const [countsState, setCounts] = useState({ identity, counts: EMPTY_COUNTS });
  const counts = countsState.identity === identity ? countsState.counts : EMPTY_COUNTS;
  const [justSyncedAt, setJustSyncedAt] = useState(null);

  const isMountedRef = useRef(true);
  const successTimerRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  const refreshCounts = useCallback(async () => {
    const request = ++readSequence.current;
    if (!isLoggedIn || !employeeCode) {
      if (isMountedRef.current) setCounts({ identity, counts: EMPTY_COUNTS });
      return;
    }

    try {
      const scope = await captureAttendanceQueueScope(employeeCode);
      if (scope.tenantKey !== normalizeAttendanceTenantKey(baseUrl)) return;
      const next = await getQueueCounts(employeeCode, scope);
      await assertAttendanceQueueScope(scope);
      if (!isMountedRef.current || identityRef.current !== identity || request !== readSequence.current ||
        scope.generation !== getAuthSessionGeneration()) return;
      setCounts({ identity, counts: {
        pendingCount: next?.pendingCount ?? 0,
        blockedCount: next?.blockedCount ?? 0,
        rejectedCount: next?.rejectedCount ?? 0,
        reviewCount: next?.reviewCount ?? 0,
        unresolvedCount: next?.unresolvedCount ?? 0,
        awaitingServerCount: next?.awaitingServerCount ?? 0,
        oldestPendingAt: next?.oldestPendingAt ?? null,
      } });
    } catch {
      // A queue read failing is not worth surfacing here — the banner's job is
      // reassurance, and a count it cannot get is better omitted than guessed.
    }
  }, [employeeCode, baseUrl, isLoggedIn, identity]);

  // Whether this server supports offline attendance at all.
  useEffect(() => {
    hydrateOfflineCapability()
      .then((value) => {
        if (isMountedRef.current) setCapability(value);
      })
      .catch(() => {});

    return addCapabilityListener((value) => {
      if (isMountedRef.current) setCapability(value);
    });
  }, []);

  // Connectivity. Seeded from a real fetch because the cached value can predate
  // the listener starting, and the banner's whole point is being correct at the
  // moment the user looks at it.
  useEffect(() => {
    let cancelled = false;

    fetchIsOnline()
      .then((value) => {
        if (!cancelled && isMountedRef.current) setOnline(value);
      })
      .catch(() => {});

    return addNetworkChangeListener((next) => {
      if (isMountedRef.current) setOnline(next);
    });
  }, []);

  // Sync lifecycle.
  useEffect(
    () =>
      addSyncListener(({ phase, summary }) => {
        if (!isMountedRef.current) return;

        if (phase === SYNC_PHASE.START) {
          setSyncing(true);
          setJustSyncedAt(null);
          return;
        }

        setSyncing(false);

        // Only celebrate something that actually landed. A run that only
        // produced retries or failures has nothing to say "All synced" about.
        const landed = (summary?.synced ?? 0) + (summary?.duplicates ?? 0);
        if (landed > 0) {
          setJustSyncedAt(Date.now());

          if (successTimerRef.current) clearTimeout(successTimerRef.current);
          successTimerRef.current = setTimeout(() => {
            if (isMountedRef.current) setJustSyncedAt(null);
          }, SYNCED_VISIBLE_MS);
        }

        refreshCounts();
      }),
    [refreshCounts],
  );

  // Queue depth. Also where "syncing" ends for a run that found nothing to send:
  // it announces no FINISH, only this change.
  useEffect(() => {
    const read = () => {
      setSyncing((was) => was && readIsSyncing());
      refreshCounts();
    };
    read();
    return addQueueChangeListener(read);
  }, [refreshCounts]);

  /**
   * Two reasons the administrator banner goes quiet, and neither hides a
   * correction — that one is the employee's to act on and always shows.
   *
   *  - The server has no offline endpoint at all. Then the banner is not a
   *    warning, it is a permanent property of the deployment that every
   *    employee sees forever and none of them can clear. The queue still keeps
   *    and retries the records, and Attendance History still shows each one.
   *  - The employee turned the alerts off in Profile.
   */
  const suppressAdminBanner = capability === false || !alertsEnabled;

  /**
   * The waiting phase turns on with the passage of time rather than an event, and
   * every other input here is edge-triggered — so without this the banner would
   * only notice an hour-old punch the next time something else happened to fire.
   * One timer, set for the exact moment the oldest row crosses the threshold and
   * for nothing else: not a poll, and it clears itself once the state is reached.
   */
  const [, setStaleTick] = useState(0);

  useEffect(() => {
    const { oldestPendingAt, pendingCount } = counts;
    if (!pendingCount || !Number.isFinite(oldestPendingAt)) return undefined;

    const remaining = oldestPendingAt + STALE_PENDING_MS - Date.now();
    if (remaining <= 0) return undefined;

    const timer = setTimeout(() => {
      if (isMountedRef.current) setStaleTick((value) => value + 1);
    }, remaining);

    return () => clearTimeout(timer);
  }, [counts]);

  const phase = resolveOfflinePhase({
    online,
    syncing,
    blocked: (suppressAdminBanner ? 0 : counts.blockedCount) + (counts.reviewCount ?? 0),
    rejected: counts.rejectedCount,
    pending: counts.pendingCount,
    // Suppressed with the administrator banner, and for the same reason: on a
    // tenant with no offline endpoint deployed, or for an employee who has
    // turned sync alerts off, a permanent notice about records nobody can move
    // is noise. A correction is never suppressed — that one is theirs to act on.
    oldestPendingAt: suppressAdminBanner ? null : counts.oldestPendingAt,
    justSyncedAt,
  });

  // Logged out there is no queue, no employee and nothing to sync, so a
  // connectivity banner would be noise on top of the login screen.
  const visible = isLoggedIn && phase !== OFFLINE_PHASE.HIDDEN;

  /**
   * The rows behind the banner, read on demand.
   *
   * Exposed here rather than queried by the component so the banner needs no
   * store access of its own — it is a presentational overlay, and the hook
   * already knows which employee it is describing.
   */
  const loadUnresolvedRows = useCallback(async () => {
    if (!isLoggedIn || !employeeCode) return [];
    try {
      const scope = await captureAttendanceQueueScope(employeeCode);
      if (scope.tenantKey !== normalizeAttendanceTenantKey(baseUrl)) return [];
      const rows = await getUnresolvedRows(employeeCode, scope);
      await assertAttendanceQueueScope(scope);
      return isMountedRef.current && identityRef.current === identity &&
        scope.generation === getAuthSessionGeneration() ? rows : [];
    } catch {
      return [];
    }
  }, [employeeCode, baseUrl, isLoggedIn, identity]);

  const content = visible
    ? describeOfflineStatus(phase, {
        pending: counts.pendingCount,
        blocked: counts.blockedCount,
        rejected: counts.rejectedCount,
        awaitingServer: counts.awaitingServerCount,
      })
    : null;

  return {
    visible,
    phase,
    online,
    syncing,
    content,
    /** Whether tapping the banner should open the detail sheet. */
    actionable: !!content?.actionable,
    /**
     * null until something has been learned; false = unavailable, either
     * because the server has no offline endpoint or because the administrator
     * has switched offline attendance off for this tenant.
     */
    offlineSyncSupported: adminEnabled ? capability : false,
    adminBannerSuppressed: suppressAdminBanner && counts.blockedCount > 0,
    ...counts,
    refreshCounts,
    loadUnresolvedRows,
  };
}
