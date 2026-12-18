import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LANGUAGE_KEY, resolveLanguage, setLanguage } from '../../../localization';
import { useT } from '../../strings';

function phoneLanguages() {
  // Already loaded at start-up by localization/index.js, with the same guard.
  try { return require('expo-localization').getLocales(); } catch { return []; }
}

/**
 * The language choice. "system" means nothing is stored: the app then takes the
 * phone's language each time it starts (localization `hydrateLocale`).
 */
export default function useLanguageChoice() {
  const { language } = useT();
  const [stored, setStored] = useState(null);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(LANGUAGE_KEY).then((value) => { if (live) setStored(value ? 'chosen' : 'system'); }, () => {});
    return () => { live = false; };
  }, []);

  /** Resolves to true when the choice is saved. */
  const choose = useCallback(async (value) => {
    if (pending.current) return false;
    pending.current = true;
    setFailed(false);
    try {
      await setLanguage(value === 'system' ? resolveLanguage(null, phoneLanguages()) : value);
      if (value === 'system') await AsyncStorage.removeItem(LANGUAGE_KEY);
      setStored(value === 'system' ? 'system' : 'chosen');
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      pending.current = false;
    }
  }, []);

  return { value: stored === 'system' ? 'system' : language, choose, failed };
}
