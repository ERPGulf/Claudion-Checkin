/** Attendance motion: the first paint shows as it is; only what arrives or changes afterwards settles in, once. */
import React from 'react';
import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Appear } from '../v2/ui';
import { PlaceCard, PunchList } from '../v2/modules/attendance/parts';
import TodayView from '../v2/modules/attendance/TodayView';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

// An Appear that plays starts below full opacity; one that shows at once is at 1.
const playing = (screen) => screen.UNSAFE_queryAllByType(Appear).filter((a) => StyleSheet.flatten(a.findAll((n) => typeof n.type === 'string')[0].props.style).opacity < 1);

const METRICS = { insets: { top: 54, bottom: 34, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const T = new Date(2026, 11, 15, 7, 52).getTime();
const sent = { label: 'Sent', tone: 'ok' };
const IN = { id: 'local-1', at: T, kind: 'in', status: { label: 'Waiting to send', tone: 'warn' } };
const OUT = { id: 'EMP-2', at: T + 3600000, kind: 'out', status: sent };

test('a punch added while the list is shown settles in once, and not again under the server’s id', () => {
  const screen = render(<PunchList items={[IN]} />);
  const appears = () => playing(screen);
  expect(appears()).toHaveLength(0);

  screen.rerender(<PunchList items={[IN, OUT]} />);
  expect(appears()).toHaveLength(1);
  const added = appears()[0];

  screen.rerender(<PunchList items={[{ ...IN, id: 'EMP-1', status: sent }, OUT]} />);
  expect(appears()).toHaveLength(1);
  expect(appears()[0]).toBe(added);
});

test('a new location answer fades in; a recheck with the same answer does not', () => {
  const screen = render(<PlaceCard state="checking" title="HQ" meta="Checking your location" />);
  const appears = () => playing(screen);
  expect(appears()).toHaveLength(0);

  screen.rerender(<PlaceCard state="outside" title="Outside HQ" meta="312 m from the work area" />);
  expect(appears()).toHaveLength(1);
  const answer = appears()[0];

  screen.rerender(<PlaceCard state="outside" title="Outside HQ" meta="298 m from the work area" />);
  expect(appears()[0]).toBe(answer);
  expect(screen.getByText('298 m from the work area')).toBeTruthy();
});

test('checking in: the status, the break button and the punches settle in; the clock’s minute does not replay them', () => {
  const base = { now: T, offset: null, place: 'HQ', punchesState: 'ready', location: { state: 'verified', at: T, accuracy: 6 }, onPunch: () => {}, onBreakPress: () => {} };
  const view = (props) => <SafeAreaProvider initialMetrics={METRICS}><TodayView {...base} {...props} /></SafeAreaProvider>;
  const screen = render(view({ state: 'checkIn', punches: [] }));
  const appears = () => playing(screen);
  expect(appears()).toHaveLength(0);

  screen.rerender(view({ state: 'sending', punches: [] }));
  expect(appears()).toHaveLength(0);

  const onShift = { state: 'onShift', checkedIn: true, since: T, worked: 0, breakButton: { allowed: true }, punches: [{ ...IN, status: sent }] };
  screen.rerender(view(onShift));
  expect(screen.getByText('On shift')).toBeTruthy();
  expect(screen.getByText('Start break')).toBeTruthy();
  const settled = appears();
  expect(settled).toHaveLength(3);

  screen.rerender(view({ ...onShift, now: T + 60000 }));
  expect(appears()).toHaveLength(3);
  appears().forEach((instance, i) => expect(instance).toBe(settled[i]));
});
