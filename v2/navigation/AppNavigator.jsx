import React, { useCallback } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AttendanceCamera, AttendanceHistory, AttendanceRequest, AutoAttendanceScreen, Complaints, ExpenseClaim, LeaveRequest, LoanApplication, MyQrCode, Notifications, Profile, Resignation, SelectQuickAccess, Shortcut1, Shortcut2, Shortcut3 } from '../../screens';
import useAppDesign from '../../settings/appDesign';
import { fetchTopicsFromServer } from '../../services/notifications/fcm.service';
import { describeHttpFailure } from '../../utils/httpDiagnostics';
import { useT } from '../strings';
import { useTheme } from '../theme';
import { RootFade } from '../ui';
import Home from '../modules/home/Home';
import * as home from '../modules/home';
import * as attendance from '../modules/attendance';
import * as requests from '../modules/requests';
import * as hr from '../modules/hr';
import * as assistant from '../modules/assistant';
import * as implementor from '../modules/implementor';
import * as stock from '../modules/stock';
import * as twofactor from '../modules/twofactor';
import * as profile from '../modules/profile';
import * as system from '../modules/system';
import * as simple from '../modules/simple';
import { StatusIcons } from '../modules/simple/kit';
import createSpace from './createSpace';
import gate from './gate';
import ShellProvider from './ShellProvider';
import TestRole from './TestRole';
import { useModules } from './modules';

const Stack = createNativeStackNavigator();

const SPACES = {
  attendance: createSpace([...attendance.tabs, ...requests.tabs]),
  hr: createSpace(hr.tabs),
  assistant: createSpace(assistant.tabs),
  implementor: createSpace(implementor.tabs),
  stock: createSpace(stock.tabs),
  twofactor: twofactor.Space || createSpace(twofactor.tabs),
};

/** Home for people with two or more modules; otherwise their one module. The simple design has one Home for everybody. */
function Entry() {
  const modules = useModules();
  const design = useAppDesign();
  const { isDark } = useTheme();
  // Push topics follow the server, for people without a Home screen too.
  useFocusEffect(useCallback(() => {
    fetchTopicsFromServer().catch((error) => console.log('[Home] fetchTopicsFromServer error:', describeHttpFailure(error)));
  }, []));
  if (design === 'simple') return <simple.Home />;
  const Space = modules.length > 1 ? Home : SPACES[modules[0]?.key || 'attendance'];
  // Takes the status bar back after the simple Home, which sets its own.
  return <><StatusIcons light={isDark} /><Space /></>;
}

/** A route that both designs have. The gate stays outside, so both obey the same switch. */
function either({ name, component: Standard }) {
  const Simple = simple.PAGES[name];
  if (!Simple) return Standard;
  return function Either(props) {
    return useAppDesign() === 'simple' ? <Simple {...props} /> : <Standard {...props} />;
  };
}

// 1.x screens still answer for their routes until a 2.0 screen takes the name.
// Notifications, the camera and shortcuts navigate by these exact names.
const OLD = [
  ['Attendance camera', AttendanceCamera], ['Attendance history', AttendanceHistory], ['Attendance request', AttendanceRequest],
  ['Auto attendance', AutoAttendanceScreen], ['Quick access', SelectQuickAccess], ['Leave request', LeaveRequest],
  ['Complaints', Complaints], ['Expense claim', ExpenseClaim], ['Shortcut1', Shortcut1], ['Shortcut2', Shortcut2],
  ['Shortcut3', Shortcut3], ['My QR Code', MyQrCode], ['Notifications', Notifications], ['Loan application', LoanApplication],
  ['Resignation', Resignation], ['Profile', Profile],
].map(([name, component]) => ({ name, component }));

const inModule = (module, { routes }) => routes.map((route) => ({ module, ...route }));

const ROUTES = [...new Map([
  ...OLD,
  ...home.routes, ...profile.routes, ...system.routes,
  ...attendance.routes, ...requests.routes,
  ...inModule('hr', hr), ...inModule('hr', simple), ...inModule('assistant', assistant), ...inModule('implementor', implementor),
  ...inModule('stock', stock), ...inModule('twofactor', twofactor),
  { name: 'Attendance action', component: SPACES.attendance },
  { name: 'HR', component: SPACES.hr, module: 'hr' },
  { name: 'AI assistant', component: SPACES.assistant, module: 'assistant' },
  { name: 'Implementor', component: SPACES.implementor, module: 'implementor' },
  { name: 'Stock', component: SPACES.stock, module: 'stock' },
  { name: 'Two-factor', component: SPACES.twofactor, module: 'twofactor' },
].map((route) => [route.name, { ...route, component: gate({ ...route, component: either(route) }) }])).values()];

export { ROUTES };

function AppNavigator() {
  const { t, direction } = useT();
  const { c, isDark } = useTheme();
  return (
    <RootFade>
      <ShellProvider>
        <Stack.Navigator
          initialRouteName="homeTab"
          screenOptions={({ route }) => ({
            headerShown: false,
            title: t(route.name),
            contentStyle: { direction, backgroundColor: c.canvas },
            // Android reads the style from the route; on iOS this option crashes
            // and expo-status-bar does the job (components/common/ThemedStatusBar).
            ...(Platform.OS === 'android' ? { statusBarStyle: isDark ? 'light' : 'dark' } : null),
          })}
        >
          <Stack.Screen name="homeTab" component={Entry} />
          {ROUTES.map(({ name, component, options }) => <Stack.Screen key={name} name={name} component={component} options={options} />)}
        </Stack.Navigator>
      </ShellProvider>
    </RootFade>
  );
}

/** In development a test role can stand between the store and the screens (Profile → Test role). */
export default __DEV__ ? () => <TestRole><AppNavigator /></TestRole> : AppNavigator;
