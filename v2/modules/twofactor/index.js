import RequestScreen from './RequestScreen';
import { AddAccount, NewPhone, SignInHistory, TrustedDevices, TwoFactorAccount } from './Screens';

/**
 * Root stack routes of this module. The main screen is `Space` (no bottom tabs in
 * the design). See docs/claudion-2/GUIDE.md.
 */
export { default as Space } from './Space';
export const routes = [
  { name: 'Sign-in request', component: RequestScreen },
  { name: 'Add account', component: AddAccount },
  { name: 'Two-factor account', component: TwoFactorAccount },
  { name: 'Trusted devices', component: TrustedDevices },
  { name: 'Sign-in history', component: SignInHistory },
  { name: 'New phone', component: NewPhone },
];
