import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Formik } from 'formik';
import useLogin from '../../../hooks/useLogin';
import { isMobileAuthAvailable } from '../../../utils/mobileAuthCrypto';
import PasswordView from './PasswordView';
import { useCompanyName } from './company';

/** S6 after a company QR scan. Success swaps the navigator; nothing to open here. */
export default function LoginScreen() {
  const navigation = useNavigation();
  const { loginSchema, initialValues, isLoading, handleLogin, fullname, employeeCode } = useLogin();
  const company = useCompanyName();

  return (
    <Formik initialValues={initialValues} validationSchema={loginSchema} onSubmit={({ password }) => handleLogin(password)}>
      {({ values, errors, touched, handleChange, handleSubmit, setFieldTouched, isValid }) => (
        <PasswordView
          company={company}
          name={fullname}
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
