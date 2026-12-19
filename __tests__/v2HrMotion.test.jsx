/**
 * The HR forms' motion never stands between a press and the request, and the
 * parts that ease in still render their content.
 */
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

/* eslint-disable import/first */
import { LoanFormView } from '../v2/modules/hr/LoanFormView';
/* eslint-enable import/first */

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const noop = () => {};
const loan = (props) => (
  <SafeAreaProvider initialMetrics={METRICS}>
    <LoanFormView product="" products={[]} amount="" monthly="" reason="" onBack={noop} onSubmit={noop} {...props} />
  </SafeAreaProvider>
);

test('send acts on the press, stays blocked while sending, and a failed retry keeps its message', () => {
  const onSubmit = jest.fn();
  const screen = render(loan({ onSubmit, problem: 'offline' }));
  fireEvent.press(screen.getByLabelText('Send again'));
  expect(onSubmit).toHaveBeenCalledTimes(1);

  screen.rerender(loan({ onSubmit, problem: 'offline', sending: true }));
  fireEvent.press(screen.getByLabelText('Send again'));
  expect(onSubmit).toHaveBeenCalledTimes(1);

  screen.rerender(loan({ onSubmit, problem: 'offline', sending: false }));
  expect(screen.getByText('Nothing is lost. Check your connection, then send it again.')).toBeTruthy();
});

test('a chosen file fills its slot and brings the second slot; the label is shown once', () => {
  const screen = render(loan({}));
  expect(screen.queryByText('Add another file')).toBeNull();
  screen.rerender(loan({ file1: { uri: 'file:///fake.pdf', name: 'fake.pdf' } }));
  expect(screen.getByText('fake.pdf')).toBeTruthy();
  expect(screen.getByText('Add another file')).toBeTruthy();
  expect(screen.getAllByText('Attachments')).toHaveLength(1);
});
