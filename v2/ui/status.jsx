/* eslint-disable react/prop-types */
import React from 'react';
import { Animated, View } from 'react-native';
import { RADIUS, SPACE, useTheme } from '../theme';
import { useT } from '../strings';
import Icon from './Icon';
import { useEnter } from './motion';
import Txt from './Txt';

const TONES = {
  neutral: ['sunken', 'ink3', 'ink2', 'onDark2'],
  accent: ['accentTint', 'accent', 'accent', 'accentBright'],
  ok: ['okTint', 'ok', 'ok', 'okBright'],
  warn: ['warnTint', 'warn', 'warn', 'warnBright'],
  alert: ['alertTint', 'alert', 'alert', 'alertBright'],
};

/** Status label. `onTeal` for use on the attendance card and other brand surfaces. */
export function Status({ label, tone = 'neutral', onTeal, style }) {
  const { c } = useTheme();
  const [bg, dot, fg, teal] = TONES[tone] || TONES.neutral;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, paddingHorizontal: SPACE.sm, paddingVertical: 4, borderRadius: RADIUS.badge, backgroundColor: c[onTeal ? 'brand2' : bg] }, style]}>
      <View style={{ width: 6, height: 6, borderRadius: 2, backgroundColor: c[onTeal ? teal : dot] }} />
      <Txt s="badge" c={onTeal ? teal : fg} style={{ flexShrink: 1 }}>{label}</Txt>
    </View>
  );
}

const LEVELS = { urgent: ['P1', 'Urgent', 'alert', 'onAccent', 'alert'], high: ['P2', 'High', 'warn', 'onAccent', 'warn'], medium: ['P3', 'Medium', 'accent', 'onAccent', 'ink2'], low: ['P4', 'Low', 'sunken', 'ink2', 'ink2'] };

export function Priority({ level = 'medium' }) {
  const { c } = useTheme();
  const { t } = useT();
  const [code, label, bg, fg, ink] = LEVELS[level] || LEVELS.medium;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessible accessibilityLabel={t(label)}>
      <View style={{ paddingHorizontal: 4, paddingVertical: 2, borderRadius: 4, backgroundColor: c[bg] }}><Txt s="mono" c={fg} ltr>{code}</Txt></View>
      <Txt s="label" c={ink}>{t(label)}</Txt>
    </View>
  );
}

/** Small number beside a heading. */
export function Count({ value, tone }) {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: SPACE.sm, paddingVertical: 2, borderRadius: RADIUS.badge, backgroundColor: c[tone === 'accent' ? 'accentTint' : 'sunken'] }}>
      <Txt s="caption" c={tone === 'accent' ? 'accent' : 'ink2'}>{value}</Txt>
    </View>
  );
}

const BANNERS = { offline: ['sunken', 'ink2', 'cloud-offline-outline'], info: ['accentSurface', 'accent', 'information-circle-outline'], warn: ['warnTint', 'warn', 'warning-outline'], alert: ['alertTint', 'alert', 'alert-circle-outline'] };

/** Message inside a page. `children` goes under the text (a button, usually). */
export function Banner({ tone = 'info', title, body, icon, children, style }) {
  const { c } = useTheme();
  const [bg, fg, glyph] = BANNERS[tone];
  // Eases in when it appears or changes tone, so a new message is noticed without a jump.
  const enter = useEnter(tone);
  return (
    <Animated.View accessibilityRole={tone === 'alert' ? 'alert' : undefined} style={[{ flexDirection: 'row', gap: SPACE.md, paddingHorizontal: 14, paddingVertical: SPACE.md, borderRadius: RADIUS.control, backgroundColor: c[bg], opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [-4, 0] }) }] }, style]}>
      <Icon name={icon || glyph} size={20} c={fg} />
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Txt s="label">{title}</Txt> : null}
        {body ? <Txt s="bodyS" c="ink2">{body}</Txt> : null}
        {children}
      </View>
    </Animated.View>
  );
}

export function Avatar({ initials, size = 40, tint }) {
  const { c } = useTheme();
  return (
    <View accessible={false} style={{ width: size, height: size, borderRadius: size >= 64 ? RADIUS.card : size <= 28 ? RADIUS.tileS : RADIUS.control, alignItems: 'center', justifyContent: 'center', backgroundColor: c[tint ? 'accentTint' : 'brand'] }}>
      <Txt s={size >= 64 ? 'title' : size <= 28 ? 'badge' : 'label'} c={tint ? 'accent' : 'onDark'} align="center" maxFontSizeMultiplier={1.2}>{initials}</Txt>
    </View>
  );
}
