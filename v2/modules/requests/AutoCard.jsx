/* eslint-disable react/prop-types */
import React, { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useSelector } from 'react-redux';
import useAutoAttendance from '../../../hooks/useAutoAttendance';
import {
  addGeofenceEnterListener, addGeofenceExitListener, addLocationAccessChangedListener, getLastEvent,
  getLocationAccessState, getRegisteredGeofences, isAvailable, supportsLocationAccessEvents,
} from '../../../modules/expo-auto-attendance';
import { navigateSafely } from '../../../navigation/rootNavigation';
import { selectAutoAttendanceConfigured, selectAutoAttendanceMonitoring } from '../../../redux/Slices/AutoAttendanceSlice';
import { toTimestampMs } from '../../../utils/attendanceSession';
import { describeAutoAttendanceStatus, readLocationAccess, resolveOfficeName } from '../../../utils/autoAttendance';
import { useT } from '../../strings';
import { Appear } from '../../ui';
import LocationSheet from '../attendance/LocationSheet';
import { AutoView, activeText, useChanged } from './cards';

/**
 * The permission flow belongs to useAutoAttendance, which also reads GPS and the
 * employee policy. It is mounted only while there is something to allow. It never
 * registers a geofence: AutoAttendanceBootstrap is the only registrar.
 */
function NeedsPermission({ onAnswered, site }) {
  const { handleGrantLocationAccess, busy } = useAutoAttendance();
  // When the phone will no longer ask, only Settings can change it: say how (A7)
  // instead of the 1.x alert that askForLocationAccess shows in that case.
  const [settings, setSettings] = useState(null);
  const allow = async () => {
    const access = await readLocationAccess().catch(() => null);
    if (access?.blocked) setSettings({ precise: access.precise });
    else handleGrantLocationAccess().finally(onAnswered);
  };
  return (
    <>
      <AutoView state="permission" busy={busy} onAllow={allow} />
      <LocationSheet visible={!!settings} site={site} precise={settings?.precise} onClose={() => { setSettings(null); onAnswered(); }} />
    </>
  );
}

const NOTHING = { permitted: null, locationAccess: null, transition: null, site: null };

/** Reads what the phone already knows. No GPS fix, no request, no prompt. */
async function readPhone() {
  const [fence] = getRegisteredGeofences() || [];
  const [access, site] = await Promise.all([
    readLocationAccess().catch(() => null),
    fence ? resolveOfficeName(fence.latitude, fence.longitude) : null,
  ]);
  return {
    permitted: access ? access.granted : null,
    locationAccess: supportsLocationAccessEvents() ? getLocationAccessState() : null,
    transition: getLastEvent()?.transition ?? null,
    site,
  };
}

function Configured() {
  const { t } = useT();
  const monitoring = useSelector(selectAutoAttendanceMonitoring);
  const checkedIn = useSelector((state) => state.attendance?.checkin === true);
  const checkinTime = useSelector((state) => state.attendance?.checkinTime);
  const [phone, setPhone] = useState(NOTHING);

  const refresh = useCallback(() => { readPhone().then(setPhone, () => setPhone(NOTHING)); }, []);
  useEffect(() => {
    refresh();
    const subscriptions = [
      addGeofenceEnterListener(refresh),
      addGeofenceExitListener(refresh),
      addLocationAccessChangedListener(refresh),
      AppState.addEventListener('change', (next) => { if (next === 'active') refresh(); }),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, [refresh, monitoring, checkedIn]);

  const { key } = describeAutoAttendanceStatus({ configured: true, monitoring, permitted: phone.permitted, locationAccess: phone.locationAccess });
  const body = key === 'active' ? activeText(t, { site: phone.site, transition: phone.transition, checkedInAt: checkedIn ? toTimestampMs(checkinTime) : null }) : undefined;
  // Inside, outside, needs permission: what the phone first answered just shows; a later change eases in.
  const said = body || key;
  const changed = useChanged(phone === NOTHING ? undefined : said);
  const card = key === 'permission' ? <NeedsPermission onAnswered={refresh} site={phone.site} />
    : <AutoView state={key} body={body} onPress={() => navigateSafely('Auto attendance')} />;
  return changed ? <Appear key={said}>{card}</Appear> : card;
}

/** Automatic attendance on Today (C1, C2, C5). Nothing when the employer has not set it up. */
export default function AutoCard() {
  const configured = useSelector(selectAutoAttendanceConfigured);
  return configured && isAvailable() ? <Configured /> : null;
}
