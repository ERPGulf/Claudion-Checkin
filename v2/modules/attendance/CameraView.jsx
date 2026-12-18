/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { useT } from '../../strings';
import { Button, Card, Header, Icon, IconButton, Screen, Tile, Txt } from '../../ui';

/**
 * The photo step of a punch. `step`: 'camera' | 'photo' | 'permission'. `feed` is the
 * live camera or the picture taken; without it the card shows only the outline.
 */
export default function CameraView({ step = 'camera', out, company, feed, waiting, sending, canAsk = true, onTake, onSwitch, onSend, onRetake, onAllow, onSettings, onBack }) {
  const { c } = useTheme();
  const { t } = useT();
  const subtitle = company
    ? t(out ? 'Sent with your check-out to {{company}}' : 'Sent with your check-in to {{company}}', { company })
    : t(out ? 'Sent with your check-out' : 'Sent with your check-in');
  const header = <Header title={t(out ? 'Check-out photo' : 'Check-in photo')} subtitle={subtitle} onBack={sending ? undefined : onBack} />;

  if (step === 'permission') {
    return (
      <Screen header={header} footer={<Button icon={canAsk ? 'arrow-forward' : 'open-outline'} label={canAsk ? t('Continue') : t('Open Settings')} onPress={canAsk ? onAllow : onSettings} />}>
        <Tile icon="camera-outline" size={64} iconSize={34} />
        <View style={{ gap: SPACE.sm }}>
          <Txt s="title" accessibilityRole="header">{t('Claudion needs the camera')}</Txt>
          <Txt c="ink2">{canAsk ? t('Your company asks for a photo when you check in or out. The camera is used only on this page.') : t('Your company asks for a photo when you check in or out. Allow the camera for Claudion in Settings.')}</Txt>
        </View>
      </Screen>
    );
  }

  const taken = step === 'photo';
  const hint = sending ? t(out ? 'Sending your check-out' : 'Sending your check-in') : taken ? t('Check the photo before you send it') : t('Fit your face inside the oval');
  return (
    <Screen
      header={header}
      footer={taken ? (
        <>
          <Button icon={out ? 'log-out-outline' : 'log-in-outline'} label={out ? t('Check out') : t('Check in')} loading={sending} onPress={onSend} />
          <Button kind="tertiary" size="M" label={t('Retake')} disabled={sending} onPress={onRetake} />
        </>
      ) : (
        <>
          <Button icon="camera-outline" label={t('Take photo')} disabled={waiting} onPress={onTake} />
          <Button kind="tertiary" size="M" label={t('Cancel')} onPress={onBack} />
        </>
      )}
    >
      {/* The feed is square-cornered and set in by 6, so a 20 radius card holds it without clipping (Android). */}
      <Card teal style={{ flexGrow: 1, maxHeight: 560, minHeight: 420, padding: 6 }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {feed ? <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 }}>{feed}</View> : null}
          {taken ? null : (
            <View pointerEvents="none" accessible={false} style={{ width: 230, height: 300, maxHeight: '92%', borderRadius: '50%', borderWidth: 4, borderColor: c.accentBright, backgroundColor: feed ? 'transparent' : c.brand2, alignItems: 'center', justifyContent: 'center' }}>
              {feed ? null : <Icon name="person-outline" size={118} c="onDark2" style={{ opacity: 0.5 }} />}
            </View>
          )}
          {onSwitch && !taken ? <IconButton icon="camera-reverse-outline" label={t('Switch camera')} onPress={onSwitch} style={{ position: 'absolute', top: SPACE.sm, end: SPACE.sm, borderRadius: RADIUS.control }} /> : null}
        </View>
        <Txt c="onDark" align="center" accessibilityLiveRegion="polite" style={{ paddingHorizontal: SPACE.md, paddingTop: SPACE.md, paddingBottom: SPACE.xxl }}>{hint}</Txt>
      </Card>
    </Screen>
  );
}
