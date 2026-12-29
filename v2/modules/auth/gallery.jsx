import React from 'react';
import CodeView from './CodeView';
import CompanyView from './CompanyView';
import { LocationSettingsView, LocationWhyView } from './LocationViews';
import NewPasswordView from './NewPasswordView';
import NumberView from './NumberView';
import PasswordView from './PasswordView';
import ScanView from './ScanView';
import SetupView from './SetupView';
import { NOT_FOUND_COPY } from './company';
import { useT } from '../../strings';

const noop = () => {};
const COMPANY = 'Rimal Facilities Co.';
const NUMBER = '+966 55 123 4417';

function Missing() {
  const { t } = useT();
  return <CompanyView value="RIMALL" onChange={noop} error={t(NOT_FOUND_COPY)} onContinue={noop} onScan={noop} onLanguage={noop} />;
}

function NewPassword() {
  const { t } = useT();
  return <NewPasswordView company={COMPANY} title={t('Create a password')} body={t('For the next time you sign in.')} value="synthetic1" confirm="synth" onChange={noop} onConfirm={noop} onSubmit={noop} onBack={noop} />;
}

function Setup() {
  const { t } = useT();
  const apps = [t('Attendance'), t('HR self-service')].join(t(', '));
  return <SetupView name="Sara Al-Amri" company={COMPANY} items={[{ label: t('Signed in'), done: true }, { label: t('Found your apps: {{apps}}', { apps }), done: true }, { label: t('Getting today’s shift and your requests…') }]} />;
}

function Why() {
  const { t } = useT();
  return <LocationWhyView company={COMPANY} hints={[t('Choose “Allow While Using App”.')]} offline onContinue={noop} onSkip={noop} />;
}

function Settings() {
  const { t } = useT();
  return <LocationSettingsView steps={[t('Open Settings'), t('Tap Location'), t('Choose “Always”')]} onOpen={noop} onLater={noop} />;
}

/** Design code -> element, with fixed data. Used by the preview tool and tests. */
export default {
  S1: <CompanyView value="RIMAL" onChange={noop} onContinue={noop} onScan={noop} onLanguage={noop} />,
  S2: Missing,
  S3: <ScanView onTorch={noop} onPhotos={noop} onCompany={noop} onBack={noop} />,
  S4: <NumberView company={COMPANY} value={NUMBER} onChange={noop} onSubmit={noop} onPassword={noop} onBack={noop} canFixCompany />,
  S5: <CodeView company={COMPANY} number={NUMBER} sent value="482" onChange={noop} onWhatsApp={noop} onChangeNumber={noop} seconds={42} onResend={noop} onSubmit={noop} onPassword={noop} onBack={noop} />,
  S6: <PasswordView company={COMPANY} name="Sara Al-Amri" returning code="HR-EMP-00214" value="synthetic1" onChange={noop} onSubmit={noop} onCode={noop} onForgot={noop} onOther={noop} onBack={noop} />,
  S7: NewPassword,
  S8: Setup,
  S9: Why,
  S10: Settings,
};
