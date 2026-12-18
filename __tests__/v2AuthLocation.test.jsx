/** The rules are covered by autoAttendanceOnboarding.test.jsx; this is the 2.0 page over the same hooks. */
import React from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import LocationOnboarding from '../v2/modules/auth/LocationOnboarding';
import RootReducer from '../redux/RootReducer';
import { settingsReceived } from '../redux/Slices/FeatureSettingsSlice';
import { selectLocationOnboardingAnswered } from '../redux/Slices/AutoAttendanceSlice';
import { buildSettingsScope, normalizeFeatureSettings } from '../utils/featureSettings';
import { loginQueueEmployee, TEST_TENANT } from '../test-utils/attendanceScope';
import { captureAttendanceQueueScope } from '../services/offline/attendanceQueueProvenance';
import { beginEmployeeAutoAttendancePolicyReception, receiveEmployeeAutoAttendancePolicy } from '../services/employeeAutoAttendancePolicy';

let mockStore;
jest.mock('../redux/Store', () => ({ store: { getState: () => mockStore?.getState() ?? {}, dispatch: (action) => mockStore?.dispatch(action) } }));
jest.mock('../modules/expo-auto-attendance', () => ({ isAvailable: () => true, hasFullAccuracy: () => true, isMonitoring: () => false }));
jest.mock('expo-location', () => ({ getForegroundPermissionsAsync: jest.fn(), getBackgroundPermissionsAsync: jest.fn(), requestForegroundPermissionsAsync: jest.fn(), requestBackgroundPermissionsAsync: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const EMPLOYEE = 'EMP-001';
const UNASKED = { status: 'undetermined', canAskAgain: true };
const GRANTED = { status: 'granted', canAskAgain: true };
const BLOCKED = { status: 'denied', canAskAgain: false };
let os;

const mount = async (after) => {
  os = { foreground: UNASKED, background: UNASKED };
  Location.getForegroundPermissionsAsync.mockImplementation(async () => os.foreground);
  Location.getBackgroundPermissionsAsync.mockImplementation(async () => os.background);
  Location.requestForegroundPermissionsAsync.mockImplementation(async () => { os.foreground = after.foreground; });
  Location.requestBackgroundPermissionsAsync.mockImplementation(async () => { os.background = after.background; });
  const screen = render(<Provider store={mockStore}><LocationOnboarding /></Provider>);
  await act(async () => {
    mockStore.dispatch(settingsReceived({ scope: buildSettingsScope(TEST_TENANT, EMPLOYEE), settings: normalizeFeatureSettings({ attendance_action: { geo_tagging: true } }) }));
    await receiveEmployeeAutoAttendancePolicy({ geotagging: 2 }, beginEmployeeAutoAttendancePolicyReception(await captureAttendanceQueueScope(EMPLOYEE)));
  });
  await act(async () => {});
  return screen;
};
const press = (screen, label) => act(async () => { fireEvent.press(screen.getByLabelText(label)); });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  AppState.currentState = 'active';
  await loginQueueEmployee(EMPLOYEE);
  mockStore = configureStore({ reducer: RootReducer, preloadedState: { userAuth: { isLoggedIn: true }, user: { baseUrl: TEST_TENANT, userDetails: { employeeCode: EMPLOYEE } } } });
});
afterEach(() => { Platform.OS = 'ios'; });

test('explains location while the app is closed before any prompt, without Not now on iOS', async () => {
  const screen = await mount({ foreground: GRANTED, background: GRANTED });
  expect(screen.getByText(/uses your location .* even when the app is closed or not in use/)).toBeTruthy();
  expect(screen.getByText(/Allow While Using App[\s\S]*Change to Always Allow/)).toBeTruthy();
  expect(screen.queryByText('Not now')).toBeNull();
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  await press(screen, 'Continue');
  expect(Location.requestBackgroundPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(selectLocationOnboardingAnswered(mockStore.getState())).toBe(true);
  expect(screen.queryByText('One more step in Settings')).toBeNull();
  expect(screen.queryByTestId('location-access-explainer')).toBeNull();
});

test('shows the Settings steps when the phone will not ask again', async () => {
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const screen = await mount({ foreground: GRANTED, background: BLOCKED });
  await press(screen, 'Continue');
  expect(screen.getByText('One more step in Settings')).toBeTruthy();
  expect(selectLocationOnboardingAnswered(mockStore.getState())).toBe(true);
  await press(screen, 'Open Settings');
  expect(openSettings).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('One more step in Settings')).toBeNull();
});

test('Not now on Android asks for nothing', async () => {
  Platform.OS = 'android';
  const screen = await mount({ foreground: GRANTED, background: GRANTED });
  await press(screen, 'Not now');
  expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  expect(selectLocationOnboardingAnswered(mockStore.getState())).toBe(true);
});
