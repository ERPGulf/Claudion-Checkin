/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import PressableScale from '../../components/common/PressableScale';
import { RADIUS, SIZE, SPACE, shadow, useTheme } from '../theme';
import { useT } from '../strings';
import Icon from './Icon';
import { EASE_OUT } from './motion';
import Txt from './Txt';

const KINDS = {
  primary: { bg: 'action', fg: 'onAction', raised: true },
  dark: { bg: 'brand', fg: 'onDark' },
  secondary: { bg: 'surface', fg: 'ink', line: 'lineStrong' },
  tertiary: { fg: 'accent' },
  danger: { bg: 'alertTint', fg: 'alert' },
  hero: { bg: 'heroControl', fg: 'ink', line: 'heroLine' },
};

/**
 * One `primary` per screen. `size="L"` is the 56 pt full-width action (label at
 * the start, icon at the end); `size="M"` is 44 pt and centred.
 */
export function Button({ label, onPress, kind = 'primary', size = 'L', icon, disabled, loading, style, ...rest }) {
  const { c } = useTheme();
  const k = KINDS[kind];
  // A button that is working keeps its colour; grey means it cannot be used.
  const off = disabled && !loading;
  const inactive = !!(disabled || loading);
  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: !!loading }}
      style={[frame(c, kind, size, off, size === 'L' && !!icon), style]}
      {...rest}
    >
      <Txt s="button" c={off ? 'ink3' : k.fg} style={{ flexShrink: 1 }}>{label}</Txt>
      {loading ? <ActivityIndicator size="small" color={c[k.fg]} /> : icon ? <Icon name={icon} size={20} c={off ? 'ink3' : k.fg} /> : null}
    </PressableScale>
  );
}

/** The shape and colour of a `Button`, shared with `HoldButton`. */
function frame(c, kind, size, off, spread) {
  const k = KINDS[kind];
  return [{
    minHeight: size === 'L' ? SIZE.button : SIZE.touch, borderRadius: size === 'L' ? RADIUS.control : RADIUS.tile,
    paddingHorizontal: size === 'L' ? SPACE.gutter : SPACE.lg, paddingVertical: SPACE.sm, flexDirection: 'row', alignItems: 'center',
    justifyContent: spread ? 'space-between' : 'center', gap: 10,
    backgroundColor: off && k.bg && kind !== 'secondary' ? c.sunken : k.bg ? c[k.bg] : 'transparent',
    borderWidth: k.line ? 1 : 0, borderColor: k.line ? c[k.line] : 'transparent',
  }, k.raised && !off ? shadow(c, 'raised') : null];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * A button that acts only once it has been held for `hold` ms, for an answer a stray tap
 * must never give (approving a sign-in). While held, a fill runs across it; let go early
 * and it drains back. `label` is what shows ("Hold to approve"); `action` is the name a
 * screen reader uses ("Approve"), and a screen reader's double tap acts at once, being
 * deliberate already. No haptic of its own: the screen that shows the outcome buzzes.
 *
 * The fill is three unclipped pieces, a fixed start cap, a middle that stretches and an
 * end cap that moves with it, because Android's clipping drops children and squares
 * rounded corners. They overlap by a point, so the group is composited before its opacity.
 */
export function HoldButton({ label, action, onConfirm, kind = 'primary', size = 'L', disabled, style, hold = 1000 }) {
  const { c } = useTheme();
  const { isRTL } = useT();
  const k = KINDS[kind];
  const [width, setWidth] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const pressed = useRef(new Animated.Value(0)).current;
  // A timer decides, not the fill's end: it keeps time whatever happens to the animation.
  const timer = useRef(null);
  const latest = useRef(null);
  latest.current = { onConfirm, disabled };
  useEffect(() => () => clearTimeout(timer.current), []);
  const ease = (value, toValue, duration) => Animated.timing(value, { toValue, duration, easing: EASE_OUT, useNativeDriver: true }).start();
  const start = () => {
    clearTimeout(timer.current);
    ease(pressed, 1, 120);
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: hold, easing: Easing.linear, useNativeDriver: true }).start();
    timer.current = setTimeout(() => { if (!latest.current.disabled) latest.current.onConfirm(); }, hold);
  };
  const end = () => { clearTimeout(timer.current); ease(pressed, 0, 160); ease(progress, 0, 200); };

  const border = k.line ? 1 : 0;
  const r = (size === 'L' ? RADIUS.control : RADIUS.tile) - border;
  const run = Math.max(width - border * 2 - r * 2, 0);
  const piece = { position: 'absolute', top: 0, bottom: 0, backgroundColor: c[k.fg] };
  const fill = width ? (
    <Animated.View pointerEvents="none" needsOffscreenAlphaCompositing style={[StyleSheet.absoluteFill, { opacity: progress.interpolate({ inputRange: [0, 0.05], outputRange: [0, 0.18], extrapolate: 'clamp' }) }]}>
      <View style={[piece, { start: 0, width: r + 1, borderTopStartRadius: r, borderBottomStartRadius: r }]} />
      <Animated.View style={[piece, { start: r, width: run, transformOrigin: isRTL ? 'right' : 'left', transform: [{ scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [0.001, 1] }) }] }]} />
      <Animated.View style={[piece, { start: r - 1, width: r + 1, borderTopEndRadius: r, borderBottomEndRadius: r, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, isRTL ? -run : run] }) }] }]} />
    </Animated.View>
  ) : null;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={action}
      accessibilityState={{ disabled: !!disabled }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={({ nativeEvent }) => { if (nativeEvent.actionName === 'activate' && !disabled) onConfirm(); }}
      disabled={disabled}
      hitSlop={8}
      onPressIn={start}
      onPressOut={end}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[frame(c, kind, size, disabled, false), style, { transform: [{ scale: pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] }) }] }]}
    >
      {fill}
      <Txt s="button" c={disabled ? 'ink3' : k.fg} align="center" style={{ flexShrink: 1 }}>{label}</Txt>
    </AnimatedPressable>
  );
}

const ICON_KINDS = {
  outline: { bg: 'surface', fg: 'ink', line: 'line' },
  plain: { fg: 'ink' },
  tint: { bg: 'accentSurface', fg: 'accent' },
  inverse: { bg: 'brand', fg: 'onDark' },
  accent: { bg: 'action', fg: 'onAction' },
};

/** 44 pt icon button. `label` is required: it is the only name a screen reader has. */
export function IconButton({ icon, label, onPress, kind = 'outline', dot, size = SIZE.touch, disabled, style }) {
  const { c } = useTheme();
  const k = ICON_KINDS[kind];
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      hitSlop={4}
      style={[{
        width: size, height: size, borderRadius: RADIUS.control, alignItems: 'center', justifyContent: 'center',
        backgroundColor: k.bg ? c[k.bg] : 'transparent', borderWidth: k.line ? 1 : 0, borderColor: k.line ? c[k.line] : 'transparent',
      }, style]}
    >
      <Icon name={icon} c={disabled ? 'ink3' : k.fg} />
      {dot ? <View style={{ position: 'absolute', top: 6, end: 4, width: 10, height: 10, borderRadius: 5, backgroundColor: c.alert, borderWidth: 2, borderColor: c.surface }} /> : null}
    </PressableScale>
  );
}

/** Text link, 44 pt tall. */
export function LinkButton({ label, onPress, icon, c: colour = 'accent', style }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={[{ minHeight: SIZE.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 }, style]}>
      <Txt s="label" c={colour}>{label}</Txt>
      {icon ? <Icon name={icon} size={14} c={colour} /> : null}
    </PressableScale>
  );
}
