import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { t as appT } from '../../../localization';

/** The design's sentence for a code that does not exist. */
export const NOT_FOUND_COPY = 'We can’t find that company. Check the code or ask your HR team.';

// The same thing in hooks/useMobileLogin, whose wording the 1.x screen also uses.
const NOT_FOUND = "We couldn't find that company code. Check the code and try again.";

/** One field takes both: a code has no dot, colon or slash, an address does. */
export const isServerAddress = (text) => /[.:/]/.test(text);

/** On the company step every problem belongs to the company field. */
export const companyError = (login, t) =>
  login.companyCodeError || login.serverAddressError || (login.error === appT(NOT_FOUND) ? t(NOT_FOUND_COPY) : login.error);

export const typedCompany = (login) => (login.discovery === 'server' ? login.serverAddress : login.companyCode);

/** Hands what was typed to the sign-in hook; `checkCompany()` then looks it up. */
export const chooseCompany = (login, text) => {
  const server = isServerAddress(text);
  login.setDiscovery(server ? 'server' : 'company');
  (server ? login.setServerAddress : login.setCompanyCode)(text);
};

/** The company name from the last QR scan. A mobile sign-in does not have one. */
export function useCompanyName(active = true) {
  const [name, setName] = useState('');
  useEffect(() => {
    if (!active) return undefined;
    let mounted = true;
    AsyncStorage.getItem('company').then((value) => { if (mounted) setName(value || ''); }).catch(() => {});
    return () => { mounted = false; };
  }, [active]);
  return name;
}
