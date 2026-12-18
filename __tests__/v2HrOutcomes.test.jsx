/**
 * The HR form hooks tell a 2.0 screen what happened through `onSent` and
 * `onFailed`. Without them the 1.x Alerts stay.
 */
import React from 'react';
import { Alert } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockFile = { uri: 'file:///fake.pdf', name: 'fake.pdf' };
const mockPick = async () => mockFile;
jest.mock('react-redux', () => ({ useSelector: () => 'EMP-TEST' }));
jest.mock('../hooks/useAttachmentPicker', () => ({ useAttachmentPicker: () => ({ pickFromCamera: mockPick, pickFromGallery: mockPick, pickDocument: mockPick }) }));
jest.mock('../utils/HapticsMessage', () => ({ hapticsMessage: jest.fn() }));
jest.mock('../services/capabilityPolicy', () => ({ assertCapability: async () => ({}), getCapabilitySnapshot: async () => ({}) }));
jest.mock('../services/api', () => ({
  createLeaveApplication: jest.fn(), getLeaveApplications: async () => ({ message: [] }), getLeaveTypes: async () => ({ message: ['Annual leave'] }), uploadLeaveAttachment: jest.fn(),
  createExpenseClaim: jest.fn(), getExpenseClaims: async () => ({ message: [] }), uploadExpenseAttachment: jest.fn(),
}));
jest.mock('../services/api/loanApplication.service', () => ({ LoanApplicationRequest: jest.fn(), getLoanProducts: async () => [], getLoanApplications: async () => ({ message: [] }) }));
jest.mock('../services/api/complaint.service', () => ({ createComplaint: jest.fn(), uploadComplaintAttachment: jest.fn() }));
jest.mock('../services/api/resignation.service', () => ({ submitResignation: jest.fn() }));

/* eslint-disable import/first */
import useLeaveRequest from '../hooks/useLeaveRequest';
import useExpenseClaims from '../hooks/useExpenseClaims';
import useLoanApplication from '../hooks/useLoanApplication';
import useComplaint from '../hooks/useComplaint';
import useResignation from '../hooks/useResignation';
import { createExpenseClaim, createLeaveApplication } from '../services/api';
import { LoanApplicationRequest } from '../services/api/loanApplication.service';
import { createComplaint } from '../services/api/complaint.service';
import { submitResignation } from '../services/api/resignation.service';
/* eslint-enable import/first */

const SERVER_TEXT = 'frappe.exceptions.ValidationError at https://tenant.example.test';
const refuse = async () => ({ error: SERVER_TEXT });
const setAll = (hook, values) => act(async () => { Object.entries(values).forEach(([setter, value]) => hook.result.current[setter](value)); });

const FORMS = {
  leave: {
    use: useLeaveRequest, request: createLeaveApplication, ok: async () => ({ message: { id: 'LEAVE-TEST' } }), bad: refuse,
    fill: (hook) => setAll(hook, { setLeaveType: 'Annual leave', setReason: 'Test' }), submit: (form) => form.handleSubmit(), kept: (form) => form.reason === 'Test',
  },
  expense: {
    use: useExpenseClaims, request: createExpenseClaim, ok: async () => ({ id: 'EXP-TEST' }), bad: refuse,
    fill: async () => {}, submit: (form) => form.addClaim({ amount: 1 }), kept: (form) => form.resetFormFlag === false,
  },
  loan: {
    use: useLoanApplication, request: LoanApplicationRequest, ok: async () => ({}), bad: async () => { throw new Error(SERVER_TEXT); },
    fill: async (hook) => {
      await setAll(hook, { setProductName: 'Test', setAmount: '100', setRepaymentAmount: '10', selectRepaymentMethod: 'Monthly', setReason: 'Test', pickFile1: undefined });
      await act(async () => { hook.result.current.handlePickDocument(); await jest.advanceTimersByTimeAsync(400); });
    },
    submit: (form) => form.handleSubmit(), kept: (form) => form.reason === 'Test' && form.file1 === mockFile,
  },
  complaint: {
    use: useComplaint, request: createComplaint, ok: async () => ({ message: { message: { name: 'COMP-TEST' } } }), bad: refuse,
    fill: (hook) => setAll(hook, { setMessage: 'Test' }), submit: (form) => form.submitComplaint(), kept: (form) => form.message === 'Test',
  },
  resignation: {
    use: useResignation, request: submitResignation, ok: async () => ({ message: { name: 'RES-TEST' } }), bad: refuse,
    fill: (hook) => setAll(hook, { setReason: 'Test' }), submit: (form) => form.send(), kept: (form) => form.reason === 'Test',
  },
};

const clients = [];
const mount = async (form, callbacks) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  clients.push(client);
  // A new object and new functions on every render, as an inline caller gives.
  const hook = renderHook(() => form.use(callbacks && { ...callbacks }), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await act(async () => {});
  await form.fill(hook);
  return hook;
};
const submit = (form, hook) => act(async () => { form.submit(hook.result.current); await jest.advanceTimersByTimeAsync(50); });

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
  Object.values(FORMS).forEach(({ request }) => request.mockReset());
});
afterEach(() => { clients.splice(0).forEach((client) => client.clear()); jest.restoreAllMocks(); jest.useRealTimers(); });

describe.each(Object.entries(FORMS))('%s', (name, form) => {
  test('success calls onSent once, clears the form and shows no Alert', async () => {
    form.request.mockImplementation(form.ok);
    const onSent = jest.fn();
    const onFailed = jest.fn();
    const hook = await mount(form, { onSent, onFailed });
    await submit(form, hook);
    expect(form.request).toHaveBeenCalledTimes(1);
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(onFailed).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(form.kept(hook.result.current)).toBe(false);
  });

  test('failure calls onFailed without the cause, keeps the form and shows no Alert', async () => {
    form.request.mockImplementation(form.bad);
    const onSent = jest.fn();
    const onFailed = jest.fn();
    const hook = await mount(form, { onSent, onFailed });
    await submit(form, hook);
    expect(onFailed.mock.calls).toEqual([[]]);
    expect(onSent).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(form.kept(hook.result.current)).toBe(true);
  });

  test('without callbacks the Alerts are still there', async () => {
    form.request.mockImplementationOnce(form.ok);
    const sent = await mount(form);
    await submit(form, sent);
    expect(Alert.alert.mock.calls.map(([title]) => title)).toEqual(['Success']);

    Alert.alert.mockClear();
    form.request.mockImplementation(form.bad);
    const failed = await mount(form);
    await submit(form, failed);
    expect(Alert.alert.mock.calls.map(([title]) => title)).toEqual(['Error']);
  });

  test('an answer after the screen was left does not throw', async () => {
    form.request.mockImplementation(form.ok);
    const onSent = jest.fn();
    const hook = await mount(form, { onSent });
    act(() => { form.submit(hook.result.current); hook.unmount(); });
    await act(async () => { await jest.advanceTimersByTimeAsync(50); });
    expect(onSent).toHaveBeenCalledTimes(1);
  });
});

test('resignation: two quick calls send one request, and an empty reason sends none', async () => {
  submitResignation.mockImplementation(FORMS.resignation.ok);
  const onSent = jest.fn();
  const hook = await mount(FORMS.resignation, { onSent });
  await act(async () => { hook.result.current.send(); hook.result.current.send(); await jest.advanceTimersByTimeAsync(50); });
  expect(submitResignation).toHaveBeenCalledTimes(1);
  expect(onSent).toHaveBeenCalledTimes(1);

  await act(async () => { hook.result.current.send(); });
  expect(submitResignation).toHaveBeenCalledTimes(1);
  expect(Alert.alert.mock.calls[0][0]).toBe('Validation');
});
