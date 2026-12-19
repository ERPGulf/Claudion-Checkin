/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import Toast from 'react-native-toast-message';
import useOfflineStatus from '../../../hooks/useOfflineStatus';
import { OFFLINE_PHASE } from '../../../utils/offlineStatus';
import { formatClock } from '../../format';
import { useT } from '../../strings';
import { QueueView, describeQueue } from './cards';
import { isCheckOut, openPunch, punchClock } from './punches';
import SyncSheet from './SyncSheet';

/** Said once when the last saved punch lands (C7). */
const sentToast = (t, rows) => Toast.show({
  type: 'success',
  text1: t('All punches sent'),
  text2: rows.length === 1
    ? t(isCheckOut(rows[0]) ? 'Your {{time}} check-out was sent at {{now}}.' : 'Your {{time}} check-in was sent at {{now}}.', { time: punchClock(rows[0]), now: formatClock(Date.now()) })
    : t('Your saved punches were sent at {{now}}.', { now: formatClock(Date.now()) }),
});

/** Saved punches on Today (C6, C8). Nothing while the queue is empty. Reads the queue, never changes it. */
export default function QueueCard() {
  const { t } = useT();
  const { online, syncing, phase, loadUnresolvedRows, adminBannerSuppressed, unresolvedCount, pendingCount, blockedCount, rejectedCount, reviewCount } = useOfflineStatus();
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const before = useRef([]);

  useEffect(() => {
    let current = true;
    loadUnresolvedRows().then((next) => { if (current) setRows(next); });
    return () => { current = false; };
  }, [loadUnresolvedRows, syncing, unresolvedCount, pendingCount, blockedCount, rejectedCount, reviewCount]);

  useEffect(() => {
    if (rows.length && unresolvedCount) before.current = rows;
    else if (!unresolvedCount && before.current.length) {
      if (phase === OFFLINE_PHASE.SYNCED) sentToast(t, before.current);
      if (phase !== OFFLINE_PHASE.SYNCING) before.current = [];
    }
  }, [rows, unresolvedCount, phase, t]);

  // On a company server that can't take saved punches, or with sync alerts off,
  // a notice nobody can clear is noise. Corrections and reviews always show.
  const shown = adminBannerSuppressed ? rows.filter((row) => row.status !== 'blocked') : rows;
  const hidden = !shown.length || !unresolvedCount;
  // When the card goes, its sheet slides away instead of vanishing, still showing
  // what it showed, and stays shut until it is opened again.
  const last = useRef(shown);
  if (!hidden) last.current = shown;
  useEffect(() => { if (hidden) setOpen(false); }, [hidden]);
  const attention = hidden ? [] : describeQueue(t, shown, online).attention;
  return (
    <>
      {hidden ? null : <QueueView rows={shown} online={online} onPress={() => (attention.length === 1 ? openPunch(attention[0]) : setOpen(true))} />}
      <SyncSheet visible={open && !hidden} onClose={() => setOpen(false)} rows={last.current} online={online} />
    </>
  );
}
