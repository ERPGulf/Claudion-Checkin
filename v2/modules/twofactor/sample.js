/**
 * Made-up data for the gallery and test builds. The codes are fixed text:
 * nothing here is a secret and nothing computes a one-time code.
 */
export const TODAY = '2026-12-15';

export const ACCOUNTS = [
  { id: 'rimal', name: 'Rimal Facilities Co.', letter: 'R', meta: 'ERPNext · khalid.nasser', user: 'khalid.nasser', server: 'rimal.example.com', added: '2026-11-01', code: '482 913' },
  { id: 'implementor', name: 'Implementor', letter: 'I', meta: 'khalid.nasser', user: 'khalid.nasser', server: 'implementor.example.com', added: '2026-11-08', code: '731 054' },
  { id: 'gulf', name: 'Gulf Star Foods', letter: 'G', meta: 'ERPNext · khalid.nasser', user: 'khalid.nasser', server: 'gulfstar.example.com', added: '2026-11-20', code: '209 688' },
];

/** The account being added in F3 and its first code. */
export const NEW_ACCOUNT = { ...ACCOUNTS[0], meta: 'khalid.nasser · ERPNext', code: '731 054' };

export const REQUEST = {
  id: 'req-1', account: 'Rimal Facilities Co. · ERPNext', title: 'Rimal Facilities Co. · ERPNext',
  device: 'Chrome on Windows', place: 'Riyadh, Saudi Arabia', at: '2026-12-15 10:41', expiresIn: 60,
};

export const DEVICES = [
  { id: 'd1', name: 'iPhone 15 · this phone', kind: 'phone', status: 'this', usage: 'Approvals and codes' },
  { id: 'd2', name: 'Chrome on Windows', kind: 'desktop', status: 'verified', place: 'Riyadh, Saudi Arabia', lastUsed: '2026-12-14 18:20', trusted: '2026-11-03' },
  { id: 'd3', name: 'Safari on Mac', kind: 'desktop', status: 'stale', days: 6, place: 'Jeddah, Saudi Arabia', lastUsed: '2026-12-09 14:02', trusted: '2026-11-02' },
];

export const HISTORY = [
  { id: 'h1', device: 'Chrome on Windows', place: 'Riyadh', at: '2026-12-15 10:41', result: 'approved', icon: 'desktop-outline' },
  { id: 'h2', device: 'Chrome on Windows', place: 'Riyadh', at: '2026-12-14 18:20', time: true, result: 'approved', icon: 'desktop-outline' },
  { id: 'h3', device: 'Unknown browser', place: 'Outside Saudi Arabia', at: '2026-12-11 09:12', result: 'denied', icon: 'globe-outline' },
  { id: 'h4', device: 'Safari on Mac', place: 'Jeddah', at: '2026-12-09 14:02', result: 'code', icon: 'desktop-outline' },
];
