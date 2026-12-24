/** Test roles (development only): they change what the 2.0 screens show, never the real store, the attendance rules or a release. */
import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFeatureEnabled, useRouteEnabled } from '../hooks/useFeatureSettings';
import featureSettings, { selectFeatureSettings, settingsReceived } from '../redux/Slices/FeatureSettingsSlice';
import { asRole, getRole, ROLES, setRole, TEST_ROLE_KEY } from '../settings/testRole';
import { ATTENDANCE_FEATURES, buildSettingsScope, FEATURES, normalizeFeatureSettings } from '../utils/featureSettings';
import { MODULES, useModules, useSample } from '../v2/navigation/modules';
import TestRole from '../v2/navigation/TestRole';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));

const USER = { baseUrl: 'https://tenant.invalid', userDetails: { employeeCode: 'EMP-TEST' } };
const answer = (offline = true) => settingsReceived({
  scope: buildSettingsScope(USER.baseUrl, 'EMP-TEST'),
  settings: normalizeFeatureSettings({ leave_request: false, loan_application: true, complaints: true, attendance_action: { offline_attendance: offline, geo_tagging: false, photo_upload: false } }),
});
let store;
const look = () => renderHook(() => ({
  modules: useModules().map(({ key }) => key).join(),
  leave: useRouteEnabled('Leave request'),
  loan: useRouteEnabled('Loan application'),
  offline: useFeatureEnabled(ATTENDANCE_FEATURES.OFFLINE_ATTENDANCE),
  photo: useFeatureEnabled(ATTENDANCE_FEATURES.PHOTO_UPLOAD),
  sample: useSample(),
}), { wrapper: ({ children }) => <Provider store={store}><TestRole>{children}</TestRole></Provider> });

beforeEach(() => {
  store = configureStore({ reducer: { user: () => USER, userAuth: () => ({ isLoggedIn: true }), featureSettings } });
  store.dispatch(answer());
});
afterEach(() => act(() => setRole(null)));

test('a role changes the modules and pages at once, and taking it off brings the real ones back', async () => {
  const { result } = look();
  const own = { modules: 'attendance,hr', leave: false, loan: true, offline: true, photo: false, sample: false };
  expect(result.current).toEqual(own);
  act(() => setRole('worker'));
  expect(result.current).toEqual({ ...own, leave: true, loan: false, sample: true });
  act(() => setRole('manager'));
  expect(result.current).toEqual({ ...own, modules: MODULES.map(({ key }) => key).join(), leave: true, sample: true });
  expect(await AsyncStorage.getItem(TEST_ROLE_KEY)).toBe('manager');
  act(() => setRole('own'));
  expect(result.current).toEqual(own);
  expect(await AsyncStorage.getItem(TEST_ROLE_KEY)).toBeNull();
});

test('the real store and the attendance rules are the server’s, also when they change under a role', () => {
  const before = selectFeatureSettings(store.getState());
  const { result } = look();
  act(() => setRole('manager'));
  expect(selectFeatureSettings(store.getState())).toBe(before);
  expect(asRole(before).attendance_action).toBe(before.attendance_action);
  expect(asRole(before)).toBe(asRole(before));
  act(() => { store.dispatch(answer(false)); });
  expect(result.current.offline).toBe(false);
  expect(result.current.leave).toBe(true);
});

test('every role names real modules and pages, and a place to open', () => {
  const keys = MODULES.map(({ key }) => key);
  Object.values(ROLES).forEach((role) => {
    expect(role.modules.length).toBeGreaterThan(0);
    expect(role.modules.filter((key) => !keys.includes(key))).toEqual([]);
    expect(role.hr.filter((key) => !Object.values(FEATURES).includes(key))).toEqual([]);
    expect(role.modules.includes('hr')).toBe(role.hr.length > 0);
    expect(['standard', 'simple']).toContain(role.design);
  });
});

test('a release has no roles, not even one left on the phone by a development build', async () => {
  await AsyncStorage.setItem(TEST_ROLE_KEY, 'manager');
  global.__DEV__ = false;
  try {
    let release;
    jest.isolateModules(() => { release = require('../settings/testRole'); });
    await act(async () => {});
    expect(release.getRole()).toBeNull();
    release.setRole('manager');
    expect(release.getRole()).toBeNull();
  } finally {
    global.__DEV__ = true;
  }
  expect(getRole()).toBeNull();
});
