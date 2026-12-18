/** History in a release: real punches only, nothing about a shift the server does not send. */
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { buildDays, dayStatus, totals, weekBars } from '../v2/modules/attendance/day';
import History from '../v2/modules/attendance/History';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }), useIsFocused: () => true,
}));
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ getQueryState: () => ({ dataUpdatedAt: Date.now() - 1000 }) }) }));
let mockOnline = true;
jest.mock('../services/offline/NetworkListener', () => ({
  isOnline: () => mockOnline, fetchShouldAttemptRequest: async () => mockOnline, addNetworkChangeListener: () => () => {},
}));
let mockHistory;
jest.mock('../hooks/useAttendanceHistory', () => () => mockHistory);

const METRICS = { insets: { top: 54, bottom: 34, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const pad = (n) => String(n).padStart(2, '0');
const today = new Date();
const date = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
const RECORDS = [['OUT', '00:30'], ['IN', '00:10']].map(([log_type, time]) => ({ name: log_type, log_type, time: `${date} ${time}:00`, creation: `${date} ${time}:00`, device_id: 'MobileAPP' }));

async function show(history) {
  mockHistory = { employeeCode: 'E1', records: [], isLoading: false, isError: false, hasNextPage: false, isFetchingNextPage: false, loadMore: jest.fn(), refetch: jest.fn(), refreshAll: jest.fn(async () => {}), ...history };
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><History tabbed /></SafeAreaProvider>);
  await act(async () => {});
  return screen;
}

beforeEach(() => { mockOnline = true; mockNavigate.mockClear(); });

test('shows the hours worked, and no lateness, target or overtime', async () => {
  const screen = await show({ records: RECORDS, data: { pages: [RECORDS] } });
  expect(screen.getByText('Days worked')).toBeTruthy();
  expect(screen.getByText('1 day')).toBeTruthy();
  expect(screen.queryByText(/Late|On time|target|Overtime|Head office/)).toBeNull();
  expect(mockHistory.loadMore).not.toHaveBeenCalled();
  fireEvent.press(screen.getByLabelText(/00:10.*20 m$/));
  expect(mockNavigate).toHaveBeenCalledWith('Attendance day', { day: date });
});

test('month totals wait until the whole month is loaded', async () => {
  const screen = await show({ records: RECORDS, data: { pages: [RECORDS] }, hasNextPage: true });
  expect(screen.queryByText('Days worked')).toBeNull();
  expect(mockHistory.loadMore).toHaveBeenCalled();
});

test('loading, failed, empty and offline are told apart', async () => {
  let screen = await show({ isLoading: true });
  expect(screen.queryByText('No attendance yet')).toBeNull();
  screen.unmount();
  // Paused by the missing connection: not loading, no error, no answer. Not an empty history.
  screen = await show({});
  fireEvent.press(screen.getByLabelText('Try again'));
  expect(mockHistory.refetch).toHaveBeenCalled();
  screen.unmount();
  screen = await show({ data: { pages: [[]] } });
  expect(screen.getByText('No attendance yet')).toBeTruthy();
  screen.unmount();
  mockOnline = false;
  screen = await show({ records: [{ ...RECORDS[1], name: 'local-1', localId: 1, syncStatus: 'pending' }] });
  await waitFor(() => expect(screen.getByText('You’re offline')).toBeTruthy());
  expect(screen.getByText(/Waiting to send/)).toBeTruthy();
});

test('lateness and overtime come from the shift', () => {
  const now = new Date(2026, 11, 15, 14, 26).getTime();
  const days = buildDays([['13 08:18', 'IN'], ['13 17:02', 'OUT'], ['14 07:58', 'IN'], ['14 17:04', 'OUT'], ['15 07:58', 'IN']].map(([time, log_type], i) => ({ name: String(i), log_type, time: `2026-12-${time}:00` })), now);
  const hours = { start: '08:00', end: '17:00' };
  const t = (text, options = {}) => text.replace(/{{(\w+)}}/g, (_, name) => options[name]);
  expect(days.map((day) => dayStatus(day, hours, t).label)).toEqual(['On shift', 'On time', 'Late 18 m']);
  expect(dayStatus(days[1], undefined, t)).toBeNull();
  expect(totals(days, hours)).toMatchObject({ count: 3, late: 1, overtime: 6 });
  expect(weekBars(days, now, { hours, workDays: [0, 1, 2, 3, 4] }).map(({ kind }) => kind)).toEqual(['late', 'worked', 'today', 'upcoming', 'upcoming', 'off', 'off']);
  expect(weekBars(days, now).map(({ kind }) => kind)).toEqual(['worked', 'worked', 'today', 'off', 'off', 'off', 'off']);
});
