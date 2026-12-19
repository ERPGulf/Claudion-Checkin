/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { canVerifyRecoveryRow } from '../../../utils/attendanceRecovery';
import { parseLogTime } from '../../../utils/attendanceHistory';
import { formatClock, formatDay, toDate } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Banner, Button, Card, DetailCard, Empty, Header, LoadError, Reveal, Screen, SectionHead, SkeletonList, Steps, Txt } from '../../ui';
import { useChanged } from './cards';
import { describePunch, isCheckOut, punchClock } from './punches';
import { longDay } from './requests';

/**
 * Everything the detail of a saved punch says (C9), and which buttons it offers.
 * `retry` is 'verify' (ask the server again, nothing is resent) or 'send'.
 */
export function describePunchDetail(t, language, row, { tried, ...context } = {}) {
  const state = describePunch(row, context);
  const out = isCheckOut(row);
  const auto = row.attendanceType === 'auto';
  const taken = parseLogTime(row.timestamp);
  const clock = (value) => {
    const date = toDate(value);
    if (!date) return undefined;
    return date.toDateString() === taken?.toDateString() ? formatClock(date) : t('{{day}}, {{time}}', { day: formatDay(date, language), time: formatClock(date) });
  };
  const sentAt = clock(row.uploadAttemptAt);
  const verify = canVerifyRecoveryRow(row);
  const unconfirmed = state.kind === 'attention' && !state.canCorrect && verify;
  const onHold = state.kind === 'waiting' || row.status === 'blocked';

  let banner = null;
  if (unconfirmed) {
    banner = { tone: 'alert', title: t(out ? 'Claudion couldn’t confirm this check-out' : 'Claudion couldn’t confirm this check-in'),
      body: tried ? t('Claudion asked the server again and still can’t confirm it. Nothing was sent twice. Try again later, or ask for a correction.')
        : sentAt ? t('It was sent at {{time}}, but the server didn’t confirm it was saved. Try again, or ask for a correction.', { time: sentAt })
          : t('The server didn’t confirm it was saved. Try again, or ask for a correction.') };
  } else if (state.kind === 'attention') banner = { tone: 'alert', title: t('Needs attention'), body: t(state.reason) };
  else if (state.kind === 'waiting') banner = { tone: 'offline', icon: 'cloud-upload-outline', title: t(state.label), body: t(state.reason) };

  const steps = [{ icon: 'phone-portrait-outline', tone: 'ok', title: t('Saved on this phone'), time: clock(row.createdAt || taken),
    meta: auto ? t(out ? 'Automatic check-out' : 'Automatic check-in') : t(out ? 'Check-out by you' : 'Check-in by you') }];
  const last = clock(row.lastAttemptAt);
  if (state.kind === 'done') {
    steps.push(row.status === 'resolved'
      ? { icon: 'document-text-outline', tone: 'neutral', title: t('Correction sent'), meta: t('An attendance request covers this punch.') }
      : { icon: 'cloud-done-outline', tone: 'ok', title: t('Sent'), meta: t('Your company’s system has this punch.'), time: sentAt || last });
  } else if (row.status === 'rejected') steps.push({ icon: 'alert-circle-outline', tone: 'alert', title: t('Not accepted'), meta: t('Your company’s system didn’t accept it'), time: sentAt || last });
  else if (sentAt) steps.push({ icon: 'cloud-upload-outline', tone: 'warn', title: t('Sent'), time: sentAt, meta: t(row.duplicate ? 'The server didn’t confirm it' : 'The server didn’t answer in time') });
  else if (last) steps.push({ icon: 'cloud-upload-outline', tone: 'warn', title: t('Tried to send'), time: last, meta: t('It didn’t go through. It’s still on this phone.') });

  return {
    title: t(out ? 'Check-out · {{time}}' : 'Check-in · {{time}}', { time: punchClock(row) }),
    subtitle: longDay(taken, language),
    banner,
    rows: [
      [t('Time'), t('{{time}} on this phone', { time: punchClock(row) })],
      row.address && [t('Place'), [row.address, row.accuracy > 0 && t('±{{metres}} m', { metres: Math.round(row.accuracy) })].filter(Boolean).join(' · ')],
      [t('Made by'), auto ? t('Automatic attendance') : t('You')],
      [t('Status'), <Txt key="status" s="bodyM" c={state.tone === 'neutral' ? 'ink2' : state.tone}>{unconfirmed ? t('Not confirmed') : t(state.label)}</Txt>],
    ],
    steps,
    // A punch that still waits offline has nothing to press: the phone sends it.
    retry: unconfirmed ? 'verify' : onHold && row.tenantKey && row.status !== 'syncing' && context.deviceOnline !== false ? 'send' : null,
    canCorrect: !!state.canCorrect || unconfirmed,
  };
}

export function PunchView({ row, rows, online = true, tried, busy, loading, failed, onReload, onRetry, onCorrect, onBack }) {
  const { t, language } = useT();
  // A punch read after the skeleton fades in; one that was there at first paint just shows.
  const waited = useChanged(!row);
  if (!row) {
    return (
      <Screen header={<Header title={t('Saved punch')} onBack={onBack} />}>
        {loading ? <SkeletonList rows={3} /> : failed ? <LoadError body={t('Claudion couldn’t read the punches on this phone.')} onRetry={onReload} />
          : <Empty icon="time-outline" title={t('This punch isn’t on this phone')} body={t('It may be sent already. Look in your history.')} />}
      </Screen>
    );
  }
  const { title, subtitle, banner, rows: lines, steps, retry, canCorrect } = describePunchDetail(t, language, row, { rows, deviceOnline: online, tried });
  const content = (
    <>
      {/* What Try again found eases in and is read out, since focus stays on the button. */}
      {banner ? <View accessibilityLiveRegion="polite"><Banner key={banner.title + banner.body} {...banner} /></View> : null}
      <DetailCard rows={lines} />
      <SectionHead title={t('What happened')} />
      <Card><Steps items={steps} /></Card>
    </>
  );
  return (
    <Screen
      header={<Header title={title} subtitle={subtitle} onBack={onBack} />}
      footer={retry || canCorrect ? (
        <>
          {retry ? <Button label={t('Try again')} icon="refresh-outline" loading={busy} onPress={() => onRetry(retry)} /> : null}
          {canCorrect ? <Button kind={retry ? 'tertiary' : 'primary'} label={t('Ask for a correction')} disabled={busy} onPress={onCorrect} /> : null}
        </>
      ) : null}
    >
      {waited ? <Reveal style={{ gap: SPACE.lg }}>{content}</Reveal> : content}
    </Screen>
  );
}
