/** The 2.0 app-wide messages over the same hooks as 1.x. */
import React from 'react';
import { AppState } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import * as Updates from 'expo-updates';
import UpdateNotice from '../v2/modules/system/UpdateNotice';
import OfflineNotice from '../v2/modules/system/OfflineNotice';
import SessionEnded from '../v2/modules/system/SessionEnded';
import { markSessionEnded } from '../v2/modules/system/session';
import { CrashScreen } from '../v2/modules/system/views';
import { describeOfflineStatus, OFFLINE_PHASE } from '../utils/offlineStatus';

let mockPending;
let mockStatus;
let mockLoggedIn;
jest.mock('expo-updates', () => ({ isEnabled: false, useUpdates: () => ({ isUpdatePending: mockPending }), reloadAsync: jest.fn() }));
jest.mock('../hooks/useOfflineStatus', () => ({ __esModule: true, default: () => mockStatus }));
jest.mock('react-redux', () => ({ ...jest.requireActual('react-redux'), useSelector: () => mockLoggedIn }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../v2/modules/requests/SyncSheet', () => {
  const { Text } = require('react-native');
  return { __esModule: true, default: ({ visible, rows }) => (visible ? <Text>{`sheet ${rows.length}`}</Text> : null) };
});

afterEach(() => jest.restoreAllMocks());

const press = (screen, label) => act(async () => { fireEvent.press(screen.getByLabelText(label)); });
const status = (phase, counts = {}) => {
  const content = describeOfflineStatus(phase, counts);
  return { visible: !!content, phase, content, actionable: !!content?.actionable, online: phase !== OFFLINE_PHASE.OFFLINE, pendingCount: counts.pending || 0, loadUnresolvedRows: jest.fn(async () => [{ id: 1 }, { id: 2 }]) };
};

describe('update notice', () => {
  it('shows only a downloaded update and restarts on request', async () => {
    mockPending = false;
    const screen = render(<UpdateNotice />);
    expect(screen.toJSON()).toBeNull();
    mockPending = true;
    screen.rerender(<UpdateNotice />);
    expect(Updates.reloadAsync).not.toHaveBeenCalled();
    await press(screen, 'Restart');
    expect(Updates.reloadAsync).toHaveBeenCalledTimes(1);
  });

  it('can be hidden and returns with the next visit', async () => {
    mockPending = true;
    let onChange;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => { onChange = listener; return { remove: jest.fn() }; });
    const screen = render(<UpdateNotice />);
    await press(screen, 'Update ready. Takes a few seconds. Punches are kept.');
    expect(screen.toJSON()).toBeNull();
    act(() => onChange('active'));
    expect(screen.getByText('Update ready')).toBeTruthy();
  });
});

describe('offline notice', () => {
  it('says what waits while offline and never takes touches', () => {
    mockStatus = status(OFFLINE_PHASE.OFFLINE, { pending: 2 });
    const screen = render(<OfflineNotice />);
    expect(screen.getByText('You’re offline')).toBeTruthy();
    expect(screen.getByText('2 punches waiting to send')).toBeTruthy();
    expect(screen.toJSON().props.pointerEvents).toBe('none');
  });

  it('opens the saved punches when a correction is needed', async () => {
    mockStatus = status(OFFLINE_PHASE.NEEDS_CORRECTION, { rejected: 2 });
    const screen = render(<OfflineNotice />);
    await act(async () => { fireEvent.press(screen.getByRole('button')); });
    expect(mockStatus.loadUnresolvedRows).toHaveBeenCalledTimes(1);
    expect(screen.getByText('sheet 2')).toBeTruthy();
  });

  it('is silent when there is nothing to say', () => {
    mockStatus = status(OFFLINE_PHASE.HIDDEN);
    expect(render(<OfflineNotice />).toJSON()).toBeNull();
  });
});

it('explains a forced sign-out once, and only after the app is signed out', async () => {
  mockLoggedIn = true;
  const screen = render(<SessionEnded />);
  act(() => markSessionEnded());
  expect(screen.queryByText('Please sign in again')).toBeNull();
  mockLoggedIn = false;
  screen.rerender(<SessionEnded />);
  expect(screen.getByText('Please sign in again')).toBeTruthy();
  await press(screen, 'Sign in again');
  screen.unmount();
  expect(render(<SessionEnded />).queryByText('Please sign in again')).toBeNull();
});

it('crash screen offers a retry without navigation or a store', () => {
  const onRetry = jest.fn();
  const screen = render(<CrashScreen onRetry={onRetry} />);
  fireEvent.press(screen.getByLabelText('Try again'));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
