import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navigationRef } from '../../../navigation/rootNavigation';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import OfflineNotice from './OfflineNotice';
import UpdateNotice from './UpdateNotice';

/** Clears the module tabs, which a global overlay cannot see. */
const TABS = 66 + SPACE.md;

/** Today says the same inside the page (requests/QueueCard), so the floating notice would repeat it. */
const OWN_NOTICE = 'Attendance today';

function useOnToday() {
  const [name, setName] = useState();
  useEffect(() => navigationRef.addListener('state', () => setName(navigationRef.getCurrentRoute()?.name)), []);
  return name === OWN_NOTICE;
}

/** Both app-wide messages in one column, so they never cover each other. */
export default function AppNotices() {
  const insets = useSafeAreaInsets();
  const { direction } = useT();
  const onToday = useOnToday();
  return (
    <View pointerEvents="box-none" style={{ direction, position: 'absolute', start: SPACE.gutter, end: SPACE.gutter, bottom: insets.bottom + TABS, gap: SPACE.sm }}>
      {onToday ? null : <OfflineNotice />}
      <UpdateNotice />
    </View>
  );
}
