/** Today maps the values of useAttendanceAction to the designed states, and days are built from real punches. */
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildDays, punchStatus } from '../v2/modules/attendance/day';
import { resolveTodayState } from '../v2/modules/attendance/todayState';
import Today from '../v2/modules/attendance/Today';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('expo-location', () => ({ hasServicesEnabledAsync: jest.fn(), getForegroundPermissionsAsync: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn(), canGoBack: () => false }), useIsFocused: () => true,
}));
jest.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: null }), useQueryClient: () => ({ getQueryState: () => undefined }) }));
jest.mock('react-redux', () => ({ useSelector: (select) => select({ attendance: { checkoutTime: null } }) }));
// Both read native modules and have their own tests.
jest.mock('../v2/modules/requests/AutoCard', () => () => null);
jest.mock('../v2/modules/requests/QueueCard', () => () => null);
let mockQueue;
jest.mock('../hooks/useOfflineStatus', () => () => mockQueue);
jest.mock('../modules/expo-auto-attendance', () => ({ isAvailable: () => true }));
let mockAutomatic = false;
let mockConfig = null;
jest.mock('../services/offline/attendanceConfigCache', () => ({ readAttendanceConfig: async () => mockConfig }));
jest.mock('../redux/Slices/AutoAttendanceSlice', () => ({ selectAutoAttendanceConfigured: () => mockAutomatic }));
jest.mock('../hooks/useFeatureSettings', () => ({ useFeatureEnabled: () => true }));
jest.mock('../services/api/attendance.service', () => ({ getTodayBreaks: jest.fn() }));
const mockNavigate = jest.fn();
let mockOnline = true;
jest.mock('../services/offline/NetworkListener', () => ({
  isOnline: () => mockOnline, fetchShouldAttemptRequest: async () => mockOnline, addNetworkChangeListener: () => () => {},
}));
let mockAction;
let mockHistory;
jest.mock('../hooks/useAttendanceAction', () => () => mockAction);
jest.mock('../hooks/useAttendanceHistory', () => () => mockHistory);

const METRICS = { insets: { top: 54, bottom: 34, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const HQ = { locationName: 'HQ', latitude: 25, longitude: 51, distance: 40, radius: 100, withinRadius: true };
const ACTION = {
  checkin: false, checkinTime: null, checkinLocation: null, autoActionsEnabled: false, dateTime: null, restrictLocation: 1, restrictionLoaded: true, allowCheckoutAnywhere: false,
  inTarget: true, ready: true, distanceInfo: HQ, onBreak: false, breakStartTime: null, breakMinutes: 0, breakCompleted: false, monthlyCapMessage: '', actionLoading: false,
  breakFeatureEnabled: true, photoUploadEnabled: true,
};
const pad = (n) => String(n).padStart(2, '0');
const stamp = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };

async function show(action = {}, records = []) {
  mockAction = { ...ACTION, fetchStatusAndLocation: jest.fn(async () => {}), handlePrimaryAction: jest.fn(), handleBreak: jest.fn(), ...action };
  mockHistory = { employeeCode: 'E1', records, data: {}, isLoading: false, isError: false, refetch: jest.fn(), refreshAll: jest.fn() };
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><Today /></SafeAreaProvider>);
  await waitFor(() => expect(screen.getByText('Today’s punches')).toBeTruthy());
  await act(async () => {});
  return screen;
}

beforeEach(async () => {
  mockOnline = true;
  mockQueue = { unresolvedCount: 0, blockedCount: 0, adminBannerSuppressed: false, offlineSyncSupported: true };
  mockAutomatic = false;
  mockConfig = null;
  mockNavigate.mockClear();
  await AsyncStorage.clear();
  Location.hasServicesEnabledAsync.mockResolvedValue(true);
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true });
});

test('not checked in: the button punches through the hook', async () => {
  const screen = await show();
  expect(screen.getByText('Not checked in')).toBeTruthy();
  expect(screen.getByText('Inside HQ')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Check in, HQ'));
  expect(mockAction.handlePrimaryAction).toHaveBeenCalledTimes(1);
});

test('the shift comes from the saved attendance config, and checking out early asks first', async () => {
  mockConfig = { locations: [], shift: { start_time: '0:00:00', end_time: '23:59:00' } };
  const screen = await show({ checkin: true, checkinTime: Date.now() - 60000 });
  expect(screen.getByText('Shift 00:00 – 23:59')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/^Check out/));
  expect(mockAction.handlePrimaryAction).not.toHaveBeenCalled();
  expect(screen.getByText('Check out now?')).toBeTruthy();
});

test('no shift from the server: nothing about a shift is shown and check-out asks nothing', async () => {
  const screen = await show({ checkin: true, checkinTime: Date.now() - 90 * 60000 });
  expect(screen.queryByText(/Shift/)).toBeNull();
  expect(screen.getByText('1 h 30 m')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/^Check out/));
  expect(mockAction.handlePrimaryAction).toHaveBeenCalledTimes(1);
});

test('outside: the button looks again and does not punch', async () => {
  const screen = await show({ inTarget: false, distanceInfo: { ...HQ, distance: 412, withinRadius: false } });
  fireEvent.press(screen.getByLabelText('Can’t check in yet, 312 m outside HQ'));
  await act(async () => {});
  expect(mockAction.fetchStatusAndLocation).toHaveBeenCalled();
  expect(mockAction.handlePrimaryAction).not.toHaveBeenCalled();
});

test('day finished: checking in again stays possible', async () => {
  const now = Date.now();
  const from = Math.max(new Date(now).setHours(0, 0, 0, 0), now - 3600000);
  const screen = await show({}, [{ name: 'b', log_type: 'OUT', time: stamp(now - 1000) }, { name: 'a', log_type: 'IN', time: stamp(from) }]);
  expect(screen.getByText(/^Checked out at/)).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Check in again'));
  expect(mockAction.handlePrimaryAction).toHaveBeenCalledTimes(1);
});

test('offline, location off and location refused each say what to do', async () => {
  mockOnline = false;
  let screen = await show();
  expect(screen.getByText('Needs a connection')).toBeTruthy();
  screen.unmount();
  mockOnline = true;
  Location.hasServicesEnabledAsync.mockResolvedValue(false);
  screen = await show();
  expect(screen.getByText('Turn on location first')).toBeTruthy();
  screen.unmount();
  Location.hasServicesEnabledAsync.mockResolvedValue(true);
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: false });
  screen = await show();
  expect(screen.getByText('Open Settings')).toBeTruthy();
});

test('automatic attendance, offline: says what is still recorded, and steps back for the saved punches', async () => {
  mockOnline = false;
  mockAutomatic = true;
  const day = { checkin: true, checkinTime: Date.now() - 60000, autoActionsEnabled: true };
  let screen = await show(day);
  expect(screen.getByText('Leaving the site checks you out')).toBeTruthy();
  expect(screen.getByText('No connection')).toBeTruthy();
  screen.unmount();
  // The server cannot take saved punches: promise nothing.
  mockQueue = { ...mockQueue, offlineSyncSupported: false };
  screen = await show(day);
  expect(screen.getByText('Needs a connection')).toBeTruthy();
  screen.unmount();
  mockQueue = { ...mockQueue, offlineSyncSupported: true, unresolvedCount: 1 };
  screen = await show(day);
  expect(screen.queryByText('No connection')).toBeNull();
});

test('a punch from the phone’s queue opens its detail', async () => {
  const screen = await show({ checkin: true, checkinTime: Date.now() - 1000 }, [{ name: 'local-7', localId: 7, log_type: 'IN', time: stamp(Date.now() - 1000), syncStatus: 'pending', auto: true }]);
  expect(screen.getByText('Automatic · saved on this phone')).toBeTruthy();
  fireEvent.press(screen.getByLabelText(/Waiting to send$/));
  expect(mockNavigate).toHaveBeenCalledWith('Punch detail', { id: 7 });
});

test('location is explained before the hook can ask the phone for it', async () => {
  await AsyncStorage.setItem('employee_locations', JSON.stringify([{ location: 'HQ' }]));
  Location.getForegroundPermissionsAsync.mockResolvedValue({ status: 'undetermined', canAskAgain: true });
  mockAction = null; // Reading the hook now would throw.
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><Today /></SafeAreaProvider>);
  await waitFor(() => expect(screen.getByText('Allow location to check in')).toBeTruthy());
});

test.each([
  ['sending', { actionLoading: true, tapped: 'punch' }],
  ['checking', { actionLoading: true, tapped: 'punch', ready: false }],
  ['checkIn', { ready: false }],
  ['onShift', { checkin: true, actionLoading: true, tapped: 'break' }],
  ['onBreak', { checkin: true, onBreak: true }],
  ['endingBreak', { checkin: true, onBreak: true, actionLoading: true, tapped: 'break' }],
  // A break that cannot be ended must not take the check-out away.
  ['onShift', { checkin: true, onBreak: true, breakUnavailable: true }],
  ['unverified', { inTarget: false, distanceInfo: null }],
  ['onShift', { checkin: true, inTarget: false, allowCheckoutAnywhere: true }],
  ['checkIn', { restrictLocation: 0, inTarget: false, access: 'denied' }],
])('state %s', (expected, values) => {
  expect(resolveTodayState({ ...ACTION, online: true, access: 'ok', ...values })).toBe(expected);
});

test('days: pairs, an open session, a forgotten check-out and a night shift', () => {
  const now = new Date(2026, 11, 15, 14, 0).getTime();
  const log = (time, log_type, more) => ({ name: time, time, log_type, ...more });
  const days = buildDays([
    log('2026-12-15 08:00:00', 'IN', { syncStatus: 'pending' }),
    log('2026-12-14 17:00:00', 'OUT', { syncStatus: 'needs-correction' }), log('2026-12-14 08:00:00', 'IN'),
    log('2026-12-13 06:00:00', 'OUT'), log('2026-12-12 22:00:00', 'IN'),
  ], now);
  expect(days.map(({ key, minutes, open, missingOut }) => [key, minutes, open, missingOut])).toEqual([
    ['2026-12-15', 360, true, false], ['2026-12-14', 0, false, true], ['2026-12-12', 480, false, false],
  ]);
});

test('only a punch the server has is called sent', () => {
  const t = (text) => text;
  expect([null, 'synced', 'duplicate', 'pending', 'syncing', 'needs-admin', 'needs-correction', 'cancelled'].map((status) => punchStatus(status, t).label))
    .toEqual(['Sent', 'Sent', 'Sent', 'Waiting to send', 'Sending', 'Waiting to send', 'Needs attention', 'Needs attention']);
});
