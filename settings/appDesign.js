import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { selectFeatureSettings } from '../redux/Slices/FeatureSettingsSlice';

/**
 * Which of the two 2.0 designs a person sees: `standard`, or `simple` with big
 * signs and few words. Both show the same data and send the same requests.
 *
 * Same store shape as settings/appearance.js, and like it a choice of this
 * phone, so it survives signing out.
 */
export const APP_DESIGN_KEY = 'settings_app_design';
export const APP_DESIGNS = ['standard', 'simple'];

let chosen = null;
const listeners = new Set();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
/** What the person picked in Profile; null while they never did. */
export const getSnapshot = () => chosen;

/** Await before the first render: the design decides which screens mount. */
export async function hydrate() {
  try {
    const stored = await AsyncStorage.getItem(APP_DESIGN_KEY);
    if (APP_DESIGNS.includes(stored)) chosen = stored;
  } catch {
    // Keep the default; a display choice is not worth blocking the start for.
  }
  emit();
}

export async function setDesign(next) {
  if (!APP_DESIGNS.includes(next) || next === chosen) return;
  chosen = next;
  emit();
  try {
    await AsyncStorage.setItem(APP_DESIGN_KEY, next);
  } catch {
    // Costs the choice on the next start, not now.
  }
}

/**
 * The person's own choice, then the company's (`app_design` in the settings
 * answer, docs/claudion-2/API_REQUESTS.md), then `standard`.
 */
export default function useAppDesign() {
  const mine = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const company = useSelector(selectFeatureSettings)?.app_design;
  return mine || (APP_DESIGNS.includes(company) ? company : 'standard');
}
