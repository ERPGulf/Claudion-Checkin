/* eslint-disable react/prop-types */
import React from 'react';
import { useT } from '../../strings';
import { Appear, Banner, Button, Card, Empty, Header, ListRow, Screen, Status, Txt } from '../../ui';
import { AUTO_STATES, AutoView, useChanged } from './cards';

/**
 * The one thing most worth saying, with its button. `action` is 'allow',
 * 'location', 'battery' or 'saver'; the container knows what each one opens.
 * Phone makers "may stop or delay" the app: never say that it is paused.
 */
export function describeHealth(t, { state = 'active', android, optimised, saver, weak }) {
  if (state === 'location_services_disabled') {
    return { tone: 'warn', title: t('Location is off on this phone'), body: t('Turn on location so automatic attendance can work again.'), action: 'location', label: t('Turn on location') };
  }
  if (state === 'permission') {
    return { tone: 'warn', title: t('Claudion needs your location all the time'), action: 'allow', label: t('Allow location'),
      body: t(android ? 'Choose “Allow all the time” and precise location, so it works while the app is closed.' : 'Choose “Always” and keep Precise Location on, so it works while the app is closed.') };
  }
  if (state === 'unavailable') return { tone: 'alert', title: t('Automatic attendance couldn’t start'), body: t('Ask your HR team if you have a work location. Until then, check in and out yourself.') };
  if (optimised) {
    return { tone: 'warn', title: t('Battery saving is on for Claudion'), action: 'battery', label: t('Open battery settings'),
      body: t('Some phones close apps in the background. That may stop or delay automatic check-in and check-out.') };
  }
  if (saver) {
    return { tone: 'warn', title: t(android ? 'Battery saver is on' : 'Low Power Mode is on'), body: t('Your phone may stop or delay automatic check-in and check-out until you turn it off.'),
      ...(android ? { action: 'saver', label: t('Open battery settings') } : null) };
  }
  if (weak) return { tone: 'info', title: t('Location signal is weak'), body: t('You’re still checked in.') };
  return null;
}

/** Route `Auto attendance` (C4, and the states behind C5). */
export function AutoScreenView({ state = 'active', body, android, optimised, saver, weak, notifications, busy, onAction, onSettings, onBack }) {
  const { t } = useT();
  const header = <Header title={t('Automatic attendance')} subtitle={t('Keep it working on this phone')} onBack={onBack} />;
  const issue = describeHealth(t, { state, android, optimised, saver, weak });
  // Back from the phone's settings: a fixed problem gives way to the card that says so, easing in.
  const fixed = useChanged(issue?.title ?? null);
  if (state === 'missing' || state === 'disabled') {
    return (
      <Screen header={<Header title={t('Automatic attendance')} onBack={onBack} />}>
        {state === 'missing' ? <Empty icon="navigate-outline" title={t('Not in this version of the app')} body={t('Update Claudion to use automatic attendance.')} />
          : <Empty icon="navigate-outline" title={t('Automatic attendance is off')} body={t('Your company hasn’t turned it on for you. Check in and out yourself.')} />}
      </Screen>
    );
  }

  const row = (ok, unknown) => <Status label={unknown ? t('Checking') : ok ? t('On') : t('Check this')} tone={unknown ? 'neutral' : ok ? 'ok' : 'warn'} style={{ alignSelf: 'center' }} />;
  const tone = (ok, unknown) => (unknown ? 'neutral' : ok ? 'ok' : 'warn');
  const located = !['location_services_disabled', 'permission'].includes(state);
  const checking = state === 'access_unknown';
  const working = <AutoView state={AUTO_STATES[state] ? state : 'starting'} body={body} />;
  return (
    <Screen header={header} footer={issue?.action ? <Button label={issue.label} icon={issue.action === 'allow' ? 'locate-outline' : 'open-outline'} loading={busy} onPress={() => onAction(issue.action)} /> : null}>
      {issue ? <Banner key={issue.title} tone={issue.tone} title={issue.title} body={issue.body} /> : fixed ? <Appear>{working}</Appear> : working}
      <Card flush>
        {android ? <ListRow icon="phone-portrait-outline" tone={tone(!optimised)} title={t('Battery use')} meta={t(optimised ? 'Optimised' : 'Not restricted')} end={row(!optimised)} onPress={() => onAction('battery')} /> : null}
        <ListRow
          icon="location-outline" tone={tone(located, checking)} title={t('Location')} end={row(located, checking)}
          meta={t(checking ? 'Checking location access.' : located ? 'Allowed all the time' : state === 'permission' ? 'Not allowed all the time' : 'Off on this phone')}
          onPress={() => onAction(state === 'permission' ? 'allow' : state === 'location_services_disabled' ? 'location' : 'settings')}
        />
        <ListRow icon="notifications-outline" tone={tone(notifications, notifications == null)} title={t('Notifications')} meta={t(notifications === false ? 'Off for Claudion' : 'Check-ins and check-outs')} end={row(notifications, notifications == null)} onPress={onSettings} last />
      </Card>
      <Txt s="bodyS" c="ink3">{t('Leave Claudion in your recent apps. Swiping it away may stop or delay automatic attendance until you open it again.')}</Txt>
    </Screen>
  );
}
