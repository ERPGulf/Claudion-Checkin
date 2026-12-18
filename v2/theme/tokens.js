import { Platform } from 'react-native';
/**
 * Claudion 2.0 "Swiss Utility" tokens, exported from the Figma collection of the
 * same name. Change a colour in Figma first, then here.
 *
 * Rules that keep the design working:
 *  - `action` (mint) is the one primary action per screen; its text is `onAction`.
 *  - `ok` / `warn` / `alert` only ever mean status.
 *  - Text on `brand` surfaces uses the `onDark*` and `*Bright` tokens.
 *  - Controls inside the teal attendance card use the `hero*` tokens.
 */
export const LIGHT = {
  canvas: '#F4F5F7',
  surface: '#FFFFFF',
  sunken: '#EDEFF2',
  ink: '#15181B',
  ink2: '#4A4F55',
  ink3: '#63686E',
  line: '#E3E5E9',
  accent: '#084048',
  accentPressed: '#0B5A63',
  accentTint: '#D5F7EE',
  onAccent: '#FFFFFF',
  ok: '#2A7530',
  okTint: '#E6F4E2',
  warn: '#9A5800',
  warnTint: '#FCEBCF',
  alert: '#B9332A',
  alertTint: '#FCE4E1',
  scrim: '#05282E',
  accentSurface: '#EAFAF5',
  lineStrong: '#C8CDD3',
  brand2: '#0E5059',
  brandLine: '#24606A',
  onDark: '#FFFFFF',
  onDark2: '#A7CACA',
  accentBright: '#20E0B0',
  okBright: '#9BE07A',
  warnBright: '#F4B740',
  alertBright: '#FFA89A',
  veil: 'rgba(255, 255, 255, 0.16)',
  brand: '#084048',
  action: '#20E0B0',
  onAction: '#084048',
  glow: 'rgba(32, 224, 176, 0.45)',
  heroControl: '#FFFFFF',
  heroMuted: '#EDEFF2',
  heroLine: '#C8CDD3',
};

export const DARK = {
  canvas: '#1F2226',
  surface: '#292D32',
  sunken: '#353A40',
  ink: '#ECEEF0',
  ink2: '#BEC4CA',
  ink3: '#A0A7AE',
  line: '#383D43',
  accent: '#8CC8BD',
  accentPressed: '#28606A',
  accentTint: '#2C4346',
  onAccent: '#10262A',
  ok: '#9DCBA9',
  okTint: '#2F3E35',
  warn: '#DFBB7E',
  warnTint: '#42392A',
  alert: '#EBA9A2',
  alertTint: '#483330',
  scrim: '#0B0D0F',
  accentSurface: '#273538',
  lineStrong: '#626B74',
  brand2: '#27525A',
  brandLine: '#3F6B73',
  onDark: '#F1F4F4',
  onDark2: '#B4CBCB',
  accentBright: '#7FD0BD',
  okBright: '#B0D3A1',
  warnBright: '#E6C07D',
  alertBright: '#F0B4AA',
  veil: 'rgba(255, 255, 255, 0.12)',
  brand: '#1E454C',
  action: '#62BDA6',
  onAction: '#0C2629',
  glow: 'rgba(0, 0, 0, 0.18)',
  heroControl: '#1E454C',
  heroMuted: '#183A40',
  heroLine: '#5B8890',
};

/** 4 pt rhythm. `gutter` is the screen side margin. */
export const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, gutter: 20, xl: 24, xxl: 32 };

export const RADIUS = { badge: 6, tileS: 8, tile: 10, control: 12, toast: 14, card: 16, hero: 20 };

export const SIZE = { touch: 44, button: 56, field: 52, icon: 22 };

// The Figma effect styles (Swiss Utility/Raised, Overlay, Glow), drawn by boxShadow so
// Android shows the same soft, layered shadow as iOS instead of its flat grey
// elevation. Android before 9 has no boxShadow and keeps elevation.
const OLD_ANDROID = Platform.OS === 'android' && Platform.Version < 28;
const SHADOWS = {
  raised: ['0px 1px 2px 0px rgba(20, 23, 28, 0.06), 0px 6px 18px -2px rgba(20, 23, 28, 0.07)', 2],
  overlay: ['0px 16px 40px 0px rgba(20, 23, 28, 0.18)', 12],
  // Mint under the primary action in light mode, a plain soft shadow in dark.
  glow: ['0px 8px 22px -4px rgba(32, 224, 176, 0.45)', 3],
  glowDark: ['0px 8px 22px -4px rgba(0, 0, 0, 0.18)', 3],
};
export const shadow = (c, kind) => {
  const [boxShadow, elevation] = SHADOWS[kind === 'glow' && c === DARK ? 'glowDark' : kind];
  return OLD_ANDROID ? { elevation } : { boxShadow };
};
