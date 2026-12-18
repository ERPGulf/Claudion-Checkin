/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { isolateBidi } from '../../../localization';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Banner, Button, Card, ListRow, Screen, Tile, Txt } from '../../ui';
import { AuthTop, Heading } from './parts';

const TOP = { paddingTop: 12 };

/**
 * S9, shown before any system location prompt. The sentence about location while
 * the app is closed is required by Google Play: keep it when the copy changes.
 * `hints` is what to choose in each system prompt.
 */
export function LocationWhyView({ company, hints, offline, busy, onContinue, onSkip }) {
  const { t } = useT();
  return (
    <Screen
      header={<AuthTop logo />}
      contentStyle={TOP}
      footer={(
        <>
          <Button label={t('Continue')} icon="arrow-forward" loading={busy} onPress={onContinue} />
          {onSkip ? <Button kind="tertiary" size="M" label={t('Not now')} disabled={busy} onPress={onSkip} /> : null}
        </>
      )}
    >
      <Tile icon="navigate-outline" size={64} iconSize={34} />
      <Heading title={t('Check in automatically when you arrive')} body={t('{{company}} uses automatic attendance. Claudion uses your location to check you in when you arrive at your work site and out when you leave, even when the app is closed or not in use.', { company: company ? isolateBidi(company) : t('Your company') })} />
      <Card flush>
        <ListRow icon="location-outline" tone="brand" title={t('Only arrivals and departures')} meta={t('Where you go in between is never recorded')} last={!offline} />
        {offline ? <ListRow icon="cloud-offline-outline" tone="brand" title={t('Works without a connection')} meta={t('Punches are saved and sent later')} last /> : null}
      </Card>
      {hints.length ? <Banner title={t('Your phone asks next')} body={hints.join('\n')} /> : null}
      <Txt s="bodyS" c="ink3">{t('Battery saving may stop or delay automatic attendance. You can change location access at any time in Settings.')}</Txt>
    </Screen>
  );
}

/** S10, only when the system will not ask again. `steps` are the taps in Settings. */
export function LocationSettingsView({ steps, onOpen, onLater }) {
  const { c } = useTheme();
  const { t } = useT();
  return (
    <Screen
      header={<AuthTop logo />}
      contentStyle={TOP}
      footer={(
        <>
          <Button label={t('Open Settings')} icon="open-outline" onPress={onOpen} />
          <Button kind="tertiary" size="M" label={t('Do it later')} onPress={onLater} />
        </>
      )}
    >
      <Tile icon="settings-outline" tone="warn" size={64} iconSize={34} />
      <Heading title={t('One more step in Settings')} body={t('Automatic attendance needs your location even when Claudion is closed. Your phone only offers this in Settings.')} />
      <View style={{ borderRadius: RADIUS.card, backgroundColor: c.sunken, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xs }}>
        {steps.map((step, i) => (
          <View key={step} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            <View style={{ width: 24, minHeight: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}><Txt s="label" c="accent" align="center" maxFontSizeMultiplier={1.2}>{i + 1}</Txt></View>
            <Txt s="bodyM" style={{ flex: 1 }}>{step}</Txt>
          </View>
        ))}
      </View>
      <Txt s="bodyS" c="ink3">{t('Until then, Attendance shows “Needs permission” with the same steps.')}</Txt>
    </Screen>
  );
}
