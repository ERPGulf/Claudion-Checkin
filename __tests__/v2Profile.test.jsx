import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null, MaterialCommunityIcons: () => null }));
// PAGES loads every simple page; only the ones tested here are real.
jest.mock('../v2/modules/attendance/Camera', () => () => null);
jest.mock('../v2/modules/simple/Home', () => () => null);
jest.mock('../v2/modules/simple/Leave', () => () => null);
jest.mock('../v2/modules/hr/Requests', () => ({ RequestDetail: () => null }));
jest.mock('../v2/modules/hr/Documents', () => () => null);
jest.mock('../v2/modules/hr/News', () => ({ Notices: () => null }));
const mockPush = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn(), push: mockPush }),
  useIsFocused: () => true,
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
}));
jest.mock('react-redux', () => ({
  useSelector: (selector) => selector({ user: { baseUrl: 'https://tenant.invalid', userDetails: { employeeCode: 'EMP-TEST' } }, featureSettings: { settings: null } }),
}));
let mockRecovery;
const mockSignOut = jest.fn(async () => {});
jest.mock('../hooks/useAttendanceRecovery', () => () => mockRecovery);
jest.mock('../hooks/useSignOut', () => () => ({ isSigningOut: false, handleLogout: mockSignOut }));
jest.mock('../hooks/useUpdateCheck', () => () => ({ updateStatus: { key: 'Status' }, runningUpdate: { label: '', runtimeVersion: '' } }));
jest.mock('expo-device', () => ({}));
jest.mock('expo-constants', () => ({ __esModule: true, default: { nativeAppVersion: '2.0.0', nativeBuildVersion: '1' } }));
jest.mock('../hooks/useOfflineStatus', () => () => ({ offlineSyncSupported: null }));
jest.mock('../hooks/useFeatureSettings', () => ({ __esModule: true, default: () => ({ isError: false, refresh: jest.fn() }), useFeatureEnabled: () => true }));
jest.mock('../services/notifications/localNotifications', () => ({ ensureNotificationSetup: jest.fn(async () => true) }));
jest.mock('../services/offline/attendanceConfigCache', () => ({ readAttendanceConfig: jest.fn(async () => null) }));
jest.mock('../components/settings/AttendanceSyncTestSetting', () => () => null);
jest.mock('../components/settings/CrashlyticsTestSetting', () => () => null);
jest.mock('../components/settings/LocationOnboardingTestSetting', () => () => null);

/* eslint-disable import/first */
import { getLanguage, LANGUAGE_KEY, setLanguage } from '../localization';
import Profile from '../v2/modules/profile/Profile';
import { PAGES } from '../v2/modules/simple';
/* eslint-enable import/first */

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const show = async (page = <Profile />) => {
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}>{page}</SafeAreaProvider>);
  await act(async () => {});
  return screen;
};

beforeEach(async () => {
  mockSignOut.mockClear();
  await AsyncStorage.clear();
  await act(async () => { await setLanguage('en'); });
  mockRecovery = { counts: { recoverableCount: 0, syncingCount: 0 }, rows: [], automaticEvents: [], open: jest.fn(), close: jest.fn(), sync: jest.fn() };
});

test('signing out with saved punches says they stay and are sent later', async () => {
  mockRecovery.counts = { recoverableCount: 1, syncingCount: 0 };
  mockRecovery.automaticEvents = [{ eventId: 'e1', status: 'pending' }];
  const screen = await show();
  screen.getByText('2 punches');
  screen.getByText('Waiting to send');
  expect(screen.queryByText(/All punches sent/)).toBeNull();
  fireEvent.press(screen.getByLabelText('Sign out, Punches waiting to send stay on this phone'));
  screen.getByText('2 punches are waiting to send. They stay on this phone and are sent when you sign in again.');
  expect(mockSignOut).not.toHaveBeenCalled();
  await act(async () => { fireEvent.press(screen.getByLabelText('Sign out')); });
  expect(mockSignOut).toHaveBeenCalledTimes(1);
});

test('a punch that needs attention is not called waiting, and a failed read is not called sent', async () => {
  mockRecovery.counts = { recoverableCount: 0, rejectedCount: 1 };
  let screen = await show();
  screen.getByText('1 punch needs attention');
  screen.unmount();
  mockRecovery = { ...mockRecovery, counts: null, error: 'Could not read saved attendance. Please try again.' };
  screen = await show();
  screen.getByText('Could not read saved punches');
  expect(screen.queryByText(/All punches sent|Up to date/)).toBeNull();
});

describe('simple', () => {
  const Page = PAGES.Profile;

  test('signing out asks first and says that saved punches stay', async () => {
    mockRecovery.counts = { recoverableCount: 2, syncingCount: 0 };
    const screen = await show(<Page route={{}} />);
    fireEvent.press(screen.getByLabelText('Waiting to send, 2 punches'));
    expect(mockRecovery.open).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByLabelText('Sign out'));
    screen.getByText('2 punches are waiting to send. They stay on this phone and are sent when you sign in again.');
    fireEvent.press(screen.getByLabelText('No'));
    expect(mockSignOut).not.toHaveBeenCalled();
    fireEvent.press(screen.getByLabelText('Sign out'));
    await act(async () => { fireEvent.press(screen.getByLabelText('Yes')); });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  test('punches that could not be read or need attention are not called sent', async () => {
    mockRecovery = { ...mockRecovery, counts: null, error: 'x' };
    let screen = await show(<Page route={{}} />);
    screen.getByText('Could not read saved punches');
    expect(screen.queryByText('Everything is sent')).toBeNull();
    screen.unmount();
    mockRecovery = { ...mockRecovery, counts: { rejectedCount: 1, recoverableCount: 1 }, error: null };
    screen = await show(<Page route={{}} />);
    screen.getByText('1 punch needs attention');
  });

  test('a tap on a language changes it, and every other setting is one step further', async () => {
    const screen = await show(<Page route={{}} />);
    expect(screen.getByLabelText('English').props.accessibilityState.selected).toBe(true);
    await act(async () => { fireEvent.press(screen.getByLabelText('العربية')); });
    await waitFor(async () => expect(await AsyncStorage.getItem(LANGUAGE_KEY)).toBe('ar'));
    expect(getLanguage()).toBe('ar');
    await act(async () => { await setLanguage('en'); });
    fireEvent.press(screen.getByLabelText('More settings'));
    expect(mockPush).toHaveBeenCalledWith('Profile', { all: true });
    screen.unmount();
    const goBack = jest.fn();
    const all = await show(<Page route={{ params: { all: true } }} navigation={{ goBack }} />);
    fireEvent.press(all.getByLabelText(/^App design/));
    expect(goBack).not.toHaveBeenCalled();
    await act(async () => { fireEvent.press(all.getByLabelText(/^Standard/)); });
    expect(goBack).toHaveBeenCalledTimes(1);
  });
});

test('a release shows no invented account details', async () => {
  const screen = await show();
  expect(screen.queryByText(/Rimal|Accountant|Leave balance|Shift|Help and support/)).toBeNull();
  expect(screen.getAllByText('tenant.invalid').length).toBeGreaterThan(0);
});

test('"Match phone" stores no language, so the phone decides at the next start', async () => {
  await AsyncStorage.setItem(LANGUAGE_KEY, 'ar');
  const screen = await show();
  fireEvent.press(screen.getByLabelText(/^Language/));
  await act(async () => { fireEvent.press(screen.getByLabelText('Match phone, Uses your phone’s language')); });
  await waitFor(async () => expect(await AsyncStorage.getItem(LANGUAGE_KEY)).toBeNull());
  fireEvent.press(screen.getByLabelText(/^Language/));
  await act(async () => { fireEvent.press(screen.getByLabelText('العربية, Arabic')); });
  await waitFor(async () => expect(await AsyncStorage.getItem(LANGUAGE_KEY)).toBe('ar'));
  expect(getLanguage()).toBe('ar');
});

test('a row whose value changes still says it aloud and still opens', async () => {
  mockRecovery.counts = { recoverableCount: 2, syncingCount: 0 };
  const screen = await show();
  screen.getByLabelText('Notifications, On');
  screen.getByText('2 punches');
  mockRecovery = { ...mockRecovery, counts: { recoverableCount: 0, syncingCount: 0 }, open: jest.fn() };
  await act(async () => { screen.rerender(<SafeAreaProvider initialMetrics={METRICS}><Profile /></SafeAreaProvider>); });
  fireEvent.press(screen.getByLabelText(/^Nothing waiting to send, All punches sent/));
  expect(mockRecovery.open).toHaveBeenCalledTimes(1);
});
