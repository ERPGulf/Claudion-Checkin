import React, { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { setLanguage } from '../../../localization';
import { isMobileAuthAvailable } from '../../../utils/mobileAuthCrypto';
import { useT } from '../../strings';
import CompanyView from './CompanyView';

/** A failed save keeps the current language, which the screen then shows. */
export const switchLanguage = (language) => setLanguage(language === 'ar' ? 'en' : 'ar').catch(() => {});

/** S1. The server is looked up together with the mobile number, on the next screen. */
export default function WelcomeScreen() {
  const navigation = useNavigation();
  const { language } = useT();
  const [company, setCompany] = useState('');
  return (
    <CompanyView
      value={company}
      onChange={setCompany}
      onContinue={isMobileAuthAvailable() ? () => navigation.navigate('mobile login', { company: company.trim() }) : undefined}
      onScan={() => navigation.navigate('Qrscan')}
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
      onLanguage={() => switchLanguage(language)}
    />
  );
}
