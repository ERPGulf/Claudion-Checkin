import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import useAttendanceRecovery from '../../../hooks/useAttendanceRecovery';
import { PunchView } from './PunchView';
import { askForCorrection } from './punches';

/** Route `Punch detail`, param `id`: the row in the phone's queue (C9). Uses the recovery screen's own actions. */
export default function PunchDetail() {
  const navigation = useNavigation();
  const { id } = useRoute().params || {};
  const { rows, loading, error, deviceOnline, busy, checkingId, verify, sync, refresh } = useAttendanceRecovery();
  const [tried, setTried] = useState(false);
  const row = rows.find((item) => item.id === id);

  return (
    <PunchView
      row={row}
      rows={rows}
      online={deviceOnline}
      tried={tried}
      loading={loading}
      failed={!!error}
      busy={busy || checkingId != null}
      onReload={refresh}
      onRetry={async (how) => {
        await (how === 'verify' ? verify(id) : sync());
        setTried(true);
      }}
      onCorrect={() => askForCorrection(row)}
      onBack={navigation.goBack}
    />
  );
}
