/* eslint-disable react/prop-types */
import React from 'react';
import useOfflineStatus from '../../../hooks/useOfflineStatus';
import useOfflineSyncAlerts from '../../../hooks/useOfflineSyncAlerts';
import { canVerifyRecoveryRow, describeAutomaticRecoveryEvent, describeRecoveryRow } from '../../../utils/attendanceRecovery';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import SyncView from './SyncView';

const TONE = { success: 'ok', warning: 'warn', error: 'alert' };

/** `recovery` is the value of hooks/useAttendanceRecovery. */
export default function SyncSheet({ recovery }) {
  const { t, language } = useT();
  const { enabled, setEnabled } = useOfflineSyncAlerts();
  const { offlineSyncSupported } = useOfflineStatus();
  const { rows, automaticEvents = [], counts, error, busy, checkingId } = recovery;
  const context = { rows, deviceOnline: recovery.deviceOnline };
  const locked = busy || checkingId != null;
  const when = (value) => `${formatDay(value, language, { weekday: true })} ${formatClock(value)}`.trim();
  const automatic = automaticEvents.filter((event) => event.status !== 'needs_review').length;
  const items = [
    ...automaticEvents.map((event) => {
      const { label, explanation } = describeAutomaticRecoveryEvent(event, { events: automaticEvents, deviceOnline: recovery.deviceOnline });
      const canCheck = event.status === 'needs_review' && !!event.onlineAttemptAt && !!event.tenantKey && !!event.employeeId;
      return {
        key: `event-${event.eventId}`,
        title: [event.transition === 'EXIT' ? t('Automatic check-out') : t('Automatic check-in'), when(event.occurredAt)].filter(Boolean).join(' · '),
        status: { label, tone: event.status === 'needs_review' ? 'warn' : 'neutral' },
        text: explanation,
        onCheck: canCheck && !locked ? () => recovery.verifyAutomatic(event.eventId) : undefined,
      };
    }),
    ...rows.map((row) => {
      const { label, tone, explanation, photoNote } = describeRecoveryRow(row, context);
      return {
        key: String(row.id),
        title: `${row.action === 'checkout' ? t('Check out') : t('Check in')} · ${when(row.timestamp)}`,
        status: { label, tone: TONE[tone] || 'neutral' },
        text: explanation,
        note: photoNote,
        onCheck: canVerifyRecoveryRow(row) && (!locked || checkingId === row.id) ? () => recovery.verify(row.id) : undefined,
        checking: checkingId === row.id,
      };
    }),
  ];
  const saved = (counts?.recoverableCount ?? 0) + (counts?.syncingCount ?? 0);
  return (
    <SyncView
      visible={recovery.visible}
      onClose={recovery.close}
      loading={recovery.loading}
      error={error}
      onRetry={recovery.refresh}
      notice={recovery.notice}
      items={items}
      canSend={!error && checkingId == null && saved + automatic > 0}
      sending={busy}
      onSend={() => { if (automatic) recovery.retryAutomatic(); if (saved) recovery.sync(); }}
      alerts={{ supported: offlineSyncSupported !== false, on: enabled, onChange: setEnabled }}
    />
  );
}
