import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { selectFeatureSettings } from '../../redux/Slices/FeatureSettingsSlice';
import { FEATURES, isFeatureEnabled } from '../../utils/featureSettings';
import { SAMPLE_DATA } from '../flags';

/** In the order Home and the switcher show them. `route` is the root stack route. */
export const MODULES = [
  { key: 'attendance', route: 'Attendance action', name: 'Attendance', icon: 'time-outline' },
  { key: 'assistant', route: 'AI assistant', name: 'AI assistant', icon: 'chatbubbles-outline' },
  { key: 'implementor', route: 'Implementor', name: 'Implementor', icon: 'briefcase-outline' },
  { key: 'stock', route: 'Stock', name: 'Stock', icon: 'cube-outline' },
  { key: 'hr', route: 'HR', name: 'HR self-service', icon: 'document-text-outline' },
  { key: 'twofactor', route: 'Two-factor', name: 'Two-factor', icon: 'shield-checkmark-outline' },
];

/**
 * Modules the signed-in person has. The server does not send a module list yet
 * (docs/claudion-2/API_REQUESTS.md, item 1), so modules without a backend exist
 * only in sample-data builds. Replace this with the server answer when it ships.
 */
export function availableModules(settings, sample = SAMPLE_DATA) {
  if (settings?.testModules) return MODULES.filter(({ key }) => settings.testModules.includes(key));
  const hr = Object.values(FEATURES).some((feature) => isFeatureEnabled(settings, feature));
  return MODULES.filter(({ key }) => key === 'attendance' || (key === 'hr' ? hr : sample));
}

export function useModules() {
  const settings = useSelector(selectFeatureSettings);
  return useMemo(() => availableModules(settings), [settings]);
}

/** Whether made-up cards may show: in a sample-data build, or under a test role (settings/testRole.js, development only). */
export const useSample = () => Boolean(useSelector(selectFeatureSettings)?.testModules) || SAMPLE_DATA;
