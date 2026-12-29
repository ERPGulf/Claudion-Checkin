import React, { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import useMobileLoginRoute from '../../../hooks/useMobileLoginRoute';
import { hapticsMessage } from '../../../utils/HapticsMessage';
import { isProvisioned } from '../../../utils/provisioning';
import { useT } from '../../strings';
import { Appear, Screen } from '../../ui';
import CodeView from './CodeView';
import CompanyView from './CompanyView';
import NewPasswordView from './NewPasswordView';
import NumberView from './NumberView';
import PasswordView from './PasswordView';
import SetupView from './SetupView';
import { switchLanguage } from './WelcomeScreen';
import { chooseCompany, companyError, typedCompany } from './company';

// WhatsApp's own links. Android has no "just open" link, so it opens the chat picker.
const WHATSAPP = Platform.OS === 'ios' ? 'whatsapp://app' : 'whatsapp://send';

/**
 * S4, S5, S7, S8 and the mobile side of S6: one view per step of
 * hooks/useMobileLogin. The company comes checked from the welcome screen as route
 * params, or from the last successful sign-in; without either it is asked here.
 */
export default function MobileLoginScreen() {
  const { t, language } = useT();
  const { company: given = '', companyUrl = '' } = useRoute().params || {};
  const { login, step, busy, onBack, showBack, navigation } = useMobileLoginRoute({ checkedUrl: companyUrl });
  const [company, setCompany] = useState(given);
  const [provisioned, setProvisioned] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [noWhatsApp, setNoWhatsApp] = useState(false);
  const name = useSelector((state) => state.user?.fullname);

  useEffect(() => {
    let mounted = true;
    isProvisioned().then((value) => { if (mounted) setProvisioned(value); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => { if (login.error) hapticsMessage('error'); }, [login.error]);

  // Leaving is blocked while a step is open, so the flow is cancelled first.
  useEffect(() => { if (leaving && step === 'MOBILE') navigation.popTo('login'); }, [leaving, step, navigation]);
  const onPassword = provisioned ? () => { login.cancelFlow(); setLeaving(true); } : undefined;

  // The first step arrives with the screen's own push; every later one settles in.
  const show = (key, view) => <Appear when={key} initial={false} rise={4} style={{ flex: 1 }}>{view}</Appear>;

  if (login.isHydrating) return <Screen />;

  const typed = typedCompany(login);
  const label = company || typed.trim() || login.backendUrl.replace(/^https?:\/\//i, '');
  const common = { company: label, busy, onBack: showBack ? onBack : undefined };
  const message = (...shown) => (shown.includes(login.error) ? '' : login.error);

  if (step === 'COMPLETE') {
    return show(step, <SetupView name={name} items={[{ label: t('Signed in'), done: true }, { label: t('Getting today’s shift and your requests…') }]} />);
  }

  if (step === 'OTP') {
    const passwordFollows = login.passwordMode || (login.flow?.action === 'SIGN_UP' && login.flow.credentials.password.requirement !== 'disabled');
    return show(step,
      <CodeView
        {...common}
        number={login.mobileNumber}
        sent={login.otpSent}
        value={login.otp}
        onChange={login.setOtp}
        fieldError={login.otpError}
        error={message(login.otpError)}
        note={passwordFollows ? t('We check the code when you save your password.') : undefined}
        noWhatsApp={noWhatsApp}
        onWhatsApp={() => { Linking.openURL(WHATSAPP).catch(() => setNoWhatsApp(true)); }}
        onChangeNumber={login.passwordMode ? undefined : login.changeNumber}
        seconds={login.resendSeconds}
        onResend={login.resendOtp}
        onSubmit={login.submitOtp}
        onPassword={login.passwordMode ? undefined : onPassword}
        onCreate={login.canCreatePassword && !login.passwordMode ? login.startCreatePassword : undefined}
        onForgot={login.canResetPassword && !login.passwordMode ? login.startResetPassword : undefined}
      />
    );
  }

  if (step === 'PASSWORD_SIGN_IN') {
    const codeFollows = login.flow?.credentials.otp.requirement !== 'disabled';
    return show(step,
      <PasswordView
        {...common}
        number={login.mobileNumber}
        value={login.password}
        onChange={login.setPassword}
        fieldError={login.passwordError}
        error={message(login.passwordError)}
        canSubmit={!!login.password.trim()}
        submitLabel={codeFollows ? t('Continue') : undefined}
        autoFocus
        onSubmit={login.continuePasswordSignIn}
        onForgot={login.canResetPassword ? login.startResetPassword : undefined}
        onCreate={login.canCreatePassword ? login.startCreatePassword : undefined}
      />
    );
  }

  if (step === 'PASSWORD_CREATE' || step === 'PASSWORD_OPTION') {
    const optional = step === 'PASSWORD_OPTION';
    return show('PASSWORD_NEW',
      <NewPasswordView
        {...common}
        title={login.passwordMode === 'reset' ? t('Reset your password') : t('Create a password')}
        body={login.passwordMode ? t('We check the code when you save your password.') : optional ? t('For next time. You can also skip this for now.') : t('For the next time you sign in.')}
        value={login.newPassword}
        onChange={login.setNewPassword}
        valueError={login.newPasswordError}
        confirm={login.confirmPassword}
        onConfirm={login.setConfirmPassword}
        confirmError={login.confirmPasswordError}
        error={message(login.newPasswordError, login.confirmPasswordError)}
        canSubmit={login.isNewPasswordValid}
        onSubmit={login.submitNewPassword}
        onSkip={optional ? login.skipPassword : undefined}
      />
    );
  }

  if (!login.backendUrl && !login.companyUrl) {
    const check = async () => {
      const found = await login.checkCompany();
      if (found) setCompany(found.name || typed.trim());
    };
    return show('COMPANY',
      <CompanyView
        value={typed}
        onChange={(text) => chooseCompany(login, text)}
        error={companyError(login, t)}
        busy={busy}
        onContinue={check}
        onScan={() => { login.cancelFlow(); navigation.navigate('Qrscan'); }}
        onBack={common.onBack}
        onLanguage={() => switchLanguage(language)}
      />
    );
  }

  return show('NUMBER',
    <NumberView
      {...common}
      value={login.mobileNumber}
      onChange={login.setMobileNumber}
      fieldError={login.mobileNumberError}
      error={message(login.mobileNumberError)}
      onSubmit={login.begin}
      onPassword={onPassword}
      canFixCompany={!!given}
      onChangeCompany={given ? undefined : () => { login.changeCompany(); setCompany(''); }}
    />
  );
}
