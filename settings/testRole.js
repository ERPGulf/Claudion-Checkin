import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FEATURES } from '../utils/featureSettings';

/**
 * Development builds only: look at the app as another kind of employee.
 *
 * The server knows no roles; it switches modules and HR pages on per person, and
 * a role here is one such set. Only the 2.0 screens see it (v2/navigation/TestRole.jsx).
 * Attendance rules, the offline queue and every request keep the server's real
 * answer, so a role can show a page but never allow anything.
 */
export const TEST_ROLE_KEY = 'settings_test_role';

const ALL_HR = Object.values(FEATURES);

/** Add or change a role here; nothing else needs to know. `design` is where it starts, Profile can change it. */
export const ROLES = {
  worker: { title: 'Worker', meta: 'Attendance and leave · Simple design', icon: 'construct-outline', design: 'simple', modules: ['attendance', 'hr'], hr: [FEATURES.LEAVE_REQUEST] },
  warehouse: { title: 'Warehouse worker', meta: 'Stock only', icon: 'cube-outline', design: 'standard', modules: ['stock'], hr: [] },
  office: { title: 'Office worker', meta: 'Attendance and HR', icon: 'document-text-outline', design: 'standard', modules: ['attendance', 'hr'], hr: ALL_HR },
  remote: { title: 'Remote worker', meta: 'Attendance, Implementor, HR, Two-factor', icon: 'laptop-outline', design: 'standard', modules: ['attendance', 'implementor', 'hr', 'twofactor'], hr: ALL_HR },
  manager: { title: 'Manager', meta: 'All six modules', icon: 'people-outline', design: 'standard', modules: ['attendance', 'assistant', 'implementor', 'stock', 'hr', 'twofactor'], hr: ALL_HR },
};

let role = null;
const listeners = new Set();
const change = (next) => { role = next; listeners.forEach((listener) => listener()); };
export const subscribe = (listener) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
/** A key of ROLES; null for the person's own account, and always null in a release. */
export const getRole = () => role;
export const useTestRole = () => useSyncExternalStore(subscribe, getRole, getRole);

if (__DEV__) AsyncStorage.getItem(TEST_ROLE_KEY).then((stored) => { if (!role && ROLES[stored]) change(stored); }, () => {});

export function setRole(next) {
  if (!__DEV__) return;
  change(ROLES[next] ? next : null);
  (role ? AsyncStorage.setItem(TEST_ROLE_KEY, role) : AsyncStorage.removeItem(TEST_ROLE_KEY)).catch(() => {});
}

let from;
let by;
let made;
/** The settings answer as this role would get it. The same object while neither changes, so nothing draws twice. */
export function asRole(settings) {
  if (!role || !settings) return settings;
  if (settings !== from || role !== by) {
    from = settings;
    by = role;
    const { modules, hr } = ROLES[role];
    made = { ...settings, ...Object.fromEntries(ALL_HR.map((feature) => [feature, hr.includes(feature)])), testModules: modules };
  }
  return made;
}
