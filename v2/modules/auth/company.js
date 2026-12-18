import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { t as appT } from '../../../localization';

/** The design's sentence for a code that does not exist. */
export const NOT_FOUND_COPY = 'We can’t find that company. Check the code or ask your HR team.';

// hooks/useMobileLogin reports these two in its general `error`. Both are about
// the company field, so the screen goes back to it. If that copy ever changes,
// the message still shows, on the mobile number step.
const NOT_FOUND = "We couldn't find that company code. Check the code and try again.";
const UNREACHABLE = "We couldn't connect to that server. Check the address and try again.";

/** One field takes both: a code has no dot, colon or slash, an address does. */
export const isServerAddress = (text) => /[.:/]/.test(text);

export const companyError = (login, t) => {
  if (login.backendUrl) return '';
  if (login.companyCodeError || login.serverAddressError) return login.companyCodeError || login.serverAddressError;
  if (!login.error) return '';
  if (login.error === appT(NOT_FOUND)) return t(NOT_FOUND_COPY);
  return login.error === appT(UNREACHABLE) ? login.error : '';
};

/** Hands what was typed to the sign-in hook, which looks it up with the number. */
export const chooseCompany = (login, text) => {
  if (login.backendUrl) login.changeCompany();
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
