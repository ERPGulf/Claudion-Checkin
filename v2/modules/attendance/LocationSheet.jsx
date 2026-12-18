/* eslint-disable react/prop-types */
import React from 'react';
import { Linking, Platform, View } from 'react-native';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { useT } from '../../strings';
import { Button, Sheet, Tile, Txt } from '../../ui';

/**
 * A7: what to change in Settings, for when the phone no longer asks. `precise` is the
 * current answer of readLocationAccess(). For automatic attendance, so it needs "Always".
 */
export default function LocationSheet({ visible, site, precise, onClose }) {
  const { c } = useTheme();
  const { t } = useT();
  const steps = [
    t('Open Settings'),
    Platform.OS === 'android' ? t('Permissions › Location › Allow all the time') : t('Location › Always'),
    precise ? null : t('Turn on Precise Location'),
  ].filter(Boolean);
  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ paddingHorizontal: SPACE.gutter, gap: SPACE.lg, marginTop: -SPACE.xxl }}>
        <Tile icon="location-outline" tone="warn" size={48} iconSize={24} />
        <View style={{ gap: SPACE.xs }}>
          <Txt s="title" accessibilityRole="header">{t('Allow location all the time')}</Txt>
          <Txt c="ink2">{site
            ? t('Your company records attendance automatically at {{place}}. To do that while Claudion is closed, location access has to be set to Always. Only arrivals and departures are recorded.', { place: site })
            : t('Your company records attendance automatically. To do that while Claudion is closed, location access has to be set to Always. Only arrivals and departures are recorded.')}</Txt>
        </View>
        <View style={{ borderRadius: RADIUS.card, backgroundColor: c.sunken, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xs }}>
          {steps.map((step, i) => (
            <View key={step} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <View style={{ minWidth: 24, minHeight: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface }}><Txt s="label" c="accent" align="center" maxFontSizeMultiplier={1.2}>{i + 1}</Txt></View>
              <Txt s="bodyM" style={{ flex: 1 }}>{step}</Txt>
            </View>
          ))}
        </View>
        <View style={{ gap: SPACE.sm }}>
          <Button icon="open-outline" label={t('Open Settings')} onPress={() => { onClose(); Linking.openSettings(); }} />
          <Button kind="tertiary" size="M" label={t('Not now')} onPress={onClose} />
        </View>
      </View>
    </Sheet>
  );
}
