/* eslint-disable react/prop-types */
import React, { useRef } from 'react';
import { ActivityIndicator, Animated, View } from 'react-native';
import PressableScale from '../../components/common/PressableScale';
import { RADIUS, SPACE, shadow, useTheme } from '../theme';
import Icon from './Icon';
import { useEnter } from './motion';
import Txt from './Txt';

const STATES = {
  in: { bg: 'action', tile: 'veil', fg: 'onAction', sub: 'onAction', icon: 'log-in-outline', end: 'arrow-forward', glow: true },
  out: { bg: 'brand', tile: 'brand2', fg: 'onDark', sub: 'onDark2', icon: 'log-out-outline', end: 'arrow-forward' },
  working: { bg: 'accentPressed', tile: 'veil', fg: 'onDark', sub: 'onDark', busy: true },
  done: { bg: 'okTint', line: 'ok', tile: 'ok', tileFg: 'onAccent', fg: 'ink', sub: 'ok', icon: 'checkmark' },
  blocked: { bg: 'surface', line: 'alert', tile: 'alertTint', tileFg: 'alert', fg: 'ink', sub: 'alert', icon: 'location-outline', end: 'refresh', endFg: 'accent' },
  break: { bg: 'surface', line: 'warn', tile: 'warnTint', tileFg: 'warn', fg: 'ink', sub: 'ink2', icon: 'cafe-outline', end: 'arrow-forward' },
  offline: { bg: 'sunken', tile: 'surface', tileFg: 'ink3', fg: 'ink2', sub: 'ink3', icon: 'cloud-offline-outline', end: 'refresh' },
};

/**
 * The check-in / check-out action. Presentation only: the caller owns the punch
 * and decides the state. `onTeal` when it sits on the attendance card. Never disabled just because the state looks finished.
 */
export default function Punch({ state = 'in', title, subtitle, icon, onPress, disabled, onTeal, style }) {
  const { c } = useTheme();
  const k = onTeal && state === 'out' ? { ...STATES.out, bg: 'brand2' } : STATES[state];
  // A new state (checking, checked in, blocked) fades in instead of snapping. Not on first show.
  const first = useRef(state);
  const changed = useRef(false);
  if (state !== first.current) changed.current = true;
  const fade = useEnter(state, 180);
  const content = changed.current ? { opacity: fade } : null;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || !onPress || k.busy}
      scaleTo={0.98}
      accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      accessibilityState={{ disabled: !!disabled || !onPress, busy: !!k.busy }}
      accessibilityLiveRegion="polite"
      style={[{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: SPACE.md, paddingStart: SPACE.md, paddingEnd: SPACE.gutter, borderRadius: RADIUS.card, backgroundColor: c[k.bg], borderWidth: k.line ? 1.5 : 0, borderColor: k.line ? c[k.line] : 'transparent' }, k.glow ? shadow(c, 'glow') : null, style]}
    >
      <Animated.View style={[{ width: 48, height: 48, borderRadius: RADIUS.control, alignItems: 'center', justifyContent: 'center', backgroundColor: c[k.tile] }, content]}>
        {k.busy ? <ActivityIndicator color={c.onDark} /> : <Icon name={icon || k.icon} size={26} c={k.tileFg || k.fg} />}
      </Animated.View>
      <Animated.View style={[{ flex: 1, gap: 2 }, content]}>
        <Txt s="title" c={k.fg}>{title}</Txt>
        {subtitle ? <Txt s="bodyS" c={k.sub}>{subtitle}</Txt> : null}
      </Animated.View>
      {k.end && onPress ? <Icon name={k.end} c={k.endFg || k.fg} /> : null}
    </PressableScale>
  );
}
