/** Two-factor motion and feedback: a new code fades in (not on first show); one haptic per sign-in outcome. */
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

const fading = (screen, text) => {
  for (let node = screen.getByText(text); node; node = node.parent) if (StyleSheet.flatten(node.props.style)?.opacity === 0) return true;
  return false;
};

beforeEach(() => Haptics.notificationAsync.mockClear());

test('the code fades in when it changes, not when it first shows', () => {
  const screen = render(<CodeCard account={ACCOUNTS[0]} code="111 222" left={18} />);
  expect(fading(screen, '111')).toBe(false);
  screen.rerender(<CodeCard account={ACCOUNTS[0]} code="333 444" left={30} />);
  expect(fading(screen, '333')).toBe(true);
});

test('approving here buzzes once, as success', async () => {
  mockParams = { id: 'req-1' };
  const screen = render(<RequestScreen />);
  expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  await act(async () => { fireEvent.press(screen.getByLabelText('Approve')); });
  expect(Haptics.notificationAsync.mock.calls).toEqual([['success']]);
  screen.getByText('You’re signed in');
});

test('an answer from the card in the space buzzes once on arrival; deny is a warning', () => {
  mockParams = { id: 'req-1', answer: 'denied' };
  const screen = render(<RequestScreen />);
  screen.rerender(<RequestScreen />);
  expect(Haptics.notificationAsync.mock.calls).toEqual([['warning']]);
});
