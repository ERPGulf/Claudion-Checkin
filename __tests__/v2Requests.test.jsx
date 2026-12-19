/** Saved punches keep their exact meanings in 2.0, the detail offers only safe actions, and the Today card never starts anything. */
import React from 'react';
import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AutoCard from '../v2/modules/requests/AutoCard';
import QueueCard from '../v2/modules/requests/QueueCard';
import { useChanged } from '../v2/modules/requests/cards';
import PunchDetail from '../v2/modules/requests/PunchDetail';
import { describeHealth } from '../v2/modules/requests/AutoScreenView';
import { findErrors } from '../v2/modules/requests/FormView';
import { describePunch } from '../v2/modules/requests/punches';
import { describePunchDetail } from '../v2/modules/requests/PunchView';
import { unconfirmedPunch, waitingPunch } from '../v2/modules/requests/sample';

const mockNavigate = jest.fn();
const mockAuto = jest.fn();
let mockRecovery;
let mockState;
let mockGranted = true;
let mockQueue;
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../navigation/rootNavigation', () => ({ navigateSafely: (...args) => mockNavigate(...args) }));
jest.mock('@react-navigation/native', () => ({ ...jest.requireActual('@react-navigation/native'), useNavigation: () => ({ goBack: jest.fn() }), useRoute: () => ({ params: { id: 12 } }) }));
jest.mock('react-redux', () => ({ useSelector: (select) => select(mockState) }));
jest.mock('../redux/Slices/AutoAttendanceSlice', () => ({ selectAutoAttendanceConfigured: (s) => s.configured, selectAutoAttendanceMonitoring: () => 'active' }));
jest.mock('../hooks/useAttendanceRecovery', () => () => mockRecovery);
jest.mock('../hooks/useAutoAttendance', () => () => mockAuto());
jest.mock('../hooks/useOfflineStatus', () => () => mockQueue);
jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));
jest.mock('../utils/autoAttendance', () => ({
  describeAutoAttendanceStatus: ({ permitted }) => ({ key: permitted === false ? 'permission' : 'active' }),
  readLocationAccess: async () => ({ granted: mockGranted }), resolveOfficeName: async () => 'Al Yasmin site',
}));
jest.mock('../modules/expo-auto-attendance', () => {
  const listen = () => ({ remove: () => {} });
  return {
    isAvailable: () => true, supportsLocationAccessEvents: () => false, getLocationAccessState: () => null, getLastEvent: () => ({ transition: 'EXIT' }),
    getRegisteredGeofences: () => [{ latitude: 1, longitude: 2 }], addGeofenceEnterListener: listen, addGeofenceExitListener: listen, addLocationAccessChangedListener: listen,
  };
});

const t = (text, values = {}) => text.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]);
const METRICS = { insets: { top: 54, bottom: 34, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const show = async (element) => {
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}>{element}</SafeAreaProvider>);
  await act(async () => {});
  return screen;
};
const row = (over) => ({ ...waitingPunch, ...over });

beforeEach(() => {
  jest.clearAllMocks();
  mockGranted = true;
  mockState = { configured: true, attendance: { checkin: false } };
  mockAuto.mockReturnValue({ busy: false, handleGrantLocationAccess: jest.fn(async () => {}) });
});

test.each([
  ['queued', {}, 'waiting', 'Waiting to send'],
  ['a server that is not ready', { status: 'blocked', failureClass: 'endpoint-missing' }, 'waiting', 'Waiting to send'],
  ['an unknown failure', { status: 'blocked', failureClass: 'unknown' }, 'attention', 'Needs attention'],
  ['sent, no answer yet', { uploadAttemptAt: 1 }, 'waiting', 'Checking'],
  ['a duplicate answer', { status: 'synced', acceptanceConfirmed: 1, duplicate: true }, 'done', 'Sent'],
  ['an unconfirmed punch', { status: 'needs_review' }, 'attention', 'Needs attention'],
  ['a refusal', { status: 'rejected', failureClass: 'validation' }, 'attention', 'Needs attention'],
  ['no known company', { tenantKey: null }, 'attention', 'Needs attention'],
])('%s', (_, over, kind, label) => {
  expect(describePunch(row(over), {})).toMatchObject({ kind, label });
});

test('only a punch that was not sent is sent again, and only refused or unconfirmed ones can be corrected', () => {
  const actions = (over, context) => { const { retry, canCorrect } = describePunchDetail(t, 'en', row(over), context); return [retry, canCorrect]; };
  expect(actions(unconfirmedPunch)).toEqual(['verify', true]);
  expect(actions({})).toEqual(['send', false]);
  expect(actions({}, { deviceOnline: false })).toEqual([null, false]);
  expect(actions({ status: 'blocked', failureClass: 'unknown' })).toEqual(['send', false]);
  expect(actions({ status: 'rejected', failureClass: 'validation' })).toEqual([null, true]);
  expect(actions({ status: 'cancelled', verificationIssue: 'known-not-inserted' })).toEqual([null, true]);
  expect(actions({ tenantKey: null, status: 'blocked' })).toEqual([null, false]);
  expect(actions({ status: 'synced', acceptanceConfirmed: 1 })).toEqual([null, false]);
});

test('C9: try again asks the server, never resends, and the correction opens the request form filled in', async () => {
  mockRecovery = { rows: [unconfirmedPunch], loading: false, error: null, deviceOnline: true, busy: false, checkingId: null, verify: jest.fn(async () => {}), sync: jest.fn(), refresh: jest.fn() };
  const screen = await show(<PunchDetail />);
  expect(screen.getByText('Claudion couldn’t confirm this check-in')).toBeTruthy();
  await act(async () => { fireEvent.press(screen.getByLabelText('Try again')); });
  expect(mockRecovery.verify).toHaveBeenCalledWith(12);
  expect(mockRecovery.sync).not.toHaveBeenCalled();
  expect(screen.getByText(/Nothing was sent twice/)).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Ask for a correction'));
  expect(mockNavigate).toHaveBeenCalledWith('Attendance request', { prefill: expect.objectContaining({ logType: 'IN', queueRowId: 12 }) });
});

test('the Today card shows nothing without a policy and does not mount the automatic attendance logic while it works', async () => {
  mockState.configured = false;
  expect((await show(<AutoCard />)).queryByText('Automatic attendance')).toBeNull();
  mockState.configured = true;
  const screen = await show(<AutoCard />);
  await waitFor(() => expect(screen.getByText('Outside Al Yasmin site. Checks you in when you arrive.')).toBeTruthy());
  expect(mockAuto).not.toHaveBeenCalled();
  mockGranted = false;
  const asking = await show(<AutoCard />);
  await waitFor(() => expect(asking.getByLabelText('Allow')).toBeTruthy());
  await act(async () => { fireEvent.press(asking.getByLabelText('Allow')); });
  expect(mockAuto.mock.results[0].value.handleGrantLocationAccess).toHaveBeenCalledTimes(1);
});

test('C4 names one problem at a time: permission before battery, nothing when all is well', () => {
  expect(describeHealth(t, { state: 'permission', android: true, optimised: true }).action).toBe('allow');
  expect(describeHealth(t, { android: true, optimised: true }).action).toBe('battery');
  expect(describeHealth(t, { android: false, saver: true }).action).toBeUndefined();
  expect(describeHealth(t, {})).toBeNull();
});

test('the request form asks for a reason only when the server can keep it', () => {
  const answers = { type: 'On Duty', from: new Date(2026, 11, 10), start: new Date(2026, 11, 10, 8), rangeInvalid: true };
  expect(findErrors(t, 'en', { ...answers, needsReason: true })).toMatchObject({ type: null, to: 'Choose a date on or after 10 Dec', reason: expect.any(String) });
  expect(findErrors(t, 'en', answers).reason).toBeNull();
});

test('a change eases in only after first paint, and nothing is painted while the value is undefined', () => {
  const { result, rerender } = renderHook(({ value }) => useChanged(value), { initialProps: { value: undefined } });
  rerender({ value: 'outside' });
  expect(result.current).toBe(false);
  rerender({ value: 'inside' });
  expect(result.current).toBe(true);
  rerender({ value: 'outside' });
  expect(result.current).toBe(true);
});

test('C6/C7: the saved-punches sheet closes when the last punch is sent and does not reopen by itself', async () => {
  const waiting = (rows) => ({ online: true, syncing: false, phase: 'idle', adminBannerSuppressed: false, unresolvedCount: rows.length, pendingCount: rows.length, blockedCount: 0, rejectedCount: 0, reviewCount: 0, loadUnresolvedRows: async () => rows });
  mockQueue = waiting([waitingPunch]);
  const screen = await show(<QueueCard />);
  fireEvent.press(screen.getByText('1 punch waiting to send'));
  expect(screen.getByText('Saved punches')).toBeTruthy();

  mockQueue = { ...waiting([]), phase: 'synced' };
  screen.rerender(<SafeAreaProvider initialMetrics={METRICS}><QueueCard /></SafeAreaProvider>);
  await waitFor(() => expect(screen.queryByText('Saved punches')).toBeNull(), { timeout: 3000 });

  mockQueue = waiting([{ ...waitingPunch, id: 13 }]);
  screen.rerender(<SafeAreaProvider initialMetrics={METRICS}><QueueCard /></SafeAreaProvider>);
  await waitFor(() => expect(screen.getByText('1 punch waiting to send')).toBeTruthy());
  expect(screen.queryByText('Saved punches')).toBeNull();
});
