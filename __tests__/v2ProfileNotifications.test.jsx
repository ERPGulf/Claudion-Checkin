import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null, MaterialCommunityIcons: () => null }));
// PAGES loads every simple page; only the ones tested here are real.
jest.mock('../v2/modules/attendance/Camera', () => () => null);
jest.mock('../v2/modules/simple/Home', () => () => null);
jest.mock('../v2/modules/simple/Leave', () => () => null);
jest.mock('../v2/modules/profile/Profile', () => () => null);
jest.mock('../v2/modules/hr/Requests', () => ({ RequestDetail: () => null }));
jest.mock('../v2/modules/hr/Documents', () => () => null);
jest.mock('../v2/modules/hr/News', () => ({ Notices: () => null }));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn(), canGoBack: () => true }),
  useIsFocused: () => true,
}));
jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useSelector: (selector) => selector({ user: {}, featureSettings: { settings: null } }),
}));
jest.mock('../services/api/notification.service', () => ({ getNotifications: jest.fn(), markNotificationAsRead: jest.fn(async () => {}) }));

/* eslint-disable import/first */
import { setLanguage } from '../localization';
import { getNotifications, markNotificationAsRead } from '../services/api/notification.service';
import { groupNotifications } from '../v2/modules/profile/notifications';
import Notifications from '../v2/modules/profile/Notifications';
import { PAGES } from '../v2/modules/simple';
/* eslint-enable import/first */

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const show = async (Page = Notifications) => {
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><Page /></SafeAreaProvider>);
  await act(async () => {});
  return screen;
};
const row = (name, date, more) => ({ name, title: name, notification: 'Test text', read: 1, type: 'System', date, ...more });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.setItem('employee_id', 'EMP-TEST');
  await act(async () => { await setLanguage('en'); });
});

test('groups by calendar day, with a week that starts on Sunday', () => {
  // Wednesday 16 December 2026, just after midnight.
  const now = new Date(2026, 11, 16, 0, 5);
  const list = [row('none', null), row('a', '2026-12-16 00:01:00', { read: 0 }), row('b', '2026-12-15 23:59:00'), row('c', '2026-12-13 08:00:00'), row('d', '2026-12-12 08:00:00')];
  const groups = groupNotifications(list, (key) => key, 'en', now);
  expect(groups.map((g) => [g.title, g.unread, g.items.map((i) => i.key).join()])).toEqual([
    ['Today', 1, 'a'], ['Yesterday', 0, 'b'], ['Earlier this week', 0, 'c'], ['Earlier', 0, 'none,d'],
  ]);
  expect(groups[2].items[0].meta).toBe('Sun · Test text');
});

test('opening a new notification marks it read and leads to its screen', async () => {
  getNotifications.mockResolvedValue([row('n1', new Date().toISOString(), { read: 0, type: 'Leave', title: 'Leave answered' })]);
  const screen = await show();
  expect(screen.getAllByText('1 new').length).toBe(2);
  await act(async () => { fireEvent.press(screen.getByLabelText(/^New, Leave answered/)); });
  expect(markNotificationAsRead).toHaveBeenCalledWith('n1');
  expect(screen.queryByText('1 new')).toBeNull();
  await act(async () => { fireEvent.press(screen.getByLabelText('See your leave requests')); });
  expect(mockNavigate).toHaveBeenCalledWith('HR', { screen: 'HR requests' });
});

test('simple: a message about leave is marked read and leads to the answers, not to an empty form', async () => {
  getNotifications.mockResolvedValue([row('n1', new Date().toISOString(), { read: 0, type: 'Leave', title: 'Leave answered' }), row('n2', null, { title: 'Plain news' })]);
  const screen = await show(PAGES.Notifications);
  await act(async () => { fireEvent.press(screen.getByLabelText(/^New, Leave answered/)); });
  expect(markNotificationAsRead).toHaveBeenCalledWith('n1');
  expect(screen.queryByLabelText(/^New/)).toBeNull();
  await act(async () => { fireEvent.press(screen.getByLabelText('My requests')); });
  expect(mockNavigate).toHaveBeenCalledWith('HR', { asked: true });
  await act(async () => { fireEvent.press(screen.getByLabelText(/^Plain news/)); });
  expect(screen.queryByLabelText('My requests')).toBeNull();
});

test.each([['standard', () => Notifications], ['simple', () => PAGES.Notifications]])('%s: a failed load is not shown as an empty inbox', async (name, page) => {
  getNotifications.mockRejectedValueOnce(new Error('secret server text'));
  const screen = await show(page());
  expect(screen.queryByText('No notifications yet')).toBeNull();
  expect(screen.queryByText(/secret/)).toBeNull();
  getNotifications.mockResolvedValue([]);
  await act(async () => { fireEvent.press(screen.getByLabelText('Try again')); });
  screen.getByText('No notifications yet');
});
