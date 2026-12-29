import { useCallback, useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';
import { useStore } from 'react-redux';
import { useFocusEffect, useNavigation, usePreventRemove } from '@react-navigation/native';
import useMobileLogin from './useMobileLogin';
import { selectIsLoggedIn } from '../redux/Slices/AuthSlice';

/**
 * The "mobile login" route: the sign-in flow plus what back, blur and the
 * hardware button do to it. Moved unchanged out of screens/MobileLogin.jsx so
 * the 1.x and 2.0 screens share it.
 */
export default function useMobileLoginRoute(options) {
  const navigation = useNavigation();
  // One hook owns the whole flow. Native screens receive it through context;
  // credentials never become route params or navigator state.
  const login = useMobileLogin(options);
  const store = useStore();
  const cancelFlowRef = useRef(login.cancelFlow);
  cancelFlowRef.current = login.cancelFlow;
  const step = login.step || 'MOBILE';
  const busy = login.isLoading || login.isHydrating || step === 'COMPLETE';
  const canLeave = navigation.canGoBack?.() || false;
  const onBack = useCallback(() => {
    if (busy) return;
    if (step !== 'MOBILE') {
      login.goBack();
    } else if (canLeave) {
      login.cancelFlow();
      navigation.goBack();
    }
  }, [busy, canLeave, login, navigation, step]);

  // Protect the outer mobile-login route as well as the visible step. A native
  // back action returns through the flow without regenerating an OTP.
  usePreventRemove(busy || step !== 'MOBILE', () => {
    if (!busy) login.goBack();
  });
  useEffect(() => navigation.addListener('blur', () => {
    // A sibling push can leave this route mounted. Clear its transient flow,
    // but never invalidate the new session during the authenticated navigator
    // swap: setSignIn happens before the completion's notification fetch ends.
    if (!selectIsLoggedIn(store.getState())) cancelFlowRef.current();
  }), [navigation, store]);
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy) return true;
      if (step !== 'MOBILE') {
        login.goBack();
        return true;
      }
      login.cancelFlow();
      return false;
    });
    return () => subscription.remove();
  }, [busy, login, step]));

  return { login, step, busy, onBack, showBack: step !== 'COMPLETE' && (step !== 'MOBILE' || canLeave), navigation };
}
