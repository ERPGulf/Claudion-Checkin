import { useTranslation } from "../localization";
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '../constants';
import useAppTheme from '../hooks/useAppTheme';
import useMobileLoginRoute from '../hooks/useMobileLoginRoute';
import ActionButton from '../components/common/ActionButton';
import StatusBanner from '../components/common/StatusBanner';
import AccountStep from '../components/MobileLogin/AccountStep';
import OtpStep from '../components/MobileLogin/OtpStep';
import PasswordSignInStep from '../components/MobileLogin/PasswordSignInStep';
import PasswordCreateStep from '../components/MobileLogin/PasswordCreateStep';
import { CompleteStep } from '../components/MobileLogin/AuthStepLayout';
import { MobileLoginContext } from '../components/MobileLogin/MobileLoginContext';
import { mobileLoginCopy } from '../components/MobileLogin/mobileLoginCopy';
import { isMobileAuthAvailable } from '../utils/mobileAuthCrypto';

const Stack = createNativeStackNavigator();
const STEP_SCREENS = {
  MOBILE: AccountStep,
  OTP: OtpStep,
  PASSWORD_SIGN_IN: PasswordSignInStep,
  PASSWORD_CREATE: PasswordCreateStep,
  PASSWORD_OPTION: PasswordCreateStep,
  COMPLETE: CompleteStep,
};

function MobileLoginForm() {
  useTranslation();
  const { login, step, onBack, showBack, navigation } = useMobileLoginRoute();
  const { colors } = useAppTheme();
  const value = { login, onBack, showBack, navigation };
  const Screen = STEP_SCREENS[step] || AccountStep;
  return (
    <MobileLoginContext.Provider value={value}>
      <Stack.Navigator screenOptions={{
        headerShown: false,
        gestureEnabled: false,
        animation: 'fade',
        contentStyle: { backgroundColor: colors.surfaceSecondary },
      }}>
        <Stack.Screen key={step} name={step} component={Screen} />
      </Stack.Navigator>
    </MobileLoginContext.Provider>
  );
}

export default function MobileLogin() {
  useTranslation();
  const navigation = useNavigation();
  const { colors } = useAppTheme();
  if (isMobileAuthAvailable()) return <MobileLoginForm />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surfaceSecondary, padding: SPACING.lg }}>
      <StatusBanner tone="info" title={mobileLoginCopy('useQr')} message={mobileLoginCopy('latestBuild')} />
      <ActionButton
        label={mobileLoginCopy('scanQr')}
        icon="qr-code-outline"
        style={{ marginTop: SPACING.lg }}
        onPress={() => navigation.navigate('Qrscan')}
      />
    </SafeAreaView>
  );
}
