import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navigationRef } from '../../../navigation/rootNavigation';
import useAppDesign from '../../../settings/appDesign';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import OfflineNotice from './OfflineNotice';
import UpdateNotice from './UpdateNotice';

/** Clears the module tabs, which a global overlay cannot see. */
const TABS = 66 + SPACE.md;

/** Today says the same inside the page (requests/QueueCard), so the floating notice would repeat it. */
const OWN_NOTICE = { standard: ['Attendance today'], simple: ['homeTab', 'Attendance action'] };

function useOnToday() {
  const design = useAppDesign();
  const [name, setName] = useState();
  useEffect(() => {
    // At once as well: the first page is often there before this listens, and it may be the only one opened.
    const read = () => { if (navigationRef.isReady()) setName(navigationRef.getCurrentRoute()?.name); };
    read();
    const stop = ['ready', 'state'].map((event) => navigationRef.addListener(event, read));
    return () => stop.forEach((off) => off());
  }, []);
  return OWN_NOTICE[design].includes(name);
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
