/* eslint-disable react/prop-types */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Linking, Platform, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import useAttendanceAction from '../../../hooks/useAttendanceAction';
import useAttendanceHistory from '../../../hooks/useAttendanceHistory';
import { isAvailable } from '../../../modules/expo-auto-attendance';
import { useFeatureEnabled } from '../../../hooks/useFeatureSettings';
import useOfflineStatus from '../../../hooks/useOfflineStatus';
import { selectCheckoutTime } from '../../../redux/Slices/AttendanceSlice';
import { selectAutoAttendanceConfigured } from '../../../redux/Slices/AutoAttendanceSlice';
import { getTodayBreaks } from '../../../services/api/attendance.service';
import { fetchShouldAttemptRequest } from '../../../services/offline/NetworkListener';
import { ATTENDANCE_FEATURES } from '../../../utils/featureSettings';
import { getServerOffset } from '../../../utils/serverClock';
import { SAMPLE_DATA } from '../../flags';
import { SPACE } from '../../theme';
import { useT } from '../../strings';
import { Button, Sheet, TextField, useShell } from '../../ui';
import AutoCard from '../requests/AutoCard';
import QueueCard from '../requests/QueueCard';
import TodayView, { copyFor } from './TodayView';
import LocationIntro from './LocationIntro';
import { buildDays, dayKey, shiftOn, toBreakPunches, toPunch, unsentStatus } from './day';
import { useNow } from './parts';
import readPolicy from './policy';
import { SHIFT } from './sample';
import { resolveTodayState } from './todayState';
import useLocationAccess from './useLocationAccess';
import useOnline from './useOnline';

const RECHECK_MS = 30000;

/** "AST" in the Gulf, otherwise "UTC+3". Empty when the phone is not in the server's zone. */
function zoneLabel(offset) {
  if (Math.abs(offset) > 15 * 60000) return '';
  const minutes = -new Date().getTimezoneOffset();
  let name = '';
  try { name = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* keep the offset */ }
  return /Riyadh|Qatar|Kuwait|Bahrain|Aden|Baghdad/.test(name) ? 'AST' : `UTC${minutes < 0 ? '−' : '+'}${Math.floor(Math.abs(minutes) / 60)}${minutes % 60 ? `:${Math.abs(minutes % 60)}` : ''}`;
}

/**
 * Explains location before the phone asks for it. The asking itself stays in
 * useAttendanceAction, which does it when it looks for the nearest office.
 * `view` draws the page: TodayView, or the Home of the simple design.
 */
export default function Today({ view = TodayView }) {
  const navigation = useNavigation();
  const access = useLocationAccess();
  const [policy, setPolicy] = useState(null);
  const [explained, setExplained] = useState(false);

  useEffect(() => { readPolicy().catch(() => ({ photo: false, places: [], hours: null })).then(setPolicy); }, []);

  if (!policy) return <View style={{ flex: 1 }} />;
  if (!explained && access.state === 'undetermined' && policy.places.length) {
    const leave = Platform.OS !== 'ios' && navigation.canGoBack() ? navigation.goBack : undefined;
    return <LocationIntro tabbed onContinue={() => setExplained(true)} onNotNow={leave} />;
  }
  return <TodayContent access={access} View={view} />;
}

function TodayContent({ access, View: Page }) {
  const { t } = useT();
  const navigation = useNavigation();
  const { modules } = useShell();
  const focused = useIsFocused();
  const action = useAttendanceAction();
  const history = useAttendanceHistory();
  const historyOn = useFeatureEnabled(ATTENDANCE_FEATURES.ATTENDANCE_HISTORY);
  const checkoutTime = useSelector(selectCheckoutTime);
  const automatic = useSelector(selectAutoAttendanceConfigured) && isAvailable();
  const {
    checkin, checkinTime, checkinLocation, autoActionsEnabled, dateTime, restrictLocation, restrictionLoaded, allowCheckoutAnywhere, inTarget, ready, distanceInfo,
    onBreak, breakStartTime, breakMinutes, breakCompleted, monthlyCapMessage, actionLoading, breakFeatureEnabled, photoUploadEnabled,
    fetchStatusAndLocation, handlePrimaryAction, handleBreak,
  } = action;
  const { employeeCode, refetch } = history;
  const updatedAt = useQueryClient().getQueryState(['attendanceHistory', employeeCode])?.dataUpdatedAt;
  // Same condition as QueueCard. The card stays mounted: it also announces the last punch sent.
  const { unresolvedCount, blockedCount, adminBannerSuppressed, offlineSyncSupported } = useOfflineStatus();
  const queued = unresolvedCount - (adminBannerSuppressed ? blockedCount : 0) > 0;
  const autoOffline = automatic && offlineSyncSupported !== false;

  // The hook asks the server for its time every ten seconds; the offset it
  // stores is the one every punch is stamped with.
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    getServerOffset().then((next) => setOffset((last) => (Math.abs(next - last) < 1000 ? last : next)));
  }, [dateTime]);
  const now = useNow(offset, 60000);

  const [online, setOnline] = useOnline();

  const [tapped, setTapped] = useState(null);
  const [rechecking, setRechecking] = useState(false);
  const [again, setAgain] = useState(false);
  const [confirmEarly, setConfirmEarly] = useState(false);
  const [breakOpen, setBreakOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [pulling, setPulling] = useState(false);
  const [verifiedAt, setVerifiedAt] = useState(null);
  const [policy, setPolicy] = useState({ photo: false, places: [], hours: null });
  useEffect(() => { readPolicy().then(setPolicy).catch(() => {}); }, [ready, restrictionLoaded]);
  useEffect(() => { if (ready && distanceInfo) setVerifiedAt(Date.now() + offset); }, [ready, distanceInfo]); // eslint-disable-line react-hooks/exhaustive-deps

  // A punch changes the day's list; the first run is the query's own load.
  const punchKey = `${checkin}|${checkinTime}`;
  const lastPunchKey = useRef(punchKey);
  useEffect(() => {
    if (lastPunchKey.current === punchKey) return;
    lastPunchKey.current = punchKey;
    setAgain(false);
    if (historyOn) refetch();
  }, [punchKey, refetch, historyOn]);

  const todayKey = dayKey(now);
  const { data: breakData } = useQuery({
    queryKey: ['attendanceTodayBreaks', employeeCode, todayKey, onBreak, breakMinutes],
    queryFn: () => getTodayBreaks(employeeCode, todayKey.split('-').reverse().join('-')),
    enabled: !!employeeCode && breakFeatureEnabled && online,
  });

  const day = useMemo(() => buildDays(history.records, now).find(({ key }) => key === todayKey), [history.records, now, todayKey]);
  const punches = useMemo(
    () => [...(day?.rows || []).map((row) => toPunch(row, t)), ...(breakFeatureEnabled ? toBreakPunches(breakData?.breaks, t) : [])].sort((a, b) => a.at - b.at),
    [day, breakData, breakFeatureEnabled, t],
  );

  const since = checkin && checkinTime ? new Date(checkinTime).getTime() + offset : null;
  // Elapsed the way 1.x counts it, on the phone's clock.
  const breakSince = onBreak && breakStartTime ? now - Math.max(0, Date.now() - breakStartTime) : null;
  const storedOut = checkoutTime ? new Date(checkoutTime).getTime() + offset : null;
  const checkedOutAt = (!day?.open && day?.to) || (storedOut && dayKey(storedOut) === todayKey ? storedOut : null);
  const worked = checkin && since ? (day?.closed || 0) + Math.max(0, ((breakSince || now) - since) / 60000) : day?.minutes || 0;

  const breakUnavailable = (restrictLocation === 1 && !inTarget) || breakCompleted || breakMinutes >= 120;
  const state = resolveTodayState({
    checkin, onBreak, breakUnavailable, finished: !checkin && !again && !!checkedOutAt, online, access: access.state,
    restrictLocation, allowCheckoutAnywhere, inTarget, ready, distanceInfo, actionLoading, tapped, rechecking,
  });

  const { read } = access;
  const recheck = useCallback(async () => {
    setRechecking(true);
    try {
      setOnline(await fetchShouldAttemptRequest());
      await read();
      await fetchStatusAndLocation();
      await read();
    } finally {
      setRechecking(false);
    }
  }, [fetchStatusAndLocation, read, setOnline]);

  // Back from Settings with access: look again without another tap.
  const hadAccess = useRef(access.state);
  useEffect(() => {
    const before = hadAccess.current;
    hadAccess.current = access.state;
    if (access.state === 'ok' && (before === 'off' || before === 'denied')) fetchStatusAndLocation();
  }, [access.state, fetchStatusAndLocation]);

  // "It refreshes on its own": only while someone outside is looking.
  useEffect(() => {
    if (!focused || state !== 'outside') return undefined;
    const timer = setInterval(fetchStatusAndLocation, RECHECK_MS);
    return () => clearInterval(timer);
  }, [focused, state, fetchStatusAndLocation]);

  // The server's shift; the made-up one only in sample builds without it.
  const shift = shiftOn(now, policy.hours || (SAMPLE_DATA ? SHIFT : null));
  const blocked = restrictLocation === 1 && !inTarget && !allowCheckoutAnywhere;
  const punch = () => {
    setConfirmEarly(false);
    setTapped('punch');
    handlePrimaryAction();
  };
  const onPunch = () => {
    if (actionLoading) return;
    if (state === 'onBreak') { setTapped('break'); handleBreak(); return; }
    if (blocked) { recheck(); return; }
    if (checkin && shift && Date.now() + offset < shift.end) { setConfirmEarly(true); return; }
    punch();
  };

  const startBreak = (why = '') => {
    setBreakOpen(false);
    setTapped('break');
    handleBreak(why);
  };

  const place = distanceInfo?.locationName || checkinLocation?.locationName || (policy.places.length === 1 ? policy.places[0]?.location : '') || '';
  const restricted = restrictLocation === 1;
  let location = null;
  if (['checkIn', 'onShift', 'checking', 'sending', 'outside'].includes(state) && (restricted || distanceInfo?.withinRadius)) {
    if (!ready && state !== 'outside') location = { state: 'checking' };
    else if (distanceInfo) location = { state: distanceInfo.withinRadius ? 'verified' : 'outside', at: verifiedAt };
  }

  // On shift, the automatic-attendance card already says it.
  if (automatic && state === 'onShift' && location?.state === 'verified') location = null;

  const props = {
    state, checkedIn: checkin, onBreak, now, offset, zone: zoneLabel(offset), shift, since, worked, breakSince, checkedOutAt, checkedInAt: day?.from, place, location,
    outsideBy: distanceInfo ? Math.max(1, distanceInfo.distance - distanceInfo.radius) : null,
    photoNeeded: policy.photo && photoUploadEnabled, auto: autoActionsEnabled, canAskLocation: access.canAsk && access.state === 'denied',
    punches, punchesState: !historyOn ? 'hidden' : history.isError && !history.data ? 'error' : history.isLoading ? 'loading' : 'ready',
    breakButton: breakFeatureEnabled ? { allowed: !breakUnavailable, loading: actionLoading && tapped === 'break' } : null,
    notice: monthlyCapMessage || null, confirmEarly, autoCard: <AutoCard />, queueCard: <QueueCard />, queued,
    title: modules.length > 1 ? undefined : t('Today'), autoOffline, updatedAt, waiting: !queued && checkin && !!day && !!unsentStatus(day),
  };

  // Android reads the button's live region; iOS has to be told.
  const [title, subtitle] = copyFor(props, t);
  const spoken = useRef(state);
  useEffect(() => {
    if (spoken.current === state) return;
    spoken.current = state;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility([title, subtitle].filter(Boolean).join(', '));
  }, [state, title, subtitle]);

  // A storage read, over in a frame. A spinner would only flash.
  if (!restrictionLoaded) return <View style={{ flex: 1 }} />;

  return (
    <>
      <Page
        {...props}
        refreshing={pulling}
        onRefresh={() => {
          setPulling(true);
          Promise.all([recheck(), historyOn ? history.refreshAll() : null]).finally(() => setPulling(false));
        }}
        onPunch={onPunch}
        onOpenPunch={(id) => navigation.navigate('Punch detail', { id })}
        onAgain={() => { setAgain(true); if (!blocked) punch(); }}
        onBreakPress={() => { setReason(''); setBreakOpen(true); }}
        onRecheck={recheck}
        onRetryPunches={refetch}
        onLocation={() => {
          if (props.canAskLocation) recheck();
          else if (state === 'locationOff' && Platform.OS === 'android') Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() => Linking.openSettings());
          else Linking.openSettings();
        }}
        onMaps={distanceInfo?.latitude != null ? () => Linking.openURL(`https://maps.google.com/?q=${distanceInfo.latitude},${distanceInfo.longitude}`).catch(() => {}) : undefined}
        onConfirm={punch}
        onCancel={() => setConfirmEarly(false)}
        onStartBreak={startBreak}
      />
      <Sheet
        visible={breakOpen}
        onClose={() => setBreakOpen(false)}
        title={t('Take a break')}
        subtitle={t('You can add a reason.')}
        footer={<Button icon="cafe-outline" label={t('Start break')} onPress={() => startBreak(reason.trim())} />}
      >
        <View style={{ padding: SPACE.gutter }}>
          <TextField label={t('Reason (optional)')} placeholder={t('What’s the break for?')} value={reason} onChangeText={setReason} multiline />
        </View>
      </Sheet>
    </>
  );
}
