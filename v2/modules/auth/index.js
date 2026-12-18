import LoginScreen from './LoginScreen';
import MobileLoginScreen from './MobileLoginScreen';
import ScanScreen from './ScanScreen';
import WelcomeScreen from './WelcomeScreen';

/** The signed-out routes. `v2/navigation/AuthNavigator.jsx` picks the first one. */
export const routes = [
  { name: 'welcome', component: WelcomeScreen },
  { name: 'Qrscan', component: ScanScreen },
  { name: 'login', component: LoginScreen },
  { name: 'mobile login', component: MobileLoginScreen },
];
export const tabs = [];
