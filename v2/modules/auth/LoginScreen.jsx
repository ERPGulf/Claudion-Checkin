import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { Formik } from 'formik';
import useLogin from '../../../hooks/useLogin';
import { isMobileAuthAvailable } from '../../../utils/mobileAuthCrypto';
import { Screen } from '../../ui';
import PasswordView from './PasswordView';
import { useCompanyName } from './company';

/** S6 after a company QR scan. Success swaps the navigator; nothing to open here. */
export default function LoginScreen() {
  const navigation = useNavigation();
  const { loginSchema, initialValues, isLoading, handleLogin, fullname, employeeCode } = useLogin();
  const company = useCompanyName();

  // The first sign-in writes `employee_id` and signing out keeps it; the scan writes `employee_code`.
  const [returning, setReturning] = useState();
  useEffect(() => {
    let mounted = true;
    AsyncStorage.multiGet(['employee_id', 'employee_code'])
      .then(([[, signedIn], [, scanned]]) => !!signedIn && signedIn === scanned, () => false)
      .then((value) => { if (mounted) setReturning(value); });
    return () => { mounted = false; };
  }, []);
  if (returning === undefined) return <Screen />;

  return (
    <Formik initialValues={initialValues} validationSchema={loginSchema} onSubmit={({ password }) => handleLogin(password)}>
      {({ values, errors, touched, handleChange, handleSubmit, setFieldTouched, isValid }) => (
        <PasswordView
          company={company}
          name={fullname}
          returning={returning}
          code={employeeCode}
          value={values.password}
          onChange={handleChange('password')}
          onBlur={() => setFieldTouched('password')}
          fieldError={touched.password ? errors.password : undefined}
          busy={isLoading}
          canSubmit={isValid}
          onSubmit={() => handleSubmit()}
          onCode={isMobileAuthAvailable() ? () => navigation.navigate('mobile login') : undefined}
          onOther={() => navigation.navigate('welcome')}
          onBack={navigation.canGoBack() ? navigation.goBack : undefined}
        />
      )}
    </Formik>
  );
}
