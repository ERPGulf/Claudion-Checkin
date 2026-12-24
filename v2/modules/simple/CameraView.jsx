/* eslint-disable react/prop-types */
import React, { useEffect, useRef } from 'react';
import { Animated, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { EASE_OUT } from '../../ui';
import { Btn, M, Page, Round, Sign, T, useKit } from './kit';

/** The live picture in a circle. Android does not clip a camera to a round shape, so the page is drawn over its corners. */
function Lens({ size, children }) {
  const { c } = useKit();
  const reduced = useReducedMotion();
  const open = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(open, { toValue: 1, duration: 260, easing: EASE_OUT, useNativeDriver: true }).start(); }, [open]);
  const edge = Math.ceil(size * 0.22);
  return (
    <Animated.View style={{ width: size, height: size, opacity: open, transform: [{ scale: reduced ? 1 : open.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) }] }}>
      <View style={{ flex: 1, backgroundColor: '#0D3A41', alignItems: children ? undefined : 'center', justifyContent: 'center' }}>{children || <Sign name="person" size={size * 0.6} c="#4B7F86" />}</View>
      <View pointerEvents="none" style={{ position: 'absolute', top: -edge, bottom: -edge, start: -edge, end: -edge, borderRadius: size, borderWidth: edge, borderColor: c.ground }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: -4, bottom: -4, start: -4, end: -4, borderRadius: size, borderWidth: 10, borderColor: c.go }} />
    </Animated.View>
  );
}

/** The photo step of a punch. The props are those of attendance/CameraView. */
export default function CameraView({ step = 'camera', out, feed, waiting, sending, canAsk = true, onTake, onSwitch, onSend, onRetake, onAllow, onSettings, onBack }) {
  const { t } = useKit();
  const { top, bottom } = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const size = Math.min(340, width - 64, height * 0.42);
  const taken = step === 'photo';
  const ask = step === 'permission';
  const title = ask ? t('Claudion needs the camera') : sending ? t('Wait a moment') : taken ? t('Is the photo clear?') : t('Look at the phone');
  const round = ask ? { sign: canAsk ? 'camera' : 'settings', word: canAsk ? t('Allow') : t('Open Settings'), onPress: canAsk ? onAllow : onSettings }
    : taken ? { sign: out ? 'out' : 'in', word: sending ? t('Sending…') : out ? t('Check out') : t('Check in'), busy: sending, onPress: sending ? undefined : onSend }
      : { sign: 'camera', word: t('Photo'), onPress: waiting ? undefined : onTake };
  const side = (sign, word, onPress) => (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Btn sign={sign} label={word} onPress={onPress} style={{ width: 68, minHeight: 68 }} />
      <T align="center" accessible={false} importantForAccessibility="no">{word}</T>
    </View>
  );
  return (
    <Page>
      <View style={{ flex: 1, paddingTop: top + 12, paddingHorizontal: M, paddingBottom: Math.max(16, bottom), alignItems: 'center' }}>
        <T s="state" w={7} align="center" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ alignSelf: 'stretch' }}>{title}</T>
        {ask ? <T s="word" c="soft" align="center" style={{ alignSelf: 'stretch', paddingTop: 8 }}>{t('Your company asks for a photo when you check in or out.')}</T> : null}
        <View style={{ flex: 1, justifyContent: 'center' }}>{ask ? <Sign name="camera" size={140} /> : <Lens size={size}>{feed}</Lens>}</View>
        <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
          <View style={{ flex: 1, alignItems: 'flex-start' }}>{sending ? null : taken ? side('again', t('Again'), onRetake) : side('cross', t('Cancel'), onBack)}</View>
          <Round size={128} {...round} />
          <View style={{ flex: 1, alignItems: 'flex-end' }}>{onSwitch && !taken && !ask ? side('flip', t('Turn'), onSwitch) : null}</View>
        </View>
      </View>
    </Page>
  );
}
