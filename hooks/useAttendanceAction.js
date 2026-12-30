import { translateMessage, t, useTranslation } from '../localization';
import { useEffect, useState, useRef, useCallback } from "react";
import { Alert } from "react-native";
import { useDispatch, useSelector, useStore } from "react-redux";
import Toast from "react-native-toast-message";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { format } from "date-fns";
import {
  setCheckin,
  setCheckout,
  resetCheckin,
  setBreakMinutes,
  setBreakStatus,
  setWorkedHours,
} from "../redux/Slices/AttendanceSlice";

import { updateDateTime } from "../utils/TimeServices";
import { hapticsMessage } from "../utils/HapticsMessage";
import { saveTokens } from "../services/api/apiClient";
import {
  userCheckIn,
  getAttendanceStatus,
  getDailyWorkedHours,
  getMonthlyWorkedHours,
  getServerTime,
  employeeBreak,
  getTodayBreaks,
} from "../services/api/attendance.service";
import {
  getPersistedSessionTimes,
  resolveActiveSessionStart,
} from "../utils/attendanceSession";
import {
  publishCurrentSession,
  reconcileSessionFromServer,
  SESSION_ORIGIN,
  SESSION_STATUS,
  TRANSITION_RESULT,
} from "../utils/attendanceSessionState";
import {
  selectAutoAttendanceOperational,
  selectAutoAttendanceFullActions,
} from "../redux/Slices/AutoAttendanceSlice";
import {
  getQueueCounts,
} from "../services/offline/AttendanceQueueService";
import { createManualAttendanceContext, performManualAttendanceTransition, assertManualAttendanceCurrent } from "../services/offline/ManualAttendanceService";
import { resolveNearestOffice } from "../services/offline/offlineAttendanceGate";
import { formatOfflineTimestamp, normalizeAttendanceStatusClock } from "../utils/serverClock";
import { captureAttendanceQueueScope, assertAttendanceQueueScope } from "../services/offline/attendanceQueueProvenance";
import { addSyncListener, SYNC_PHASE } from '../services/offline/AttendanceSyncService';
import { addReconnectListener } from "../services/offline/NetworkListener";
import { describeHttpFailure } from "../utils/httpDiagnostics";
import { selectFeatureSettings } from "../redux/Slices/FeatureSettingsSlice";
import { resolveManualAttendanceLocationPolicy } from "../services/manualAttendanceLocationPolicy";
import {
  ATTENDANCE_FEATURES,
  isFeatureEnabled,
} from "../utils/featureSettings";

/**
 * All Attendance Action behaviour: session/break state, the location gate, the
 * status polling and every handler.
 *
 * Extracted verbatim from the original screen so the classic and modern screens
 * are pure presentation over one shared implementation — there is no second copy
 * of the attendance rules to keep in step. Header setup deliberately stays in
 * the screens, since that is the one thing the two do differently.
 */
const BREAK_LIMIT_MS = 2 * 60 * 60 * 1000; // 2 hours

/** Today as YYYY-MM-DD. The server reads DD-MM-YYYY month-first on days 1-12. */
const getTodayString = () => format(new Date(), "yyyy-MM-dd");

export default function useAttendanceAction() {
  const { language, direction, isRTL } = useTranslation();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const store = useStore();
  const checkin = useSelector((state) => state.attendance.checkin);
  const checkinTime = useSelector((state) => state.attendance.checkinTime);
  const checkinLocation = useSelector((state) => state.attendance.location);
  const userDetails = useSelector((state) => state.user.userDetails);
  const breakMinutes = useSelector((state) => state.attendance.breakMinutes);
  const sessionOrigin = useSelector((state) => state.attendance.sessionOrigin);
  // Monitoring has to be running (configured by the employer AND established
  // natively, with permission) and the policy has to cover attendance actions
  // before the geofence will close this session — otherwise promising an
  // automatic check-out would be a lie.
  const autoMonitoringActive = useSelector(selectAutoAttendanceOperational);
  const featureSettings = useSelector(selectFeatureSettings);
  const autoActionsEnabled =
    useSelector(selectAutoAttendanceFullActions) && autoMonitoringActive &&
    isFeatureEnabled(featureSettings, ATTENDANCE_FEATURES.AUTO_ATTENDANCE);
  const employeeCode = userDetails?.employeeCode;
  // Manual tenant restrictions add to mandatory employee restrictions.
  // Tenant geo zero additionally vetoes automatic attendance; other tenant geo
  // level meanings remain unresolved and do not alter manual location rules.
  const breakFeatureEnabled = isFeatureEnabled(
    featureSettings,
    ATTENDANCE_FEATURES.EMPLOYEE_CHECKIN_BREAK,
  );
  const photoUploadEnabled = isFeatureEnabled(
    featureSettings,
    ATTENDANCE_FEATURES.PHOTO_UPLOAD,
  );
  const offlineAttendanceEnabled = isFeatureEnabled(
    featureSettings,
    ATTENDANCE_FEATURES.OFFLINE_ATTENDANCE,
  );
  // Timers and confirmation callbacks can outlive the render that created them.
  const isBreakEnabled = useCallback(() => isFeatureEnabled(
    selectFeatureSettings(store.getState()),
    ATTENDANCE_FEATURES.EMPLOYEE_CHECKIN_BREAK,
  ), [store]);
  const [refresh, setRefresh] = useState(false);
  const [dateTime, setDateTime] = useState(null);
  const [inTarget, setInTarget] = useState(true);
  const [ready, setReady] = useState(false);
  const [distanceInfo, setDistanceInfo] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [restrictLocation, setRestrictLocation] = useState(0);
  const [unrestrictedCheckout, setUnrestrictedCheckout] = useState(0);
  const [restrictionLoaded, setRestrictionLoaded] = useState(false);
  const [onBreak, setOnBreak] = useState(false);
  const [breakStartTime, setBreakStartTime] = useState(null);
  const breakTriggeredRef = useRef(false);
  const isMountedRef = useRef(true);
  const [breakCompleted, setBreakCompleted] = useState(false);
  const [monthlyCapMessage, setMonthlyCapMessage] = useState("");
  const [devBreakMockMode, setDevBreakMockMode] = useState(false);
  const isBreakCompleted = (breakData) => {
    if (!breakData?.breaks?.length) return false;

    const hasIn = breakData.breaks.some((b) => b.start);
    const hasOut = breakData.breaks.some((b) => b.end);

    return hasIn && hasOut;
  };
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Load location restriction
  useEffect(() => {
    const loadRestriction = async () => {
      const r = await AsyncStorage.getItem("restrict_location");
      const u = await AsyncStorage.getItem("unrestricted_checkout_location");
      if (!isMountedRef.current) return;
      setRestrictLocation(Number(r) || 0);

      setUnrestrictedCheckout(Number(u) || 0);
      setRestrictionLoaded(true);
    };
    loadRestriction();
  }, []);

  /** Mirrors a session record from the state machine into Redux. */
  const syncUiToSession = useCallback(
    (session, location = store.getState().attendance.location) => {
      if (session?.status === SESSION_STATUS.CHECKED_IN) {
        dispatch(
          setCheckin({
            checkinTime: session.startedAt,
            location,
            sessionOrigin: session.origin,
          }),
        );
        return;
      }

      dispatch(setCheckout({ checkoutTime: session?.endedAt ?? Date.now() }));
    },
    [dispatch, store],
  );

  /**
   * Paints the UI from the durable local record — the device's own answer to
   * "am I checked in?", which does not depend on a request succeeding.
   *
   * Only ever opens the session in Redux, never closes it: the callers below use
   * this when the server's answer is not admissible evidence, and in that
   * situation the absence of a session is not a fact either.
   */
  const mirrorLocalSession = useCallback((scope) => publishCurrentSession({
    ...(scope ? { assertCurrent: () => assertAttendanceQueueScope(scope) } : {}),
    publish: session => {
      if (session.status === SESSION_STATUS.CHECKED_IN) syncUiToSession(session);
    },
  }), [syncUiToSession]);

  const syncCheckinFromStatus = useCallback(
    async (status, fetchedAt, scope) => {
      if (scope) {
        await assertAttendanceQueueScope(scope);
        status = await normalizeAttendanceStatusClock(status, scope);
        await assertAttendanceQueueScope(scope);
      }
      // The status request never reached the server, so it says nothing about
      // the session and must not be used to close one. Without this an offline
      // check-in was reverted the moment this screen refocused: the UI went back
      // to "Check in", the durable record went CHECKED_OUT, a second tap queued a
      // duplicate punch, and a later geofence EXIT found no session to close.
      if (status?.unavailable) {
        await mirrorLocalSession(scope);
        return;
      }

      const { checkinStartTime, lastCheckoutTime } =
        await getPersistedSessionTimes();

      const resolvedStart = resolveActiveSessionStart({
        status,
        storedCheckinStartTime: checkinStartTime,
        reduxCheckinTime: checkinTime,
        lastCheckoutTime,
      });

      // The server answered, and it said there is no open session — but it
      // cannot have seen punches still sitting in the outbox, so that answer is
      // not evidence about them. This is the reconnect race, and it is nastier
      // than the offline case because everything looks healthy: the network is
      // back, the request succeeds, and it legitimately returns "checked out"
      // simply because the drain has not uploaded the check-in yet. Reconciling
      // on it closes the session, the button flips back to "Check in", and the
      // next tap files a duplicate at a fresh timestamp — a different dedupe key,
      // so the UNIQUE index does not catch it either.
      //
      // Only the closing direction needs this. A queued check-OUT cannot be
      // undone by a stale "still checked in", because `reconcileSessionFromServer`
      // already rejects a start that predates `lastCheckoutTime`.
      if (!resolvedStart) {
        // Fail open. A queue read that throws must not abort the whole status
        // sync — reconciling is the pre-existing behaviour and the safer default
        // when the outbox cannot be inspected, since a database that cannot be
        // read is also one nothing could have been queued into.
        // `awaitingServerCount`, NOT the total unresolved: it excludes REJECTED
        // rows on purpose. The server has already refused those, so its "no open
        // session" is correct about them and must be allowed to close the
        // session — counting them would hold a session open forever on the
        // strength of a punch that will never land.
        const awaitingServer = await getQueueCounts(employeeCode, scope)
          .then((counts) => counts?.awaitingServerCount ?? 0)
          .catch((error) => {
            console.log("Queue count failed, reconciling anyway:", describeHttpFailure(error));
            return 0;
          });

        if (awaitingServer > 0) {
          const session = await mirrorLocalSession(scope);
          if (session.status === SESSION_STATUS.CHECKED_IN) return;
        }
      }

      // Push the server's verdict into the session state machine before
      // mirroring it into Redux, so the geofence listeners — which read the
      // machine, not Redux — agree with what this screen is showing.
      //
      // `fetchedAt` is when the status request went out: it stops this stale
      // snapshot from closing a session that the geofence opened while the
      // request was still in flight.
      await reconcileSessionFromServer({
        activeStartedAt: resolvedStart,
        fetchedAt,
        ...(scope ? { assertCurrent: () => assertAttendanceQueueScope(scope) } : {}),
      });
      await publishCurrentSession({
        ...(scope ? { assertCurrent: () => assertAttendanceQueueScope(scope) } : {}),
        publish: session => {
          if (session.status === SESSION_STATUS.CHECKED_IN) syncUiToSession(session);
          else dispatch(resetCheckin());
        },
      });
    },
    [checkinTime, dispatch, employeeCode, mirrorLocalSession, syncUiToSession],
  );

  useEffect(() => {
    const loadCheckinStatus = async () => {
      try {
        // Captured before the request so a session opened while it is in flight
        // is recognised as newer than the response.
        const fetchedAt = Date.now();
        const scope = await captureAttendanceQueueScope(employeeCode);
        const res = await getAttendanceStatus({ syncScope: scope });

        if (!isMountedRef.current) return;

        await syncCheckinFromStatus(res, fetchedAt, scope);
      } catch (e) {
        console.log("Status sync error:", describeHttpFailure(e));
      }
    };

    if (employeeCode) {
      loadCheckinStatus();
    }
  }, [employeeCode, syncCheckinFromStatus]);

  const fetchStatusAndLocation = useCallback(async () => {
    try {
      setReady(false);

      // if (restrictLocation === 0) {
      //   setInTarget(true);
      //   setDistanceInfo(null);
      //   setReady(true);
      //   return;
      // }

      // Resolved from the cached configuration when there is no connection.
      // This used to be `getOfficeLocation`, a network call, whose failure left
      // `inTarget` false — which disables the check-in button under
      // `restrict_location`, putting offline attendance out of reach on exactly
      // the tenants that need it. A permission denial still throws.
      const nearest = await resolveNearestOffice(employeeCode);
      if (!isMountedRef.current) return;
      if (!nearest) {
        setInTarget(false);
        setDistanceInfo(null);
        setReady(true);
        return;
      }

      setInTarget(nearest.withinRadius);
      setDistanceInfo(nearest);
      setReady(true);
    } catch (error) {
      if (!isMountedRef.current) return;
      Toast.show({
        type: "error",
        text1: t("Location error"),
        text2: translateMessage(error.message),
      });
      setInTarget(false);
      setReady(true);
    }
  }, [restrictLocation, employeeCode]);

  // Fetch GPS on mount
  useEffect(() => {
    if (restrictionLoaded && employeeCode) fetchStatusAndLocation();
  }, [restrictionLoaded, employeeCode, fetchStatusAndLocation]);

  // Update date & time every 10 seconds
  useEffect(() => {
    const loadServerTime = async () => {
      // `getServerTime` was previously called bare: offline it rejects, the
      // rejection escapes the interval callback unhandled, and the row renders
      // blank forever. A clock is the one thing on this screen the device can
      // always answer, so it falls back to the device clock corrected by the
      // last measured server offset — the same value a queued punch is stamped
      // with, so the row and the record agree.
      try {
        const server = await getServerTime();
        if (!isMountedRef.current) return;
        if (server) {
          setDateTime(server);
          return;
        }
      } catch {
        // Fall through to the local clock.
      }

      const local = await formatOfflineTimestamp();
      if (!isMountedRef.current) return;
      setDateTime(local);
    };

    loadServerTime();
    const intervalId = setInterval(loadServerTime, 10000);
    return () => clearInterval(intervalId);
  }, []);

  /**
   * Dispatches today + monthly worked hours and break minutes to Redux.
   * Avoids duplicating three identical Promise.all blocks across handlers.
   */
  const latestTotalsRunRef = useRef(0);
  const refreshAttendanceData = useCallback(async (scope) => {
    if (scope) await assertAttendanceQueueScope(scope);
    const todayStr = getTodayString();
    const now = new Date();
    const run = ++latestTotalsRunRef.current;
    const options = scope ? [{ syncScope: scope }] : [];
    const [todayWorked, monthlyWorked, breakData] = await Promise.all([
      getDailyWorkedHours(employeeCode, todayStr, ...options),
      getMonthlyWorkedHours(
        employeeCode,
        now.getMonth() + 1,
        now.getFullYear(),
        ...options,
      ),
      isBreakEnabled() ? getTodayBreaks(employeeCode, todayStr, ...options) : null,
    ]);

    if (scope) await assertAttendanceQueueScope(scope);
    // A slow older reply must not replace what a newer request has shown.
    if (run !== latestTotalsRunRef.current) return null;
    dispatch(setWorkedHours({ today: todayWorked, monthly: monthlyWorked, date: todayStr }));
    if (breakData && isBreakEnabled()) {
      dispatch(setBreakMinutes(breakData.total_break_minutes ?? 0));
    }

    return isBreakEnabled() ? breakData : null;
  }, [dispatch, employeeCode, isBreakEnabled]);

  // Totals that could not be read offline would otherwise wait for the next focus.
  // Queued punches reach the server after the reconnect, so their delivery counts too.
  useEffect(() => {
    if (!employeeCode) return undefined;
    const refresh = async () => {
      try {
        await refreshAttendanceData(await captureAttendanceQueueScope(employeeCode));
      } catch (e) {
        console.log("Reconnect totals error:", describeHttpFailure(e));
      }
    };
    const stopReconnect = addReconnectListener(refresh);
    const stopSync = addSyncListener(({ phase, summary }) => {
      if (phase === SYNC_PHASE.FINISH && (summary?.synced || summary?.duplicates)) refresh();
    });
    return () => { stopReconnect(); stopSync(); };
  }, [employeeCode, refreshAttendanceData]);

  /**
   * Syncs onBreak / breakStartTime state from a breakData response object.
   */

  const syncBreakState = useCallback(async (breakData) => {
    if (!breakData || !isBreakEnabled()) return;
    const lastBreak = breakData?.breaks?.find((b) => !b.end || b.end === null);

    if (!lastBreak) {
      setOnBreak(false);
      setBreakStartTime(null);
      await AsyncStorage.removeItem("breakStartTime"); // ✅ keep storage clean
      return;
    }

    const isOpen =
      !lastBreak.end || lastBreak.end === "" || lastBreak.end === null;

    setOnBreak(isOpen);

    if (isOpen) breakTriggeredRef.current = false;

    const savedTime = await AsyncStorage.getItem("breakStartTime");
    if (!isMountedRef.current || !isBreakEnabled()) return;

    if (savedTime) {
      setBreakStartTime(parseInt(savedTime));
    } else {
      const backendTime = new Date(lastBreak.start).getTime();
      setBreakStartTime(backendTime);

      await AsyncStorage.setItem("breakStartTime", backendTime.toString());
    }
  }, [isBreakEnabled]);

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", async () => {
      try {
        if (!employeeCode) return;

        // ✅ 1. FIRST: sync attendance status
        const fetchedAt = Date.now();
        const scope = await captureAttendanceQueueScope(employeeCode);
        const res = await getAttendanceStatus({ syncScope: scope });


        if (!isMountedRef.current) return;

        await syncCheckinFromStatus(res, fetchedAt, scope);

        // ✅ 2. THEN: fetch totals
        const breakData = await refreshAttendanceData(scope);

        if (!isMountedRef.current) return;
        if (breakData) setBreakCompleted(isBreakCompleted(breakData));

        syncBreakState(breakData);
      } catch (e) {
        console.log("Focus sync error:", describeHttpFailure(e));
      }
    });

    return unsubscribe;
  }, [
    navigation,
    employeeCode,
    refreshAttendanceData,
    syncBreakState,
    syncCheckinFromStatus,
  ]);

  useEffect(() => {
    const loadBreak = async () => {
      if (!employeeCode || !isBreakEnabled()) return;
      const saved = await AsyncStorage.getItem("breakStartTime");
      if (!isBreakEnabled()) return;
      const breakData = await getTodayBreaks(employeeCode, getTodayString());
      if (!isMountedRef.current || !isBreakEnabled()) return;
      if (breakData) setBreakCompleted(isBreakCompleted(breakData));

      if (saved) {
        const parsedTime = parseInt(saved);

        setBreakStartTime(parsedTime);
        setOnBreak(true);
      }
    };

    loadBreak();
  }, [employeeCode, breakFeatureEnabled, isBreakEnabled]);

  // Only the 2-hour auto-end lives here. The visible clock is <BreakClock>,
  // which ticks on its own — a per-second state update in this hook used to
  // re-render the whole Attendance Action screen for the length of a break.
  useEffect(() => {
    if (!breakFeatureEnabled || !onBreak || !breakStartTime) return;

    const interval = setInterval(async () => {
      if (!isBreakEnabled()) return;
      const diff = Date.now() - breakStartTime;

      if (diff >= BREAK_LIMIT_MS && !breakTriggeredRef.current) {
        breakTriggeredRef.current = true;

        try {
          const response = await employeeBreak({ employeeCode, type: "OUT" });
          if (response?.allowed === false || !isBreakEnabled()) return;
          await AsyncStorage.removeItem("breakStartTime");

          if (!isMountedRef.current) return;
          setOnBreak(false);
          setBreakStartTime(null);
          setBreakCompleted(true);

          const breakData = await getTodayBreaks(
            employeeCode,
            getTodayString(),
          );
          if (!isMountedRef.current || !isBreakEnabled()) return;
          if (breakData) dispatch(setBreakMinutes(breakData.total_break_minutes ?? 0));

          Alert.alert(
            t("Break Ended"),
            t("2-hour break limit reached. Break automatically stopped."),
          );
        } catch {
          Alert.alert(t("Error"), t("Auto break end failed"));
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [onBreak, breakStartTime, dispatch, employeeCode, breakFeatureEnabled, isBreakEnabled]);

  const handleDirectCheckInOut = useCallback(
    async (type, context) => {
      try {
        setActionLoading(true);

        // `submitManualAttendance` runs `userCheckIn` unchanged and returns
        // whatever it answers. A tapped punch is never queued, so this either
        // opens a real session on the server — which a geofence EXIT can close
        // hours later — or fails, and nothing is recorded anywhere.
        const outcome = await performManualAttendanceTransition({
          type,
          employeeCode,
          context,
          online: ({ scope, occurredAt }) => userCheckIn({
            employeeCode, type, locationData: distanceInfo, syncScope: scope, occurredAt,
          }),
        });
        await assertManualAttendanceCurrent(outcome);

        // The session already moved without this screen knowing — almost
        // always the geofence checked the user out in the background. Nothing
        // was sent; just re-sync the UI to the real state.
        if (outcome.status === TRANSITION_RESULT.SKIPPED) {
          await publishCurrentSession({ assertCurrent: () => assertManualAttendanceCurrent(outcome), publish: syncUiToSession });

          Toast.show({
            type: "info",
            text1:
              outcome.session.status === SESSION_STATUS.CHECKED_IN
                ? t("Already checked in")
                : t("Already checked out"),
            text2:
              outcome.session.closedBy === SESSION_ORIGIN.AUTO
                ? t("You were checked out automatically when you left the office.")
                : undefined,
          });
          return;
        }

        if (outcome.status === TRANSITION_RESULT.FAILED) {
          hapticsMessage("error");
          Toast.show({
            type: "error",
            text1: t("Action blocked"),
            text2: translateMessage(outcome.response?.message),
          });
          return;
        }

        const { session, response } = outcome;

        if (type === "OUT") {
          if (onBreak && isBreakEnabled()) {
            const breakRes = await employeeBreak({
              employeeCode,
              type: "OUT",
              syncScope: outcome.scope,
            });
            if (!breakRes?.allowed) {
              console.log("Break already ended from backend");
            }
          }

          await assertManualAttendanceCurrent(outcome);

        }

        await publishCurrentSession({
          assertCurrent: () => assertManualAttendanceCurrent(outcome),
          publish: current => {
            const same = current.status === session.status && current.startedAt === session.startedAt &&
              current.endedAt === session.endedAt && current.committedAt === session.committedAt;
            if (same) dispatch({ type: "attendance/setSelectedLocation", payload: null });
            syncUiToSession(current, same && type === "IN"
              ? (restrictLocation === 1 ? response.location : null) : store.getState().attendance.location);
          },
        });

        const breakData = await refreshAttendanceData(outcome.scope);
        await assertManualAttendanceCurrent(outcome);
        syncBreakState(breakData);

        hapticsMessage("success");
        Toast.show({
          type: "success",
          text1: type === "IN" ? t("Checked in!") : t("Checked out!"),
        });
      } catch (error) {
        console.log("AttendanceAction.handleDirectCheckInOut error:", describeHttpFailure(error));

        hapticsMessage("error");
        Toast.show({
          type: "error",
          text1: t("Failed"),
          text2: translateMessage(
            error?.response?.data?.message || error?.response?.data || error.message,
            "Request failed",
          ),
        });
      } finally {
        setActionLoading(false);
      }
    },
    [
      employeeCode,
      distanceInfo,
      restrictLocation,
      onBreak,
      dispatch,
      refreshAttendanceData,
      syncBreakState,
      syncUiToSession,
      store,
      isBreakEnabled,
    ],
  );

  const handleInvalidateAccessToken = useCallback(async () => {
    try {
      const refreshToken = await AsyncStorage.getItem("refresh_token");

      if (!refreshToken) {
        Toast.show({
          type: "error",
          text1: t("Refresh token missing"),
          text2: t("Cannot invalidate access token without a refresh token."),
        });
        return;
      }

      await saveTokens("invalid-access-token-123", refreshToken);
      const maskedRefresh = `${refreshToken.slice(0, 6)}...${refreshToken.slice(-4)}`;
      Toast.show({
        type: "success",
        text1: t("Dev token invalidated"),
        text2: t("Refresh token preserved: {{token}}", { token: maskedRefresh }),
      });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: t("Dev token reset failed"),
        text2: error.message || t("Unable to invalidate access token."),
      });
    }
  }, []);

  const applyDevBreakPreset = useCallback(
    async (preset) => {
      const now = Date.now();
      const setIdleState = async (minutes, completed = false) => {
        setOnBreak(false);
        setBreakStartTime(null);
        setBreakCompleted(completed);
        setMonthlyCapMessage("");
        breakTriggeredRef.current = false;
        dispatch(setBreakMinutes(minutes));
        dispatch(
          setBreakStatus({
            onBreak: false,
            breakStartTime: null,
          }),
        );
        await AsyncStorage.removeItem("breakStartTime");
      };

      dispatch(
        setCheckin({
          checkinTime: now,
          location: null,
        }),
      );

      if (preset === "idle-0") {
        await setIdleState(0, false);
      }

      if (preset === "idle-45") {
        await setIdleState(45, false);
      }

      if (preset === "running-30") {
        const startTime = now - 30 * 60 * 1000;
        setOnBreak(true);
        setBreakStartTime(startTime);
        setBreakCompleted(false);
        breakTriggeredRef.current = false;
        dispatch(setBreakMinutes(45));
        dispatch(
          setBreakStatus({
            onBreak: true,
            breakStartTime: startTime,
          }),
        );
        await AsyncStorage.setItem("breakStartTime", String(startTime));
      }

      if (preset === "cap-120") {
        await setIdleState(120, false);
      }

      if (preset === "completed") {
        await setIdleState(60, true);
      }

      if (preset === "monthly-cap") {
        await setIdleState(30, true);
        setMonthlyCapMessage("Monthly break limit reached (8h)");
        Toast.show({
          type: "error",
          text1: t("Monthly break limit reached (8h)"),
        });
      }

      if (__DEV__) {
        setDevBreakMockMode(true);
      }

      Toast.show({
        type: "success",
        text1: t("DEV preset applied: {{preset}}", { preset }),
      });
    },
    [dispatch],
  );

  /**
   * `reason` is collected by the screens when a break is *started* and is
   * optional throughout — the backend stores an empty string happily.
   *
   * Only this interactive path ever carries one. The other two `employeeBreak`
   * call sites in this hook are both `type: "OUT"` — the 2-hour auto-end and the
   * break that checkout closes — and ending a break is never something the
   * employee is asked to justify.
   */
  const handleBreak = useCallback(async (reason = "") => {
    if (!isBreakEnabled()) {
      Toast.show({
        type: "error",
        text1: t("Not available"),
        text2: t("Your administrator has turned this feature off for your account."),
      });
      return;
    }
    if (!checkin) {
      Toast.show({ type: "error", text1: t("Please check-in first") });
      return;
    }

    if (restrictLocation === 1 && !inTarget) {
      Toast.show({
        type: "error",
        text1: t("You are out of allowed location"),
      });
      return;
    }

    if (__DEV__ && devBreakMockMode) {
      try {
        setActionLoading(true);

        if (!onBreak) {
          const startTime = Date.now();
          setOnBreak(true);
          setBreakStartTime(startTime);
          setBreakCompleted(false);
          setMonthlyCapMessage("");
          breakTriggeredRef.current = false;

          dispatch(
            setBreakStatus({
              onBreak: true,
              breakStartTime: startTime,
            }),
          );
          await AsyncStorage.setItem("breakStartTime", String(startTime));

          Toast.show({ type: "success", text1: t("DEV break started (local)") });
          return;
        }

        const elapsedMinutes = Math.max(
          0,
          Math.floor((Date.now() - breakStartTime) / 60000),
        );
        const nextTotal = Math.min(120, (breakMinutes ?? 0) + elapsedMinutes);

        setOnBreak(false);
        setBreakStartTime(null);
        setBreakCompleted(true);
        setMonthlyCapMessage("");
        dispatch(setBreakMinutes(nextTotal));
        dispatch(
          setBreakStatus({
            onBreak: false,
            breakStartTime: null,
          }),
        );
        await AsyncStorage.removeItem("breakStartTime");

        Toast.show({
          type: "success",
          text1: t("DEV break ended (total: {{minutes}}m)", { minutes: nextTotal }),
        });
        return;
      } finally {
        setActionLoading(false);
      }
    }

    const type = onBreak ? "OUT" : "IN";

    try {
      // Loading goes up before the pre-check, not after it: the check is a
      // round-trip, and without this the button gave no feedback for it and a
      // second tap could start a second request.
      setActionLoading(true);

      // ✅ FIRST check from backend (important)
      const breakDataCheck = await getTodayBreaks(
        employeeCode,
        getTodayString(),
      );
      if (!isBreakEnabled()) return;

      if (isBreakCompleted(breakDataCheck)) {
        Toast.show({
          type: "error",
          text1: t("Break already completed for today"),
        });
        return;
      }

      const response = await employeeBreak({
        employeeCode,
        type,
        // Starting only. Ending a break stays a single tap.
        reason: type === "IN" ? reason : "",
      });
      if (!isBreakEnabled()) return;

      if (!response.allowed) {
        // ✅ Handle monthly limit from backend
        if (response.message?.includes("Monthly break limit")) {
          setBreakCompleted(true); // disable button
          setMonthlyCapMessage(response.message);
        } else {
          setMonthlyCapMessage("");
        }

        Toast.show({ type: "error", text1: translateMessage(response.message) });
        return;
      }

      if (type === "IN") {
        const startTime = Date.now();

        setOnBreak(true);
        setBreakStartTime(startTime);
        setMonthlyCapMessage("");

        await AsyncStorage.setItem("breakStartTime", startTime.toString());
      } else {
        setOnBreak(false);
        setBreakStartTime(null);
        setMonthlyCapMessage("");

        await AsyncStorage.removeItem("breakStartTime");
      }

      // ✅ Fetch latest break data
      const breakData = await getTodayBreaks(employeeCode, getTodayString());
      if (!isMountedRef.current || !isBreakEnabled()) return;

      if (breakData) {
        setBreakCompleted(isBreakCompleted(breakData));
        dispatch(setBreakMinutes(breakData.total_break_minutes ?? 0));
        syncBreakState(breakData);
      }

      Toast.show({ type: "success", text1: translateMessage(response.message) });
    } catch (error) {
      Toast.show({
        type: "error",
        text1: t("Break failed"),
        text2: translateMessage(error.message),
      });
    } finally {
      setActionLoading(false);
    }
  }, [
    checkin,
    restrictLocation,
    inTarget,
    onBreak,
    devBreakMockMode,
    breakMinutes,
    breakStartTime,
    dispatch,
    isBreakEnabled,
    employeeCode,
  ]);

  // The screens render their own "Loading settings..." state off
  // `restrictionLoaded`. It used to be an early `return` right here, which also
  // meant every hook below it had to stay above — a rules-of-hooks trap.
  const manualLocationInput = { settings: featureSettings,
    employeeRestrictLocation: restrictLocation, employeeUnrestrictedCheckout: unrestrictedCheckout };
  const manualInPolicy = resolveManualAttendanceLocationPolicy({ ...manualLocationInput, type: "IN" });
  const manualOutPolicy = resolveManualAttendanceLocationPolicy({ ...manualLocationInput, type: "OUT" });
  const unrestrictedManualCheckout = manualInPolicy.requiresRadius && !manualOutPolicy.requiresRadius;
  const allowCheckoutAnywhere = checkin === true && unrestrictedManualCheckout;

  /**
   * Check-in / check-out entry point. Photo mode ("photo" === "1") diverts to
   * the camera screen; otherwise the action posts directly. Lifted out of the
   * button's onPress so both the classic and modern screens call one path.
   */
  const handlePrimaryAction = useCallback(async () => {
    try {
      const context = await createManualAttendanceContext(employeeCode);
      const photoValue = await AsyncStorage.getItem("photo");
      await assertManualAttendanceCurrent(context);
      const actionType = checkin ? "OUT" : "IN";

      // Two independent conditions, and both must hold: the employee's HR record
      // asks for a photo, AND the tenant still has photo capture switched on.
      // Turning the feature off must not strand an employee whose record says
      // "photo" behind a camera step the admin has disabled.
      const canUploadPhoto = isFeatureEnabled(
        selectFeatureSettings(store.getState()),
        ATTENDANCE_FEATURES.PHOTO_UPLOAD,
      );
      if (photoValue !== "1" || !canUploadPhoto) {
        await handleDirectCheckInOut(actionType, context);
      } else {
        navigation.navigate("Attendance camera", {
          type: actionType,
        });
      }
    } catch (error) {
      Toast.show({
        type: "error",
        text1: t("Action failed"),
        text2: translateMessage(error.message),
      });
    }
  }, [checkin, handleDirectCheckInOut, navigation, store]);


  return {
    // session + status
    checkin,
    checkinTime,
    checkinLocation,
    sessionOrigin,
    autoActionsEnabled,
    dateTime: dateTime ? updateDateTime(dateTime) : null,
    // location gating
    restrictLocation: manualInPolicy.requiresRadius ? 1 : 0,
    unrestrictedCheckout: unrestrictedManualCheckout ? 1 : 0,
    restrictionLoaded,
    allowCheckoutAnywhere,
    inTarget,
    ready,
    distanceInfo,
    // break state
    onBreak,
    breakStartTime,
    breakMinutes,
    breakCompleted,
    monthlyCapMessage: translateMessage(monthlyCapMessage),
    // ui state
    actionLoading,
    refresh,
    setRefresh,
    // actions
    fetchStatusAndLocation,
    handlePrimaryAction,
    handleBreak,
    // dev-only helpers
    // server-driven availability
    breakFeatureEnabled,
    photoUploadEnabled,
    offlineAttendanceEnabled,

    devBreakMockMode,
    setDevBreakMockMode,
    applyDevBreakPreset,
    handleInvalidateAccessToken,
  };
}
