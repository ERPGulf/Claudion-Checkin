/** The simple design: Home shows what a person has, the tick only after a confirmed punch, and the switch between the designs. */
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationRouteContext } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import useAppDesign, { APP_DESIGN_KEY, getSnapshot, hydrate, setDesign } from '../settings/appDesign';
import { buildSettingsScope } from '../utils/featureSettings';
import { board, HR, rows } from '../v2/modules/simple/board';
import HomeView from '../v2/modules/simple/HomeView';
import LeaveView from '../v2/modules/simple/LeaveView';
import { Bar, Flood } from '../v2/modules/simple/kit';
import AppNotices from '../v2/modules/system/AppNotices';
import { ToastBody } from '../v2/ui';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null, MaterialCommunityIcons: () => null }));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'), useNavigation: () => ({ setOptions: jest.fn(), navigate: jest.fn(), getState: () => ({ routes: mockRoutes }) }), useIsFocused: () => true,
}));
let mockRoute;
let mockRoutes = [];
const mockReads = [];
jest.mock('../navigation/rootNavigation', () => ({
  navigationRef: { isReady: () => true, getCurrentRoute: () => ({ name: mockRoute }), addListener: (event, read) => { mockReads.push(read); return () => {}; } },
}));
jest.mock('../v2/modules/system/UpdateNotice', () => () => null);
jest.mock('../v2/modules/system/OfflineNotice', () => ({ __esModule: true, default: () => require('react').createElement(require('react-native').Text, null, 'strip') }));
let mockState;
jest.mock('react-redux', () => ({ useSelector: (selector) => selector(mockState) }));

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const wrap = (element) => <SafeAreaProvider initialMetrics={METRICS}>{element}</SafeAreaProvider>;

test('every combination of switches: nothing extra, nothing lost, no holes, at most six plates', () => {
  const keys = ['days', 'fix', ...HR, 'work', 'stock', 'chat', 'twofactor'];
  const wrong = [];
  for (let bits = 0; bits < 2 ** keys.length; bits += 1) {
    const has = Object.fromEntries(keys.map((key, i) => [key, Boolean(bits & (1 << i))]));
    has.attendance = has.days || has.fix;
    const { button, plates } = board(has);
    const hr = HR.filter((key) => has[key]);
    const asks = has.leave || has.expense || has.loan;
    const closed = plates.includes('hr');
    const fine = plates.length <= 6
      && plates.every((plate) => (plate === 'hr' ? hr.length : plate === 'asked' ? asks : has[plate]))
      && ['days', 'work', 'stock', 'chat', 'twofactor'].every((key) => !has[key] || plates.includes(key))
      && (!has.fix || has.days || plates.includes('fix'))
      && (closed || (hr.every((key) => plates.includes(key)) && (!asks || plates.includes('asked'))))
      && (button === 'check') === has.attendance
      && rows(plates).every((row, i) => row.length === 2 || (row.length === 1 && i === 0))
      && rows(plates).flat().join() === plates.join();
    if (!fine) wrong.push(has);
  }
  expect(wrong).toEqual([]);
});

describe('Home', () => {
  const noop = () => {};
  const PERSON = { name: 'Test Person', initials: 'TP', unread: 0, openProfile: noop, openNotifications: noop };
  const NOW = new Date(2026, 11, 15, 7, 53).getTime();
  const base = { has: { attendance: true, days: true }, person: PERSON, go: noop, now: NOW, state: 'checkIn', checkedIn: false, worked: 0, onPunch: noop, onConfirm: noop, onAgain: noop, onStartBreak: noop };
  const show = (props) => render(wrap(<HomeView {...base} {...props} />));
  const next = (screen, props) => screen.rerender(wrap(<HomeView {...base} {...props} />));

  test('the tick comes after an own check-in that the server has', () => {
    const onPunch = jest.fn();
    const screen = show({ onPunch });
    fireEvent.press(screen.getByLabelText('Not checked in. Check in'));
    expect(onPunch).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('Checked in, 07:53')).toBeNull();
    next(screen, { onPunch, state: 'sending' });
    expect(screen.queryByLabelText('Checked in, 07:53')).toBeNull();
    next(screen, { state: 'sending', checkedIn: true, since: NOW });
    screen.getByLabelText('Checked in, 07:53');
  });

  test('the tick replaces the success message, never an error', () => {
    const page = (tick, message) => wrap(<>{tick ? <Flood word="Checked in" time="07:53" onDone={noop} /> : null}{message ? <ToastBody {...message} /> : null}</>);
    const done = { type: 'success', text1: 'Checked in!', isVisible: true };
    const screen = render(page(true));
    screen.rerender(page(true, done));
    expect(screen.queryByText('Checked in!')).toBeNull();
    screen.rerender(page(false, { ...done, isVisible: false }));
    expect(screen.queryByText('Checked in!')).toBeNull();
    screen.rerender(page(false, done));
    expect(screen.getByText('Checked in!')).toBeTruthy();
    screen.rerender(page(true, { type: 'error', text1: 'Failed', isVisible: true }));
    expect(screen.getByText('Failed')).toBeTruthy();
  });

  test('no tick for an automatic punch, for one still on the phone, or after a failed one', () => {
    const quiet = (steps) => {
      const screen = show();
      steps(screen);
      next(screen, { state: 'onShift', checkedIn: true, since: NOW });
      expect(screen.queryByLabelText('Checked in, 07:53')).toBeNull();
      screen.unmount();
    };
    const tap = (screen) => fireEvent.press(screen.getByLabelText('Not checked in. Check in'));
    quiet(() => {});
    quiet((screen) => { tap(screen); next(screen, { state: 'sending' }); next(screen, { state: 'checkIn' }); });
    quiet((screen) => { tap(screen); next(screen, { state: 'sending' }); next(screen, { state: 'sending', checkedIn: true, since: NOW, queued: true }); });
  });

  test('check-out asks once more, and only the answer sends it', () => {
    const onConfirm = jest.fn();
    const onPunch = jest.fn();
    const screen = show({ state: 'onShift', checkedIn: true, since: NOW, worked: 10, onConfirm, onPunch });
    fireEvent.press(screen.getByLabelText('Checked in. Check out'));
    expect(onConfirm).not.toHaveBeenCalled();
    screen.getByText('Check out now?');
    fireEvent.press(screen.getByLabelText('Yes'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onPunch).not.toHaveBeenCalled();
  });

  test('nothing can be sent twice while a request runs, nor from outside or offline', () => {
    ['sending', 'checking', 'endingBreak', 'outside', 'offline', 'unverified', 'locationOff', 'locationDenied'].forEach((state) => {
      const onPunch = jest.fn();
      const screen = show({ state, onPunch, onRecheck: noop, onLocation: noop, onMaps: noop });
      screen.getAllByRole('button').forEach((button) => fireEvent.press(button));
      expect(onPunch).not.toHaveBeenCalled();
      screen.unmount();
    });
  });
});

test('leave: one tap is one day, a later tap makes a range, a third starts again', () => {
  let range = [];
  const day = (n) => new Date(2026, 11, n);
  const props = { step: 2, types: [], now: day(15).getTime(), onStep: () => {}, onRange: (value) => { range = value; } };
  const screen = render(wrap(<LeaveView {...props} range={range} />));
  const tap = (label) => { fireEvent.press(screen.getByLabelText(label)); screen.rerender(wrap(<LeaveView {...props} range={range} />)); };
  tap('Mon 21 Dec');
  expect(range).toEqual([day(21), day(21)]);
  tap('Thu 24 Dec');
  expect(range).toEqual([day(21), day(24)]);
  tap('Tue 22 Dec');
  expect(range).toEqual([day(22), day(22)]);
  tap('Sun 20 Dec');
  expect(range).toEqual([day(20), day(20)]);
});

test('the design: standard, then the company’s, then the person’s own choice, which is kept', async () => {
  const scope = buildSettingsScope('https://tenant.invalid', 'EMP-TEST');
  const state = (settings) => ({ user: { baseUrl: 'https://tenant.invalid', userDetails: { employeeCode: 'EMP-TEST' } }, featureSettings: { settings, scope } });
  let design;
  const Probe = () => { design = useAppDesign(); return null; };
  mockState = state(null);
  const screen = render(<Probe />);
  expect(design).toBe('standard');
  mockState = state({ app_design: 'simple' });
  screen.rerender(<Probe />);
  expect(design).toBe('simple');
  mockState = state({ app_design: 'nonsense' });
  screen.rerender(<Probe />);
  expect(design).toBe('standard');
  await act(async () => { await setDesign('simple'); });
  expect(design).toBe('simple');
  expect(await AsyncStorage.getItem(APP_DESIGN_KEY)).toBe('simple');
  await act(async () => { await setDesign('standard'); await AsyncStorage.setItem(APP_DESIGN_KEY, 'simple'); await hydrate(); });
  expect(getSnapshot()).toBe('simple');
});

test('the floating sync strip stays away from a page that says it itself, from the first page on', async () => {
  mockState = { featureSettings: {} };
  const seen = (route) => {
    mockRoute = route;
    act(() => mockReads.forEach((read) => read()));
    return Boolean(screen.queryByText('strip'));
  };
  await act(() => setDesign('simple'));
  mockRoute = 'homeTab';
  const screen = render(wrap(<AppNotices />));
  expect(screen.queryByText('strip')).toBeNull();
  expect(['HR', 'Attendance action', 'Attendance today'].map(seen)).toEqual([true, false, true]);
  await act(() => setDesign('standard'));
  expect(['homeTab', 'Attendance today'].map(seen)).toEqual([true, false]);
});

test('the house is there only when Home is the page behind', () => {
  mockRoutes = ['homeTab', 'Notifications', 'HR'].map((name) => ({ name, key: name }));
  const bar = (key) => render(wrap(<NavigationRouteContext.Provider value={{ key }}><Bar title="x" onBack={() => {}} /></NavigationRouteContext.Provider>));
  bar('Notifications').getByLabelText('Home');
  const second = bar('HR');
  second.getByLabelText('Go back');
  expect(second.queryByLabelText('Home')).toBeNull();
  mockRoutes = [];
});
