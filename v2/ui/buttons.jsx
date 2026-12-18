/* eslint-disable react/prop-types */
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import PressableScale from '../../components/common/PressableScale';
import { RADIUS, SIZE, SPACE, shadow, useTheme } from '../theme';
import Icon from './Icon';
import Txt from './Txt';

const KINDS = {
  primary: { bg: 'action', fg: 'onAction', glow: true },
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
  const spread = size === 'L' && !!icon;
  const off = disabled || loading;
  return (
    <PressableScale
      onPress={onPress}
      disabled={off}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={[{
        minHeight: size === 'L' ? SIZE.button : SIZE.touch, borderRadius: size === 'L' ? RADIUS.control : RADIUS.tile,
        paddingHorizontal: size === 'L' ? SPACE.gutter : SPACE.lg, paddingVertical: SPACE.sm, flexDirection: 'row', alignItems: 'center',
        justifyContent: spread ? 'space-between' : 'center', gap: 10,
        backgroundColor: off && k.bg && kind !== 'secondary' ? c.sunken : k.bg ? c[k.bg] : 'transparent',
        borderWidth: k.line ? 1 : 0, borderColor: k.line ? c[k.line] : 'transparent',
      }, k.glow && !off ? shadow(c, 'glow') : null, style]}
      {...rest}
    >
      <Txt s="button" c={off ? 'ink3' : k.fg} style={{ flexShrink: 1 }}>{label}</Txt>
      {loading ? <ActivityIndicator size="small" color={c.ink3} /> : icon ? <Icon name={icon} size={20} c={off ? 'ink3' : k.fg} /> : null}
    </PressableScale>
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
