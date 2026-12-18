import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { useSelector } from 'react-redux';
import useAutoAttendance from '../../../hooks/useAutoAttendance';
import { isIgnoringBatteryOptimizations, isLowPowerModeEnabled } from '../../../modules/expo-auto-attendance';
import { toTimestampMs } from '../../../utils/attendanceSession';
import { useT } from '../../strings';
import { AutoScreenView } from './AutoScreenView';
import { activeText } from './cards';

const android = Platform.OS === 'android';
const openSettings = () => Linking.openSettings();
/** A system page by name on Android; this app's own page when the phone has no such page, and on iOS. */
const openPage = (action) => (android ? Linking.sendIntent(`android.settings.${action}`).catch(openSettings) : openSettings());

async function readPhone() {
  const notifications = await Notifications.getPermissionsAsync().then(({ granted }) => granted, () => null);
  return { optimised: android && !isIgnoringBatteryOptimizations(), saver: isLowPowerModeEnabled(), notifications };
}

/** Automatic attendance on this phone. All of the logic is in hooks/useAutoAttendance; this shows it. */
export default function AutoScreen() {
  const { t } = useT();
  const navigation = useNavigation();
  const { available, status, verificationNotice, presence, lastEvent, busy, handleGrantLocationAccess } = useAutoAttendance();
  const checkedIn = useSelector((state) => state.attendance?.checkin === true);
  const checkinTime = useSelector((state) => state.attendance?.checkinTime);
  const [phone, setPhone] = useState({ optimised: false, saver: false, notifications: null });

  const refresh = useCallback(() => { readPhone().then(setPhone, () => {}); }, []);
  useEffect(() => {
    refresh();
    // Back from the phone's settings.
    const subscription = AppState.addEventListener('change', (next) => { if (next === 'active') refresh(); });
    return () => subscription.remove();
  }, [refresh]);

  return (
    <AutoScreenView
      {...phone}
      android={android}
      state={available ? status.key : 'missing'}
      body={status.key === 'active' ? activeText(t, { site: presence?.locationName, transition: presence?.verification === 'inside' ? 'ENTER' : presence?.verification === 'outside' ? 'EXIT' : lastEvent?.transition, checkedInAt: checkedIn ? toTimestampMs(checkinTime) : null }) : undefined}
      weak={status.key === 'active' && !!verificationNotice}
      busy={busy}
      onAction={(action) => {
        if (action === 'allow') handleGrantLocationAccess();
        else if (action === 'location') openPage('LOCATION_SOURCE_SETTINGS');
        else if (action === 'battery') openPage('IGNORE_BATTERY_OPTIMIZATION_SETTINGS');
        else if (action === 'saver') openPage('BATTERY_SAVER_SETTINGS');
        else openSettings();
      }}
      onSettings={openSettings}
      onBack={navigation.goBack}
    />
  );
}
