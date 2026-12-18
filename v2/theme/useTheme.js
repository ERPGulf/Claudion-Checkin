import { useSyncExternalStore } from 'react';
import { useColorScheme } from 'react-native';
import { getSnapshot, setMode, subscribe } from '../../settings/appearance';
import { DARK, LIGHT } from './tokens';

/** `c` is the active palette. Never import LIGHT or DARK in a screen. */
export default function useTheme() {
  const system = useColorScheme();
  const mode = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const isDark = mode === 'system' ? system === 'dark' : mode === 'dark';
  return { c: isDark ? DARK : LIGHT, isDark, mode, setMode };
}
