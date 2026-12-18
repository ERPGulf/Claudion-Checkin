/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useT } from '../strings';
import { RADIUS, useTheme } from '../theme';

/** Glyphs that point somewhere are mirrored in Arabic. */
const DIRECTIONAL = /^(chevron-(back|forward)|arrow-(back|forward)|send|log-(in|out)|exit|return)/;

/** Ionicons name, same as `Icon/<name>` in Figma. */
export default function Icon({ name, size = 22, c: colour = 'ink', style }) {
  const { c } = useTheme();
  const { isRTL } = useT();
  return (
    <Ionicons
      name={name}
      size={size}
      color={c[colour] || colour}
      accessible={false}
      importantForAccessibility="no"
      style={[isRTL && DIRECTIONAL.test(name) ? { transform: [{ scaleX: -1 }] } : null, style]}
    />
  );
}

const TONES = {
  brand: ['accentSurface', 'accent'],
  ok: ['okTint', 'ok'],
  warn: ['warnTint', 'warn'],
  alert: ['alertTint', 'alert'],
  neutral: ['sunken', 'ink2'],
  accent: ['accentTint', 'accent'],
  action: ['action', 'onAction'],
};

/** The rounded square that carries a leading icon. */
export function Tile({ icon, tone = 'brand', size = 36, iconSize, bg, fg }) {
  const { c } = useTheme();
  const [fill, ink] = TONES[tone] || TONES.brand;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size >= 64 ? RADIUS.card : size >= 44 ? RADIUS.control : size <= 32 ? RADIUS.tileS : RADIUS.tile,
        alignItems: 'center', justifyContent: 'center', backgroundColor: c[bg || fill],
      }}
    >
      <Icon name={icon} size={iconSize || Math.round(size * 0.55)} c={fg || ink} />
    </View>
  );
}
