import { useEffect, useState } from 'react';
import { getRole } from '../../../settings/testRole';
import { SAMPLE_DATA } from '../../flags';

/**
 * TEST BUILDS ONLY. This flips local state after a tap and checks nothing.
 * The real check (expo-local-authentication, with the secrets in secure
 * storage) replaces this body; see "Native work" in
 * docs/claudion-2/api/twofactor.md.
 */
export async function authenticateForCodes() {
  // Fails closed: a release never unlocks codes without the real check.
  return SAMPLE_DATA || Boolean(getRole());
}

/** Whole seconds since `active` turned on. One timer, stopped when inactive or unfocused. */
export function useSeconds(active) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    setSeconds(0);
    const id = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [active]);
  return seconds;
}
