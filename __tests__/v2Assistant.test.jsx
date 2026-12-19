/** Assistant chat motion: only a message added to the conversation on screen arrives; the thinking loop stops. */
import React from 'react';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ChatView from '../v2/modules/assistant/ChatView';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const noop = () => {};
const chat = (messages) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <ChatView messages={messages} suggestions={[]} draft="" onDraft={noop} onSend={noop} onAsk={noop} onUp={noop} onDown={noop} />
  </SafeAreaProvider>
);
const q = (id, text) => ({ id, role: 'user', text });
const a = (id, text) => ({ id, role: 'assistant', kind: 'text', text });
const thinking = (id) => ({ id, role: 'assistant', kind: 'thinking' });

// An arriving message sits in a wrapper that starts transparent; history has none.
const arriving = (screen, text) => {
  for (let node = screen.getByText(text); node; node = node.parent) if (StyleSheet.flatten(node.props.style)?.opacity === 0) return true;
  return false;
};

afterEach(() => jest.restoreAllMocks());

test('an opened conversation shows at once; what is added to it arrives', () => {
  const history = [q('u1', 'First question'), a('a1', 'First answer')];
  const screen = render(chat(history));
  expect(arriving(screen, 'First question')).toBe(false);
  expect(arriving(screen, 'First answer')).toBe(false);

  screen.rerender(chat([...history, q('u2', 'Second question'), thinking('t2')]));
  expect(arriving(screen, 'Second question')).toBe(true);
  expect(arriving(screen, 'First answer')).toBe(false);

  screen.rerender(chat([...history, q('u2', 'Second question'), a('a2', 'Second answer')]));
  expect(arriving(screen, 'Second answer')).toBe(true);

  screen.rerender(chat([q('x1', 'Other question'), a('x2', 'Other answer')]));
  expect(arriving(screen, 'Other question')).toBe(false);
  expect(arriving(screen, 'Other answer')).toBe(false);
});

test('a new chat’s first question arrives; a conversation opened from an empty chat does not', () => {
  const asked = render(chat([]));
  asked.rerender(chat([q('u1', 'Just asked'), thinking('t1')]));
  expect(arriving(asked, 'Just asked')).toBe(true);

  const opened = render(chat([]));
  opened.rerender(chat([q('u1', 'Old question'), a('a1', 'Old answer')]));
  expect(arriving(opened, 'Old question')).toBe(false);
});

test('the thinking pulse stops when the answer replaces it, and under reduced motion', async () => {
  const loop = { start: jest.fn(), stop: jest.fn() };
  jest.spyOn(Animated, 'loop').mockReturnValue(loop);
  const screen = render(chat([q('u1', 'Q'), thinking('t1')]));
  expect(loop.start).toHaveBeenCalledTimes(1);
  screen.rerender(chat([q('u1', 'Q'), a('a1', 'A')]));
  expect(loop.stop).toHaveBeenCalledTimes(1);

  loop.start.mockClear();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const reduced = render(chat([q('u1', 'Q'), thinking('t1')]));
  await act(async () => {});
  expect(loop.stop).toHaveBeenCalledTimes(2);
  expect(loop.start).toHaveBeenCalledTimes(1);
  reduced.unmount();
  expect(loop.stop).toHaveBeenCalledTimes(2);
});
