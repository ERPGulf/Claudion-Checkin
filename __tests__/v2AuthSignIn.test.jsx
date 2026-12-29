/** 2.0 sign-in screens over the real hooks and SDK, with synthetic answers. */
import React from 'react';
import { Linking, StyleSheet } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthError, createAuthClient } from '@erpgulf/auth-sdk';
import { lookupServer, ServerLookupError } from '@erpgulf/server-lookup';
import MobileLoginScreen from '../v2/modules/auth/MobileLoginScreen';
import WelcomeScreen from '../v2/modules/auth/WelcomeScreen';
import CodeView, { maskNumber } from '../v2/modules/auth/CodeView';
import { isServerAddress } from '../v2/modules/auth/company';
import LoginScreen from '../v2/modules/auth/LoginScreen';
import { Button } from '../v2/ui';
import { LIGHT } from '../v2/theme';
import { checkMobileCompany, getMobileAuthClient, completeMobileSignIn } from '../services/api/mobileAuth.service';

const mockNavigation = { navigate: jest.fn(), goBack: jest.fn(), popTo: jest.fn(), canGoBack: () => true, addListener: () => () => {} };
let mockParams;
const mockState = { userAuth: { isLoggedIn: false }, user: { fullname: '', userDetails: {} } };
jest.mock('react-redux', () => ({ useDispatch: () => jest.fn(), useStore: () => ({ getState: () => mockState }), useSelector: (pick) => pick(mockState) }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
  useRoute: () => ({ params: mockParams }),
  usePreventRemove: () => {},
  useFocusEffect: (effect) => require('react').useEffect(effect, [effect]),
}));
jest.mock('../services/api/mobileAuth.service', () => ({ checkMobileCompany: jest.fn(), getMobileAuthClient: jest.fn(), completeMobileSignIn: jest.fn() }));
jest.mock('../utils/mobileAuthCrypto', () => ({ isMobileAuthAvailable: () => true }));
jest.mock('@erpgulf/server-lookup', () => ({ ...jest.requireActual('@erpgulf/server-lookup'), lookupServer: jest.fn() }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

jest.mock('react-native-toast-message/lib/src/Toast', () => ({ Toast: { show: jest.fn() } }));
jest.mock('../utils/HapticsMessage', () => ({ hapticsMessage: jest.fn() }));
jest.mock('../utils/mobileAuthDebug', () => ({ logMobileAuthDebug: () => {} }));

const BACKEND = 'https://rimal.example.test';
const MOBILE = '+966 55 123 4417';
const TOKEN = { access_token: 'synthetic-access', refresh_token: 'synthetic-refresh', expires_in: 3600, token_type: 'Bearer', scope: 'all openid' };
let client;
const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');

const connect = ({ password = 'No', otp = 'Mandatory', signedUp = true } = {}) => {
  client = createAuthClient({ baseUrl: BACKEND, transport: { request: jest.fn(async ({ url }) => {
    if (url.endsWith('master_token')) return { status: 200, body: { data: TOKEN } };
    if (url.endsWith('get_employee_login_policy')) {
      const policy = { password_policy: password, otp_policy: otp };
      return { status: 200, body: { status: 'success', employee_id: 'HR-EMP-TEST', sign_up_policy: { ...policy, otp_policy: 'Mandatory' }, sign_in_policy: policy, cold_boot_policy: policy, employee_has_existing_password: password !== 'No' && signedUp, employee_has_signed_up: signedUp } };
    }
    return { status: 200, body: { status: 'success', message: 'Sent', otp_expires_in: 600 } };
  }) } });
  jest.spyOn(client, 'begin');
  jest.spyOn(client, 'sendOtp');
  getMobileAuthClient.mockReturnValue(client);
};

const open = async (params) => {
  mockParams = params;
  const screen = render(<MobileLoginScreen />);
  await act(async () => {});
  return screen;
};
const press = (screen, label) => act(async () => { fireEvent.press(screen.getByLabelText(label)); });
const sendNumber = async (screen) => {
  fireEvent.changeText(screen.getByLabelText('Mobile number'), MOBILE);
  await press(screen, 'Continue');
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: require('node:crypto').webcrypto });
  completeMobileSignIn.mockResolvedValue({});
  checkMobileCompany.mockResolvedValue('');
  lookupServer.mockResolvedValue({ backendUrl: BACKEND });
  connect();
});
afterAll(() => { if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto); });

const typeCompany = (screen, text) => fireEvent.changeText(screen.getByLabelText('Company code or server address'), text);
const welcome = async () => {
  const screen = render(<WelcomeScreen />);
  await act(async () => {});
  return screen;
};

test('the welcome screen checks the company, then opens the number step with its name', async () => {
  checkMobileCompany.mockResolvedValue('Rimal Facilities Co.');
  const screen = await welcome();
  await press(screen, 'Continue');
  expect(screen.getByText('Enter your company code or server address.')).toBeTruthy();
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
  typeCompany(screen, ' RIMAL ');
  await press(screen, 'Continue');
  expect(checkMobileCompany).toHaveBeenCalledWith(BACKEND);
  expect(mockNavigation.navigate).toHaveBeenCalledWith('mobile login', { company: 'Rimal Facilities Co.', companyUrl: BACKEND });
});

test('a server without a name leaves what was typed', async () => {
  const screen = await welcome();
  typeCompany(screen, ' RIMAL ');
  await press(screen, 'Continue');
  expect(mockNavigation.navigate).toHaveBeenCalledWith('mobile login', { company: 'RIMAL', companyUrl: BACKEND });
});

test('a wrong company is said on the welcome screen, before any number, and can be corrected', async () => {
  lookupServer.mockRejectedValueOnce(new ServerLookupError('notFound'));
  const screen = await welcome();
  typeCompany(screen, 'RIMALL');
  await press(screen, 'Continue');
  expect(screen.getByText('We can’t find that company. Check the code or ask your HR team.')).toBeTruthy();
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
  typeCompany(screen, 'RIMAL');
  expect(screen.queryByText(/We can’t find that company/)).toBeNull();
  await press(screen, 'Continue');
  expect(lookupServer.mock.calls.map(([code]) => code)).toEqual(['RIMALL', 'RIMAL']);
  expect(mockNavigation.navigate).toHaveBeenCalledTimes(1);
});

test('an address that is not a company server is refused there too', async () => {
  checkMobileCompany.mockRejectedValueOnce(new AuthError('MASTER_TOKEN_FAILED', 'not-for-people', { httpStatus: 404 }));
  const screen = await welcome();
  typeCompany(screen, 'rimal.example.test/app');
  await press(screen, 'Continue');
  expect(checkMobileCompany).toHaveBeenCalledWith(BACKEND);
  expect(screen.getByText(/We couldn't connect to that server/)).toBeTruthy();
  expect(mockNavigation.navigate).not.toHaveBeenCalled();
});

test('one field tells a code from an address', () => {
  expect(['RIMAL', 'rimal-2'].some(isServerAddress)).toBe(false);
  expect(['erp.rimal.com', 'https://erp.rimal.com/app'].every(isServerAddress)).toBe(true);
});

test('a checked company is not looked up again', async () => {
  const screen = await open({ company: 'Rimal Facilities Co.', companyUrl: BACKEND });
  expect(screen.getByText(/Use the number registered with .*Rimal Facilities Co/)).toBeTruthy();
  await sendNumber(screen);
  expect(lookupServer).not.toHaveBeenCalled();
  expect(getMobileAuthClient).toHaveBeenCalledWith(BACKEND);
  expect(screen.getByText(/We sent it by WhatsApp to .*\+966 55 \*\*\* 4417/)).toBeTruthy();
});

test('an unknown number is said on the number step, with the company kept', async () => {
  const screen = await open({ company: 'RIMAL', companyUrl: BACKEND });
  client.begin.mockRejectedValueOnce(new AuthError('SERVER_ERROR', 'not-for-people', { httpStatus: 404 }));
  await sendNumber(screen);
  expect(screen.getByText(/We can't find that mobile number/)).toBeTruthy();
  expect(screen.getByLabelText('Mobile number').props.value).toBe(MOBILE);
});

test('a newly checked company replaces the remembered one once it answers', async () => {
  await AsyncStorage.setItem('backendUrl', 'https://old.example.test');
  const screen = await open({ company: 'RIMAL', companyUrl: BACKEND });
  await sendNumber(screen);
  expect(getMobileAuthClient).toHaveBeenCalledWith(BACKEND);
  expect(await AsyncStorage.getItem('backendUrl')).toBe(BACKEND);
});

test('a remembered company opens on the number, and can be changed', async () => {
  await AsyncStorage.setItem('backendUrl', BACKEND);
  const screen = await open();
  expect(screen.getByText('What’s your mobile number?')).toBeTruthy();
  await press(screen, 'Use another company');
  expect(screen.getByText('Sign in to your company')).toBeTruthy();
  expect(await AsyncStorage.getItem('backendUrl')).toBeNull();
  checkMobileCompany.mockResolvedValue('Rimal Facilities Co.');
  typeCompany(screen, 'RIMAL');
  await press(screen, 'Continue');
  expect(screen.getByText(/Use the number registered with .*Rimal Facilities Co/)).toBeTruthy();
});

test('Change number goes back without losing the number or sending a second code for it', async () => {
  const screen = await open({ company: 'RIMAL', companyUrl: BACKEND });
  await sendNumber(screen);
  await press(screen, 'Change number');
  expect(screen.getByLabelText('Mobile number').props.value).toBe(MOBILE);
  await press(screen, 'Continue');
  expect(client.sendOtp).toHaveBeenCalledTimes(1);
  await press(screen, 'Change number');
  fireEvent.changeText(screen.getByLabelText('Mobile number'), '+966 55 123 4418');
  await press(screen, 'Continue');
  expect(client.sendOtp).toHaveBeenCalledTimes(2);
});

test('Open WhatsApp says so when the phone cannot open it', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValueOnce(true).mockRejectedValueOnce(new Error('no app'));
  const screen = await open({ company: 'RIMAL', companyUrl: BACKEND });
  await sendNumber(screen);
  await press(screen, 'Open WhatsApp');
  expect(openURL).toHaveBeenCalledWith(expect.stringMatching(/^whatsapp:/));
  expect(screen.queryByText(/WhatsApp did not open/)).toBeNull();
  await press(screen, 'Open WhatsApp');
  expect(screen.getByText(/WhatsApp did not open/)).toBeTruthy();
  expect(screen.queryByLabelText('Open WhatsApp')).toBeNull();
  openURL.mockRestore();
});

test.each([
  ['the first time on this phone', [], 'Hello, Sara'],
  ['after another person', [['employee_id', 'QA-OTHER']], 'Hello, Sara'],
  ['after signing in here before', [['employee_id', 'QA-001']], 'Welcome back, Sara'],
])('the password screen greets %s', async (_, stored, greeting) => {
  mockState.user.fullname = 'Sara Synthetic';
  await AsyncStorage.multiSet([['employee_code', 'QA-001'], ...stored]);
  const screen = render(<LoginScreen />);
  await act(async () => {});
  expect(screen.getByText(greeting)).toBeTruthy();
  mockState.user.fullname = '';
});

test('a button keeps its colour while it works, and cannot be pressed', () => {
  const screen = render(<><Button label="Working" loading onPress={() => {}} /><Button label="Off" disabled onPress={() => {}} /></>);
  const colour = (label) => StyleSheet.flatten(screen.getByLabelText(label).props.style).backgroundColor;
  expect(colour('Working')).toBe(LIGHT.action);
  expect(colour('Off')).toBe(LIGHT.sunken);
  expect(screen.getByLabelText('Working').props.accessibilityState).toEqual({ disabled: true, busy: true });
});

test('the sixth digit submits once', async () => {
  await AsyncStorage.setItem('backendUrl', BACKEND);
  const screen = await open();
  await sendNumber(screen);
  expect(client.sendOtp).toHaveBeenCalledTimes(1);
  await act(async () => { fireEvent.changeText(screen.getByLabelText('Enter the 6-digit code'), '31415'); });
  expect(completeMobileSignIn).not.toHaveBeenCalled();
  await act(async () => { fireEvent.changeText(screen.getByLabelText('Enter the 6-digit code'), '314159'); });
  expect(completeMobileSignIn).toHaveBeenCalledTimes(1);
  expect(completeMobileSignIn.mock.calls[0][0].credentials).toEqual({ otp: '314159' });
});

// The step's Appear is an ancestor that starts below full opacity.
const settles = (node) => {
  for (let n = node.parent; n; n = n.parent) if (StyleSheet.flatten(n.props.style)?.opacity < 1) return true;
  return false;
};

test('the first step comes with the push, later steps settle in', async () => {
  await AsyncStorage.setItem('backendUrl', BACKEND);
  const screen = await open();
  expect(settles(screen.getByText('What’s your mobile number?'))).toBe(false);
  await sendNumber(screen);
  expect(settles(screen.getByText('Enter the 6-digit code'))).toBe(true);
});

test('a full code that was already there waits for the button', async () => {
  const onSubmit = jest.fn();
  const screen = render(<CodeView number={MOBILE} value="314159" onChange={() => {}} seconds={0} onSubmit={onSubmit} />);
  expect(onSubmit).not.toHaveBeenCalled();
  await press(screen, 'Continue');
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

test('a password account gets the password step and no code', async () => {
  connect({ password: 'Mandatory', otp: 'No' });
  await AsyncStorage.setItem('backendUrl', BACKEND);
  const screen = await open();
  await sendNumber(screen);
  expect(client.sendOtp).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('Password'), 'synthetic-password');
  await press(screen, 'Sign in');
  expect(completeMobileSignIn.mock.calls[0][0].credentials).toEqual({ password: 'synthetic-password' });
});

test('a new password needs the code, 8 characters and a match', async () => {
  connect({ password: 'Mandatory', otp: 'No', signedUp: false });
  await AsyncStorage.setItem('backendUrl', BACKEND);
  const screen = await open();
  await sendNumber(screen);
  await act(async () => { fireEvent.changeText(screen.getByLabelText('Enter the 6-digit code'), '314159'); });
  fireEvent.changeText(screen.getByLabelText('New password'), 'long enough');
  expect(screen.getByLabelText('Save and continue').props.accessibilityState.disabled).toBe(true);
  expect(screen.queryByText('Skip for now')).toBeNull();
  fireEvent.changeText(screen.getByLabelText('Type it again'), 'long enough');
  await press(screen, 'Save and continue');
  expect(completeMobileSignIn.mock.calls[0][0].credentials).toEqual({ password: 'long enough', otp: '314159' });
});

test('a phone with a company QR can go back to the password', async () => {
  await AsyncStorage.multiSet([['baseUrl', BACKEND], ['api_key', 'synthetic'], ['app_key', 'synthetic'], ['backendUrl', BACKEND]]);
  const screen = await open();
  await sendNumber(screen);
  await press(screen, 'Use a password instead');
  expect(mockNavigation.popTo).toHaveBeenCalledWith('login');
});

test('the number is masked, short ones are not', () => {
  expect(maskNumber('+966551234417')).toBe('+96655 *** 4417');
  expect(maskNumber('5550001')).toBe('5550001');
});
