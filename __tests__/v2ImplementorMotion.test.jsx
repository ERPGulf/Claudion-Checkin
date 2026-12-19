/**
 * Feedback on the Implementor's repeated small actions: a ticked to-do stays put
 * for a moment before it leaves its list, and completing a task buzzes once.
 */
import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { hapticsMessage } from '../utils/HapticsMessage';
import { useImplementor } from '../v2/modules/implementor/data';
import { TodosView } from '../v2/modules/implementor/lists';
import { TaskDetailView } from '../v2/modules/implementor/detail';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(() => Promise.resolve()), notificationAsync: jest.fn(() => Promise.resolve()), NotificationFeedbackType: {} }));
jest.mock('../utils/HapticsMessage', () => ({ hapticsMessage: jest.fn() }));

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
let data;

function Todos() {
  data = useImplementor();
  const [tab, setTab] = useState('open');
  return <TodosView todos={data.todos} projects={data.projects} now={data.now} tab={tab} onTab={setTab} onToggle={data.toggleTodo} onNew={() => {}} />;
}
function Task() {
  data = useImplementor();
  const task = data.tasks.find((item) => item.id === 'TASK-2026-00418');
  return <TaskDetailView task={task} people={data.people} now={data.now} sheet={null} onSheet={() => {}} onBack={() => {}} onStatus={(status) => data.setTaskStatus(task.id, status)} />;
}
const show = (element) => render(<SafeAreaProvider initialMetrics={METRICS}>{element}</SafeAreaProvider>);
const box = (title) => screen.getByRole('checkbox', { name: title });

beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); });
afterEach(() => { act(() => data.reset()); jest.useRealTimers(); });

test('a ticked to-do is done at once but leaves its list only after the last tick settles', () => {
  show(<Todos />);
  fireEvent.press(box('Book the training room'));
  expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
  expect(data.todos.find((x) => x.id === 'TODO-2').done).toBe(true);
  expect(box('Book the training room').props.accessibilityState).toMatchObject({ checked: true });

  act(() => { jest.advanceTimersByTime(500); });
  fireEvent.press(box('Review the UAT script'));
  act(() => { jest.advanceTimersByTime(500); });
  // The second tick restarted the wait, so neither row has moved yet.
  expect(box('Book the training room')).toBeTruthy();
  expect(box('Review the UAT script')).toBeTruthy();

  act(() => { jest.advanceTimersByTime(1000); });
  expect(screen.queryByRole('checkbox', { name: 'Book the training room' })).toBeNull();
  expect(screen.queryByRole('checkbox', { name: 'Review the UAT script' })).toBeNull();
  expect(box('Call the clinic about access')).toBeTruthy();
});

test('unticking a settling to-do keeps it open where it was', () => {
  show(<Todos />);
  fireEvent.press(box('Book the training room'));
  fireEvent.press(box('Book the training room'));
  act(() => { jest.advanceTimersByTime(2000); });
  expect(data.todos.find((x) => x.id === 'TODO-2').done).toBe(false);
  expect(box('Book the training room').props.accessibilityState).toMatchObject({ checked: false });
});

test('the last to-do leaving shows the empty state', () => {
  show(<Todos />);
  ['Call the clinic about access', 'Book the training room', 'Review the UAT script', 'Update the AMC price list'].forEach((title) => fireEvent.press(box(title)));
  expect(screen.queryByText('Nothing left to do')).toBeNull();
  act(() => { jest.advanceTimersByTime(1000); });
  expect(screen.getByText('Nothing left to do')).toBeTruthy();
});

test('completing a task buzzes once and reopening does not', () => {
  show(<Task />);
  fireEvent.press(screen.getByLabelText('Complete'));
  expect(hapticsMessage).toHaveBeenCalledTimes(1);
  expect(hapticsMessage).toHaveBeenCalledWith('success');
  expect(screen.getByText('Completed')).toBeTruthy();
  fireEvent.press(screen.getByLabelText('Reopen'));
  expect(hapticsMessage).toHaveBeenCalledTimes(1);
  expect(data.tasks.find((x) => x.id === 'TASK-2026-00418').status).toBe('open');
});
