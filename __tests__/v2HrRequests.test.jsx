import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: false }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null, MaterialCommunityIcons: () => null }));
// PAGES loads every simple page; only the ones tested here are real.
jest.mock('../v2/modules/attendance/Camera', () => () => null);
jest.mock('../v2/modules/simple/Home', () => () => null);
jest.mock('../v2/modules/simple/Leave', () => () => null);
jest.mock('../v2/modules/profile/Profile', () => () => null);
jest.mock('@react-navigation/native', () => ({ ...jest.requireActual('@react-navigation/native'), useNavigation: () => ({ setOptions: jest.fn() }), useIsFocused: () => true }));
jest.mock('../hooks/useAttachmentPicker', () => jest.fn());
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('react-native-toast-message', () => ({ __esModule: true, default: { show: jest.fn() } }));
let mockState;
jest.mock('react-redux', () => ({ ...jest.requireActual('react-redux'), useSelector: (selector) => selector(mockState), useDispatch: () => jest.fn() }));
jest.mock('../services/api', () => ({ ...jest.requireActual('../services/api'), getLeaveApplications: jest.fn(), getExpenseClaims: jest.fn() }));
jest.mock('../services/api/loanApplication.service', () => ({ ...jest.requireActual('../services/api/loanApplication.service'), getLoanApplications: jest.fn() }));
jest.mock('../services/api/records.service', () => ({ getShortcut1: jest.fn(), getShortcut2: jest.fn(), getShortcut3: jest.fn() }));

/* eslint-disable import/first */
import { getExpenseClaims, getLeaveApplications } from '../services/api';
import { getLoanApplications } from '../services/api/loanApplication.service';
import { getShortcut1, getShortcut2, getShortcut3 } from '../services/api/records.service';
import { buildSettingsScope, normalizeFeatureSettings } from '../utils/featureSettings';
import { translate } from '../v2/strings';
import { PAGES } from '../v2/modules/simple';
import { routes, tabs } from '../v2/modules/hr';
import Documents from '../v2/modules/hr/Documents';
import { describeDocument } from '../v2/modules/hr/documents';
import Overview from '../v2/modules/hr/Overview';
import { describe as describeRequest, describeDetail, findRequest, money } from '../v2/modules/hr/requests';
import { longMonths, toAmount } from '../v2/modules/hr/words';
/* eslint-enable import/first */

const t = (key, options) => translate(key, options, 'en');
const ar = (key, options) => translate(key, options, 'ar');
const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const navigation = { navigate: jest.fn(), goBack: jest.fn() };

const signIn = (settings = {}) => {
  const scope = buildSettingsScope({ baseUrl: 'https://demo.example', employeeCode: 'HR-EMP-00001' });
  mockState = {
    user: { employeeCode: 'HR-EMP-00001', userDetails: { employeeCode: 'HR-EMP-00001' }, baseUrl: 'https://demo.example' },
    featureSettings: { scope, byScope: { [scope]: { settings: normalizeFeatureSettings(settings) } }, settings: normalizeFeatureSettings(settings) },
  };
};
const show = async (Component) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const screen = render(<SafeAreaProvider initialMetrics={METRICS}><QueryClientProvider client={client}><Component navigation={navigation} route={{}} /></QueryClientProvider></SafeAreaProvider>);
  await act(async () => {});
  await act(async () => {});
  return screen;
};

beforeEach(() => {
  jest.clearAllMocks();
  signIn();
  getLeaveApplications.mockResolvedValue({ message: [] });
  getExpenseClaims.mockResolvedValue({ message: [] });
  getLoanApplications.mockResolvedValue({ message: [] });
});

describe('a release without sample data', () => {
  it('has no notices and no payslips', () => {
    expect(tabs.map(({ name }) => name)).toEqual(['HR overview', 'HR requests', 'HR documents']);
    const names = routes.map(({ name }) => name);
    ['HR notice', 'Payslips', 'Payslip'].forEach((name) => expect(names).not.toContain(name));
    [...routes, ...tabs].forEach(({ component }) => expect(component).toBeTruthy());
  });

  it('shows no invented balance, payslip or request', async () => {
    const screen = await show(Overview);
    expect(screen.getByText('My QR code')).toBeTruthy();
    ['Leave balance', 'Payslips', 'Annual leave'].forEach((text) => expect(screen.queryByText(text)).toBeNull());
    expect(await screen.findByText('Nothing is waiting for an answer.')).toBeTruthy();
  });

  it('keeps the loaded requests when one list fails, and offers a retry', async () => {
    getLeaveApplications.mockResolvedValue({ message: [{ name: 'LAP-1', leave_type: 'Annual leave', from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, posting_date: '2026-12-13', status: 'Open' }] });
    getLoanApplications.mockRejectedValue(new Error('500 from https://demo.example'));
    const screen = await show(Overview);
    expect(await screen.findByText('Annual leave')).toBeTruthy();
    expect(screen.getByText('Some requests didn’t load')).toBeTruthy();
    expect(screen.queryByText(/example|500/)).toBeNull();
  });
});

describe('requests', () => {
  it('reads the answer and never calls an unknown word closed', () => {
    const state = (status) => describeRequest('leave', { name: 'A', leave_type: 'Annual leave', status }, t, 'en').state;
    expect(state('Open')).toMatchObject({ open: true, label: 'Pending' });
    expect(state('Approved')).toMatchObject({ tone: 'ok', label: 'Approved' });
    expect(state('Approved').open).toBeFalsy();
    expect(state('Rejected').open).toBeFalsy();
    expect(state('On hold')).toMatchObject({ open: true, label: 'On hold' });
  });

  it('shows a currency only when the server sent one', () => {
    expect(money(320, undefined, t)).toBe('320');
    expect(money(11240, 'SAR', t)).toBe('SAR 11,240');
    expect(money(11240, 'SAR', ar)).toBe('11,240 ريالًا');
    expect(money(86.5, 'AED', t)).toBe('AED 86.50');
    expect(money('', 'SAR', t)).toBe('');
  });

  it('finds a request by its record name and keeps claim lines apart', () => {
    const line = (amount) => describeRequest('expense', { id: 'EXP-1', expense_date: '2026-12-02', expense_type: 'Taxi', amount, status: 'Draft' }, t, 'en');
    const rows = [line(10), line(20)];
    expect(rows[0].id).not.toBe(rows[1].id);
    expect(findRequest(rows, rows[1].id)).toBe(rows[1]);
    expect(findRequest(rows, 'expense:EXP-1')).toBe(rows[0]);
    expect(findRequest(rows, 'expense:EXP-10')).toBeUndefined();
  });

  it('opens only files a browser can read', () => {
    const file = (file_url) => describeDetail(describeRequest('loan', { name: 'L', status: 'Open', file_url }, t, 'en'), t, 'en', 'https://demo.example').file;
    expect(file('/files/id.pdf').url).toContain('/files/id.pdf');
    expect(file('/private/files/id.pdf').url).toBeNull();
  });
});

it('turns typed amounts and short months into what is needed', () => {
  expect(toAmount('12,000.50')).toBe('12000.50');
  expect(toAmount('١٢٫٥')).toBe('12.5');
  expect(longMonths('Mon 21 – Thu 24 Dec')).toBe('Mon 21 – Thu 24 December');
});

describe('documents', () => {
  const now = new Date(2026, 11, 15, 18, 30);
  const state = (data) => describeDocument(data, 'Passport', t, 'en', now)?.state;

  it('reads the state from the expiry date', () => {
    expect(state({ valid_upto: '2027-01-08' })).toMatchObject({ label: 'Renew soon', days: 24 });
    expect(state({ expiry_date: '2027-09-14' })).toMatchObject({ label: 'Valid' });
    expect(state({ expiry_date: '2026-11-30' })).toMatchObject({ label: 'Expired', tone: 'alert' });
    // Good until the end of the day.
    expect(state({ expiry_date: '2026-12-15' })).toMatchObject({ label: 'Renew soon', days: 0 });
  });

  it('prefers the countdown of the server, and a refusal over a far date', () => {
    expect(state({ remaining_days: 0, expiry_date: '2027-09-14' })).toMatchObject({ label: 'Expired' });
    expect(state({ status: 'Cancelled', expiry_date: '2027-09-14' })).toMatchObject({ label: 'Cancelled', tone: 'alert' });
    expect(state({ passport_number: 'X0000000' })).toBeNull();
  });

  it('keeps every filled field in order, and is null without any', () => {
    const { rows } = describeDocument({ passport_number: 'X0000000', blood_group: '', place_of_issue: 'Riyadh', card_colour: 'Blue' }, 'Passport', t, 'en', now);
    expect(rows.map(({ label, value }) => [label, value])).toEqual([['Number', 'X0000000'], ['Issued in', 'Riyadh'], ['Card colour', 'Blue']]);
    expect(describeDocument({ passport_number: null, valid_upto: '' }, 'Passport', t, 'en', now)).toBeNull();
  });

  it('lists only documents with data and opens the right one', async () => {
    getShortcut1.mockResolvedValue({ shortcut: 'Passport', data: { passport_number: null } });
    getShortcut2.mockResolvedValue({ shortcut: 'Health card', data: { card_number: 'H-000' } });
    getShortcut3.mockResolvedValue({ shortcut: undefined, data: {} });
    const screen = await show(Documents);
    expect(screen.queryByText('Passport')).toBeNull();
    fireEvent.press(await screen.findByText('Health card'));
    expect(navigation.navigate).toHaveBeenCalledWith('HR document', { slot: 2, title: 'Health card' });
  });
});

describe('simple: what became of a request', () => {
  const leave = (status, more) => ({ name: 'LAP-1', leave_type: 'Annual leave', from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, posting_date: '2026-12-13', status, ...more });
  const Detail = PAGES['HR request detail'];
  const Asked = (props) => <Detail {...props} route={{ params: { id: 'leave:LAP-1' } }} />;

  it.each([['Open', 'Pending'], ['Approved', 'Approved'], ['Rejected', 'Rejected']])('%s: the answer first, then what was asked', async (status, word) => {
    getLeaveApplications.mockResolvedValue({ message: [leave(status)] });
    const screen = await show(Asked);
    await screen.findByText(word);
    ['Sent 13 Dec', 'Annual leave', '4 days', '21–24 Dec'].forEach((text) => screen.getByText(text));
    expect(Boolean(screen.queryByText('Ask HR why.'))).toBe(status === 'Rejected');
    // Nothing was written and nothing was added, so there is nothing to say about it.
    expect(screen.queryByText('None')).toBeNull();
    expect(screen.queryByText('Open the file')).toBeNull();
  });

  it('a failed load is not "not in your list"', async () => {
    getLeaveApplications.mockRejectedValue(new Error('secret'));
    const screen = await show(Asked);
    fireEvent.press(await screen.findByLabelText('Try again'));
    expect(screen.queryByText('This request isn’t in your list')).toBeNull();
  });
});
