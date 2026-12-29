import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import useMobileLogin from '../../../hooks/useMobileLogin';
import { setLanguage } from '../../../localization';
import { hapticsMessage } from '../../../utils/HapticsMessage';
import { isMobileAuthAvailable } from '../../../utils/mobileAuthCrypto';
import { useT } from '../../strings';
import CompanyView from './CompanyView';
import { chooseCompany, companyError, typedCompany } from './company';

/** A failed save keeps the current language, which the screen then shows. */
export const switchLanguage = (language) => setLanguage(language === 'ar' ? 'en' : 'ar').catch(() => {});

/** S1, and S2. The company is checked here, so a typo never reaches the mobile number. */
export default function WelcomeScreen() {
  const navigation = useNavigation();
  const { t, language } = useT();
  const login = useMobileLogin();
  const typed = typedCompany(login);
  const error = companyError(login, t);
  useEffect(() => { if (error) hapticsMessage('error'); }, [error]);

  const next = async () => {
    const found = await login.checkCompany();
    if (found) navigation.navigate('mobile login', { company: found.name || typed.trim(), companyUrl: found.url });
  };

  return (
    <CompanyView
      value={typed}
      onChange={(text) => chooseCompany(login, text)}
      error={error}
      busy={login.isLoading}
      onContinue={isMobileAuthAvailable() ? next : undefined}
      onScan={() => navigation.navigate('Qrscan')}
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
      onLanguage={() => switchLanguage(language)}
    />
  );
}
