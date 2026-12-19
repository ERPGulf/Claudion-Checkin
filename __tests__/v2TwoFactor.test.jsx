/** Two-factor motion and feedback: a new code's changed digits roll in (not on first show); Approve needs a hold; one haptic per sign-in outcome. */
import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { CodeCard } from '../v2/modules/twofactor/parts';
import RequestScreen from '../v2/modules/twofactor/RequestScreen';
import { ACCOUNTS } from '../v2/modules/twofactor/sample';

let mockParams;
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }), useRoute: () => ({ params: mockParams }), useIsFocused: () => true }));

/** Digits on show that are still transparent, so rolling in. The hidden copy of each old digit is skipped. */
const rolling = (screen) => screen.getAllByText(/^\d$/, { includeHiddenElements: true }).filter((node) => {
  let opacity = 1;
  for (let n = node; n; n = n.parent) {
    if (n.props.accessibilityElementsHidden) return false;
    const value = StyleSheet.flatten(n.props.style)?.opacity;
    if (typeof value === 'number') opacity = Math.min(opacity, value);
  }
  return opacity < 1;
}).map((node) => String(node.props.children));

const activate = (button) => fireEvent(button, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });

beforeEach(() => Haptics.notificationAsync.mockClear());
afterEach(() => jest.useRealTimers());

test('a new code rolls in only the digits that changed, and not when it first shows', () => {
  const screen = render(<CodeCard account={ACCOUNTS[0]} code="111 222" left={18} />);
  expect(rolling(screen)).toEqual([]);
  screen.rerender(<CodeCard account={ACCOUNTS[0]} code="131 224" left={30} />);
  expect(rolling(screen)).toEqual(['3', '4']);
});

test('Approve answers only after a full second held: a tap or a short hold does nothing', () => {
  jest.useFakeTimers();
  mockParams = { id: 'req-1' };
  const screen = render(<RequestScreen />);
  const approve = screen.getByLabelText('Approve');
  screen.getByText('Hold to approve');
  for (const ms of [50, 600]) {
    fireEvent(approve, 'pressIn');
    act(() => { jest.advanceTimersByTime(ms); });
    fireEvent(approve, 'pressOut');
  }
  act(() => { jest.advanceTimersByTime(1500); });
  expect(screen.queryByText('You’re signed in')).toBeNull();
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();

  fireEvent(approve, 'pressIn');
  act(() => { jest.advanceTimersByTime(1100); });
  screen.getByText('You’re signed in');
  expect(Haptics.notificationAsync.mock.calls).toEqual([['success']]);
});

test('a screen reader approves at once: its double tap is already deliberate', () => {
  mockParams = { id: 'req-1' };
  const screen = render(<RequestScreen />);
  activate(screen.getByLabelText('Approve'));
  screen.getByText('You’re signed in');
});

test('an answer from the card in the space buzzes once on arrival; deny is a warning', () => {
  mockParams = { id: 'req-1', answer: 'denied' };
  const screen = render(<RequestScreen />);
  screen.rerender(<RequestScreen />);
  expect(Haptics.notificationAsync.mock.calls).toEqual([['warning']]);
});
