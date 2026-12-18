import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';

/**
 * The phone's own answer about location, read again whenever the app comes to
 * the front (a permission prompt and Settings both end that way). It never
 * asks. `state`: null until read, 'ok', 'off', 'denied' or 'undetermined'.
 */
export default function useLocationAccess() {
  const [access, setAccess] = useState({ state: null, canAsk: true });

  const read = useCallback(async () => {
    try {
      const [services, permission] = await Promise.all([Location.hasServicesEnabledAsync(), Location.getForegroundPermissionsAsync()]);
      const state = permission?.status === 'undetermined' ? 'undetermined'
        : services === false ? 'off'
          : permission?.status === 'denied' ? 'denied' : 'ok';
      setAccess({ state, canAsk: permission?.canAskAgain !== false });
      return state;
    } catch {
      // No answer is not a refusal: the punch itself reports what is wrong.
      return null;
    }
  }, []);

  useEffect(() => {
    read();
    const subscription = AppState.addEventListener('change', (next) => { if (next === 'active') read(); });
    return () => subscription.remove();
  }, [read]);

  return { ...access, read };
}
