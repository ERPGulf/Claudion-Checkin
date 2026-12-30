import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchUploadJson, UPLOAD_TIMEOUT_MS, UPLOAD_UNCONFIRMED_MESSAGE } from '../services/api/uploadTransport';
import { uploadLeaveAttachment } from '../services/api/leave.service';
import { uploadExpenseAttachment } from '../services/api/expense.service';
import { uploadComplaintAttachment } from '../services/api/complaint.service';
import { uploadAttendanceAttachment } from '../services/api/attendance.service';
import { userFileUpload } from '../services/api/upload.service';
import apiClient from '../services/api/apiClient';

jest.mock('../services/api/apiClient', () => ({ __esModule: true, default: {} }));
jest.mock('../services/api/authHelper', () => ({
  getAuthContext: async () => ({ baseUrl: 'https://uploads.example.test', token: 'synthetic-upload-token' }),
  buildHeaders: jest.fn(),
}));
jest.mock('../services/capabilityPolicy', () => ({ assertCapability: jest.fn(async () => ({})), assertCapabilityCurrent: jest.fn() }));

const originalFetch = global.fetch;
const reply = { status: 200, data: '{"message":{"name":"SYNTHETIC-FILE"}}' };
const file = { uri: 'file:///synthetic.pdf', name: 'synthetic.pdf', type: 'application/pdf' };
const body = { message: { name: 'SYNTHETIC-FILE' } };
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

beforeEach(async () => {
  jest.useFakeTimers();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await AsyncStorage.multiSet([['baseUrl', 'https://uploads.example.test'], ['access_token', 'synthetic-upload-token']]);
  jest.spyOn(axios, 'request');
  // expo/fetch, the SDK 57 global, cannot send React Native file parts.
  global.fetch = jest.fn(() => { throw new Error('Unsupported FormDataPart implementation'); });
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

it('bounds a stalled request even if the transport ignores abort, without another attempt', async () => {
  const waiting = deferred();
  axios.request.mockReturnValue(waiting.promise);
  const operation = fetchUploadJson('https://uploads.example.test/upload', { method: 'POST' });
  const failure = operation.catch(error => error);
  await jest.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS);
  expect(await failure).toMatchObject({ code: 'UPLOAD_CONFIRMATION_TIMEOUT', outcomeUnconfirmed: true });
  expect(axios.request.mock.calls[0][0].signal.aborted).toBe(true);
  expect(axios.request).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
  waiting.reject(new Error('synthetic late transport failure'));
  await Promise.resolve();
});

it('clears its deadline after success and preserves the response/body', async () => {
  axios.request.mockResolvedValue(reply);
  const payload = new FormData();
  expect(await fetchUploadJson('/upload', { method: 'POST', body: payload })).toEqual({ response: { ok: true, status: 200 }, result: body });
  expect(axios.request.mock.calls[0][0].data).toBe(payload);
  expect(axios.request.mock.calls[0][0].signal.aborted).toBe(false);
  expect(jest.getTimerCount()).toBe(0);
});

it('clears its deadline after a transport rejection without retrying', async () => {
  const error = new Error('synthetic transport failure');
  axios.request.mockRejectedValue(error);
  await expect(fetchUploadJson('/upload', {})).rejects.toBe(error);
  expect(axios.request).toHaveBeenCalledTimes(1);
  expect(jest.getTimerCount()).toBe(0);
});

it('preserves the caller-specific malformed JSON contract', async () => {
  axios.request.mockResolvedValue({ status: 200, data: '<html>synthetic</html>' });
  await expect(fetchUploadJson('/upload', {}, { invalidJsonMessage: 'Invalid server response' }))
    .rejects.toThrow('Invalid server response');
  expect(jest.getTimerCount()).toBe(0);
});

it('reports a server refusal as not ok instead of throwing', async () => {
  axios.request.mockResolvedValue({ status: 500, data: '{"message":"synthetic refusal"}' });
  expect(await fetchUploadJson('/upload', { method: 'POST' }))
    .toEqual({ response: { ok: false, status: 500 }, result: { message: 'synthetic refusal' } });
  expect(axios.request.mock.calls[0][0].validateStatus(500)).toBe(true);
});

const uploads = [
  ['leave', uploadLeaveAttachment, { message: body }],
  ['expense', uploadExpenseAttachment, { message: body }],
  ['complaint', uploadComplaintAttachment, body],
  ['attendance request', uploadAttendanceAttachment, { success: true, data: body }],
];

it.each(uploads)('preserves successful %s upload shape and uses a single multipart request', async (_name, upload, result) => {
  axios.request.mockResolvedValue(reply);
  expect(await upload(file, 'SYNTHETIC-DOC')).toEqual(result);
  expect(axios.request).toHaveBeenCalledTimes(1);
  expect(global.fetch).not.toHaveBeenCalled();
  expect(axios.request.mock.calls[0][0]).toMatchObject({ method: 'POST', headers: { Authorization: 'Bearer synthetic-upload-token' } });
  expect(jest.getTimerCount()).toBe(0);
});

it.each(uploads)('settles a stalled %s upload while preserving its error-return/throw convention', async (_name, upload) => {
  axios.request.mockImplementation(() => new Promise(() => {}));
  const operation = upload(file, 'SYNTHETIC-DOC').then(value => ({ value }), error => ({ error }));
  await jest.advanceTimersByTimeAsync(UPLOAD_TIMEOUT_MS);
  const outcome = await operation;
  expect(outcome.error?.message ?? outcome.value?.error).toBe(UPLOAD_UNCONFIRMED_MESSAGE);
  if (upload === uploadComplaintAttachment) expect(outcome.error.code).toBe('UPLOAD_CONFIRMATION_TIMEOUT');
  else expect(outcome.error).toBeUndefined();
  expect(axios.request).toHaveBeenCalledTimes(1);
  expect(axios.request.mock.calls[0][0].signal.aborted).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
});

it.each([
  ['leave', uploadLeaveAttachment, ['1']],
  ['complaint', uploadComplaintAttachment, ['1']],
  ['attendance request', uploadAttendanceAttachment, ['1']],
  ['check-in photo', userFileUpload, ['1']],
  // The app opens receipts by plain link, which a private file would refuse.
  ['expense', uploadExpenseAttachment, []],
])('%s files ask the server for the right privacy', async (_name, upload, expected) => {
  axios.request.mockResolvedValue(reply);
  apiClient.post = jest.fn().mockResolvedValue({ data: body });
  const append = jest.spyOn(FormData.prototype, 'append');
  await upload(file, 'SYNTHETIC-DOC');
  expect(append.mock.calls.filter(([field]) => field === 'is_private').map(([, value]) => value)).toEqual(expected);
});

it.each([
  ['leave', uploadLeaveAttachment], ['complaint', uploadComplaintAttachment],
  ['attendance request', uploadAttendanceAttachment], ['check-in photo', userFileUpload],
])('%s uploads accept the link of a private file', async (_name, upload) => {
  const message = ['/private/files/synthetic.jpg'];
  axios.request.mockResolvedValue({ status: 200, data: JSON.stringify({ message }) });
  apiClient.post = jest.fn().mockResolvedValue({ data: { message } });
  const answer = await upload(file, 'SYNTHETIC-DOC');
  expect(answer.error).toBeUndefined();
  expect(JSON.stringify(answer)).toContain(message[0]);
});
