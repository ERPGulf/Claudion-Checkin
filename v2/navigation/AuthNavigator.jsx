import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Login, QrScan, WelcomeScreen } from '../../screens';
import MobileLogin from '../../screens/MobileLogin';
import { isMobileAuthAvailable } from '../../utils/mobileAuthCrypto';
import { readInitialAuthRoute } from '../../utils/provisioning';
import { useT } from '../strings';
import { useTheme } from '../theme';
import { RootFade } from '../ui';
import * as auth from '../modules/auth';

const Stack = createNativeStackNavigator();

const OLD = [['login', Login], ['Qrscan', QrScan], ['welcome', WelcomeScreen], ['mobile login', MobileLogin]].map(([name, component]) => ({ name, component }));
const ROUTES = [...new Map([...OLD, ...auth.routes].map((route) => [route.name, route])).values()];

/** Same start rules as navigation/auth-navigator.jsx: the route is decided before the first render. */
export default function AuthNavigator() {
  const { t, direction } = useT();
  const { c, isDark } = useTheme();
  const mobileAvailable = isMobileAuthAvailable();
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    let cancelled = false;
    readInitialAuthRoute({ mobileAvailable }).then((route) => { if (!cancelled) setInitialRoute(route); });
    return () => { cancelled = true; };
  }, [mobileAvailable]);

  if (!initialRoute) return null;
  return (
    <RootFade>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={({ route }) => ({
          headerShown: false,
          title: t(route.name),
          contentStyle: { direction, backgroundColor: c.canvas },
          ...(Platform.OS === 'android' ? { statusBarStyle: isDark ? 'light' : 'dark' } : null),
        })}
      >
        {ROUTES.filter(({ name }) => mobileAvailable || name !== 'mobile login').map(({ name, component }) => <Stack.Screen key={name} name={name} component={component} />)}
      </Stack.Navigator>
    </RootFade>
  );
}
