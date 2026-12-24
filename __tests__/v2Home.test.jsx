import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
const mockNavigate = jest.fn();
let mockFocus;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate }),
  useIsFocused: () => true,
  useFocusEffect: (effect) => { mockFocus = effect; require('react').useEffect(effect, [effect]); },
}));
let mockState;
jest.mock('react-redux', () => ({ useSelector: (selector) => selector(mockState) }));
jest.mock('../services/api/leave.service', () => ({ getLeaveApplications: jest.fn() }));
jest.mock('../services/api/expense.service', () => ({ getExpenseClaims: jest.fn() }));
jest.mock('../services/notifications/fcm.service', () => ({ fetchTopicsFromServer: jest.fn(async () => []) }));
jest.mock('../services/offline/attendanceConfigCache', () => ({ readAttendanceConfig: jest.fn() }));
let mockRoute;
jest.mock('../navigation/rootNavigation', () => ({ navigationRef: { isReady: () => true, getRootState: () => ({ index: 0, routes: [{ name: mockRoute }] }) } }));

/* eslint-disable import/first */
import { getLeaveApplications } from '../services/api/leave.service';
import { getExpenseClaims } from '../services/api/expense.service';
import { readAttendanceConfig } from '../services/offline/attendanceConfigCache';
import { buildSettingsScope, normalizeFeatureSettings } from '../utils/featureSettings';
import { rememberServerOffset, resetServerClockCache } from '../utils/serverClock';
import { translate } from '../v2/strings';
import Home from '../v2/modules/home/Home';
import HomeView from '../v2/modules/home/HomeView';
import Switcher from '../v2/modules/home/Switcher';
import { attendanceCard, hrLine, openRequests, todayLine } from '../v2/modules/home/summary';
/* eslint-enable import/first */

const t = (key, options) => translate(key, options, 'en');
const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const show = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><QueryClientProvider client={client}><Home /></QueryClientProvider></SafeAreaProvider>);
  await act(async () => {});
  return screen;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockState = {
    attendance: { checkin: false, checkinTime: null, location: null },
    user: { baseUrl: 'https://tenant.invalid', userDetails: { employeeCode: 'EMP-TEST' } },
    featureSettings: { settings: null, scope: buildSettingsScope('https://tenant.invalid', 'EMP-TEST') },
  };
  getLeaveApplications.mockResolvedValue({ message: [{ name: 'L1', leave_type: 'Annual leave', from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, status: 'Open' }] });
  getExpenseClaims.mockResolvedValue({ message: [] });
  readAttendanceConfig.mockResolvedValue({ employeeId: 'EMP-TEST', rules: { photo: 1 }, locations: [{ location: 'Test site' }] });
});

test('Home opens the Attendance module and never punches; real requests are listed', async () => {
  const screen = await show();
  await waitFor(() => screen.getByText('1 request in progress'));
  screen.getByText('Leave · 21–24 Dec');
  screen.getByText('Photo needed · Test site');
  fireEvent.press(screen.getByLabelText('Check in, Photo needed · Test site'));
  expect(mockNavigate).toHaveBeenCalledWith('Attendance action');
  // No invented shift, notice or module in a release.
  expect(screen.queryByText(/shift|Notice from HR|AI assistant|Stock|Needs you/)).toBeNull();
});

test('each request is sent once on opening and once per return to Home', async () => {
  await show();
  expect(getLeaveApplications).toHaveBeenCalledTimes(1);
  expect(getExpenseClaims).toHaveBeenCalledTimes(1);
  await act(async () => { mockFocus(); });
  expect(getLeaveApplications).toHaveBeenCalledTimes(2);
});

test('a feature that is switched off is neither asked for nor offered', async () => {
  mockState.featureSettings.settings = normalizeFeatureSettings({ leave_request: false });
  const screen = await show();
  expect(getLeaveApplications).not.toHaveBeenCalled();
  expect(screen.queryByText('Request leave')).toBeNull();
  screen.getByText('Claim expense');
});

test('a failed load makes no claim about requests', async () => {
  getLeaveApplications.mockResolvedValue({ error: 'SYNTHETIC-SERVER-ERROR' });
  const screen = await show();
  await waitFor(() => screen.getByText('Leave, expenses and other requests'));
  expect(screen.queryByText(/SYNTHETIC|No requests/)).toBeNull();
});

test('Home tells the time by the company’s clock, as the Attendance screen does', async () => {
  // The phone is two and a half hours ahead: India time, a company in the Gulf.
  const phone = jest.spyOn(Date, 'now').mockReturnValue(new Date(2026, 11, 24, 19, 42, 40).getTime());
  try {
    await rememberServerOffset('2026-12-24 17:12:40');
    mockState.attendance = { checkin: true, checkinTime: new Date(2026, 11, 24, 17, 57).getTime(), location: null };
    let screen = await show();
    screen.getByText('Checked in 15:27 · Test site');
    screen.getByText('On shift since 15:27 · 1 h 45 m');
    screen.unmount();
    // Past midnight on the phone, still the day before at work.
    phone.mockReturnValue(new Date(2026, 11, 25, 0, 30).getTime());
    screen = await show();
    screen.getByText('Thu 24 Dec');
    screen.getByText('Checked in 15:27 · Test site');
  } finally {
    phone.mockRestore();
    resetServerClockCache();
    await AsyncStorage.clear();
  }
});

test('summary text', () => {
  const now = new Date(2026, 11, 15, 10, 41).getTime();
  const card = (time) => attendanceCard({ checkin: true, checkinTime: time, now }, t, 'en');
  expect(card(new Date(2026, 11, 15, 8, 14).getTime()).punch.subtitle).toBe('On shift since 08:14 · 2 h 27 m');
  expect(card(new Date(2026, 11, 14, 20, 0).getTime()).subtitle).toBe('Checked in Mon 14 Dec 20:00');
  expect(card(null).punch).toMatchObject({ state: 'out', subtitle: 'On shift' });
  expect(card(new Date(2026, 11, 14, 20, 0).getTime()).punch.subtitle).toBe('On shift since Mon 14 Dec 20:00 · 14 h 41 m');
  expect(card(new Date(2026, 10, 6, 17, 45).getTime()).punch.subtitle).toBe('On shift since Fri 6 Nov 17:45');
  const requests = openRequests({
    leaves: [{ status: 'Approved', from_date: '2026-12-01', to_date: '2026-12-01' }, { status: 'Rejected' }],
    expenses: [{ status: 'Approved', amount: 86, expense_date: '2026-12-12', expense_type: 'Taxi' }, { status: 'Paid' }],
  }, t, 'en');
  expect(requests.map(({ title, meta }) => [title, meta])).toEqual([['Expense · Taxi', '86 · 12 Dec']]);
  expect(hrLine([], t)).toBe('No requests in progress');
  // Above the name: the day, and the shift when the server sends one. Never a greeting.
  const day = new Date(2026, 11, 15, 10, 41).getTime();
  const withShift = todayLine(day, { from: '08:00', to: '17:00' }, t, 'en');
  expect(withShift.replace(/\u00A0/g, ' ')).toBe('Tue 15 Dec · shift 08:00 – 17:00');
  expect(withShift.split(' · ')[1]).not.toMatch(/ /); // wraps at the dot, never inside the shift
  expect(todayLine(day, null, t, 'en')).toBe('Tue 15 Dec');
});

test('Home buttons open the exact screen', () => {
  /* eslint-disable global-require */
  const HomeView = require('../v2/modules/home/HomeView').default;
  const sampleCards = require('../v2/modules/home/sample').default;
  const { PEOPLE } = require('../v2/gallery/Frame');
  /* eslint-enable global-require */
  const go = jest.fn();
  const screen = render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <HomeView today="Tue 15 Dec" modules={PEOPLE.khalid.modules} go={go} cards={{ ...sampleCards(t), attendance: attendanceCard({}, t, 'en'), hr: { rows: [] } }} />
    </SafeAreaProvider>,
  );
  // Approving needs a hold (v2TwoFactor tests the timing): a tap does nothing; a screen reader's activate approves.
  fireEvent.press(screen.getByText('Hold to approve'));
  expect(go).not.toHaveBeenCalled();
  fireEvent(screen.getByLabelText('Approve'), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
  expect(go).toHaveBeenLastCalledWith('Sign-in request', { id: 'req-1', answer: 'approved' });
  fireEvent.press(screen.getByText('Overdue · Confirm HVAC supplier quote'));
  expect(go).toHaveBeenLastCalledWith('Task detail', { id: 'TASK-2026-00418' });
  fireEvent.press(screen.getByText('Which items are below reorder level?'));
  expect(go).toHaveBeenLastCalledWith('AI assistant', { screen: 'Ask', params: { question: 'Which items are below reorder level?' } });
  if (screen.queryByText('Scan item')) {
    fireEvent.press(screen.getByText('Scan item'));
    expect(go).toHaveBeenLastCalledWith('Scan item');
  }
});

test('picking a module moves the tick only when the switcher next opens, not under the closing sheet', () => {
  /* eslint-disable-next-line global-require */
  const { PEOPLE } = require('../v2/gallery/Frame');
  const client = new QueryClient();
  const sheet = (visible) => <SafeAreaProvider initialMetrics={METRICS}><QueryClientProvider client={client}><Switcher visible={visible} onClose={jest.fn()} onPick={jest.fn()} modules={PEOPLE.khalid.modules} /></QueryClientProvider></SafeAreaProvider>;
  const selected = (screen, name) => screen.getByLabelText(new RegExp(`^${name}`)).props.accessibilityState.selected;
  mockRoute = 'Attendance action';
  const screen = render(sheet(true));
  expect(selected(screen, 'Attendance')).toBe(true);
  // The pick has navigated; the sheet is still sliding away.
  mockRoute = PEOPLE.khalid.modules.find(({ key }) => key === 'hr').route;
  screen.rerender(sheet(false));
  expect([selected(screen, 'Attendance'), selected(screen, 'HR')]).toEqual([true, false]);
  screen.rerender(sheet(true));
  expect([selected(screen, 'Attendance'), selected(screen, 'HR')]).toEqual([false, true]);
});

test('"Needs you" is only about modules the person has', () => {
  const cards = { twofactor: { request: { id: 'r', title: 'A sign-in request', meta: '' } }, implementor: { overdue: { id: 't', title: 'A late task', meta: '' } } };
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><HomeView today="" go={() => {}} cards={cards} modules={[{ key: 'twofactor', name: 'Two-factor', icon: 'shield-checkmark-outline', route: 'Two-factor' }]} /></SafeAreaProvider>);
  screen.getByText('A sign-in request');
  expect(screen.queryByText('A late task')).toBeNull();
});
