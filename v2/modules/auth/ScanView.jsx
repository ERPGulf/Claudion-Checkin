/* eslint-disable react/prop-types */
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, View } from 'react-native';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Button, EASE_OUT, Empty, Header, Icon, Screen, Txt } from '../../ui';

const FRAME = 220;

function Corner({ style }) {
  const { c } = useTheme();
  return <View style={[{ position: 'absolute', width: 44, height: 44, borderColor: c.accentBright }, style]} />;
}

/**
 * The camera cannot be clipped to a rounded box safely on Android, so a frame in
 * the page colour is drawn over its corners instead.
 */
function Viewfinder({ camera, warming }) {
  const { c } = useTheme();
  const { t } = useT();
  const edge = SPACE.md;
  // The cover fades off the first picture instead of cutting to it; it comes back at once.
  const cover = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (warming) cover.setValue(1);
    else Animated.timing(cover, { toValue: 0, duration: 200, easing: EASE_OUT, useNativeDriver: true }).start();
  }, [warming, cover]);
  return (
    <View style={{ height: 392 + edge * 2, marginHorizontal: -edge, marginTop: 4 - edge }}>
      <View style={{ position: 'absolute', top: edge, bottom: edge, start: edge, end: edge, backgroundColor: c.brand }}>{camera}</View>
      <Animated.View pointerEvents="none" accessibilityElementsHidden={!warming} importantForAccessibility={warming ? 'auto' : 'no-hide-descendants'} style={{ position: 'absolute', top: edge, bottom: edge, start: edge, end: edge, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center', opacity: cover }}>
        <Icon name="qr-code-outline" size={96} c="onDark2" style={{ opacity: 0.6 }} />
        {camera && warming ? <View style={{ position: 'absolute', bottom: SPACE.gutter, flexDirection: 'row', gap: SPACE.sm }}><ActivityIndicator size="small" color={c.onDark} /><Txt s="bodyS" c="onDark">{t('Preparing camera…')}</Txt></View> : null}
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderWidth: edge, borderColor: c.canvas, borderRadius: edge + RADIUS.hero, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: FRAME, height: FRAME }}>
          <Corner style={{ top: 0, start: 0, borderTopWidth: 4, borderStartWidth: 4, borderTopStartRadius: RADIUS.control }} />
          <Corner style={{ top: 0, end: 0, borderTopWidth: 4, borderEndWidth: 4, borderTopEndRadius: RADIUS.control }} />
          <Corner style={{ bottom: 0, start: 0, borderBottomWidth: 4, borderStartWidth: 4, borderBottomStartRadius: RADIUS.control }} />
          <Corner style={{ bottom: 0, end: 0, borderBottomWidth: 4, borderEndWidth: 4, borderBottomEndRadius: RADIUS.control }} />
        </View>
      </View>
    </View>
  );
}

/** S3. `camera` is the live preview; `warming` covers it until the first picture. */
export default function ScanView({ camera, warming = true, denied, rejected, onAllow, onAgain, onPhotos, onCompany, onBack }) {
  const { t } = useT();
  return (
    <Screen
      header={<Header title={t('Scan company QR')} subtitle={t('Point the camera at the QR code your company gave you')} onBack={onBack} />}
      footer={(
        <>
          {rejected && !denied ? <Button label={t('Scan again')} icon="scan-outline" onPress={onAgain} /> : null}
          <Button kind="secondary" label={t('Choose from photos')} icon="images-outline" onPress={onPhotos} />
          {onCompany ? <Button kind="tertiary" size="M" label={t('Enter a company code instead')} onPress={onCompany} /> : null}
        </>
      )}
    >
      {denied ? (
        <Empty icon="camera-outline" title={t('Camera access needed')} body={t('Scanning your setup QR code needs the camera. Allow access, or turn it on for Claudion in your device Settings.')} action={t('Try again')} onAction={onAllow} />
      ) : <Viewfinder camera={camera} warming={warming} />}
    </Screen>
  );
}
