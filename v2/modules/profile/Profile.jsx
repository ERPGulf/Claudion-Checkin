import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useSelector } from 'react-redux';
import AttendanceSyncTestSetting from '../../../components/settings/AttendanceSyncTestSetting';
import CrashlyticsTestSetting from '../../../components/settings/CrashlyticsTestSetting';
import LocationOnboardingTestSetting from '../../../components/settings/LocationOnboardingTestSetting';
import useAttendanceRecovery from '../../../hooks/useAttendanceRecovery';
import useFeatureSettings from '../../../hooks/useFeatureSettings';
import useSignOut from '../../../hooks/useSignOut';
import useUpdateCheck from '../../../hooks/useUpdateCheck';
import { isolateBidi } from '../../../localization';
import { selectBaseUrl, selectEmployeeCode } from '../../../redux/Slices/UserSlice';
import { ensureNotificationSetup } from '../../../services/notifications/localNotifications';
import { SAMPLE_DATA } from '../../flags';
import { formatClock } from '../../format';
import { useModules } from '../../navigation/modules';
import { useT } from '../../strings';
import { useTheme } from '../../theme';
import { Appear, Button, Txt } from '../../ui';
import homeSample from '../home/sample';
import { useSavedRules } from '../home/summary';
import useLanguageChoice from './language';
import ProfileView, { appearanceOptions, ChoiceSheet, InfoSheet, languageOptions, SignOutDialog } from './ProfileView';
import profileSample from './sample';
import SyncSheet from './SyncSheet';

/** null until known; read again when the person comes back from the phone's settings. */
function useNotificationsAllowed() {
  const [allowed, setAllowed] = useState(null);
  useEffect(() => {
    let live = true;
    const read = () => ensureNotificationSetup({ requestPermission: false }).then((value) => { if (live) setAllowed(value); });
    read();
    const watcher = AppState.addEventListener('change', (state) => { if (state === 'active') read(); });
    return () => { live = false; watcher.remove(); };
  }, []);
  return allowed;
}

export default function Profile() {
  const { t } = useT();
  const { mode, setMode } = useTheme();
  const navigation = useNavigation();
  const modules = useModules();
  const rules = useSavedRules();
  const employee = useSelector(selectEmployeeCode);
  const server = String(useSelector(selectBaseUrl) || '').replace(/^\w+:\/\//, '').replace(/\/+$/, '');
  const allowed = useNotificationsAllowed();
  const language = useLanguageChoice();
  const features = useFeatureSettings();
  const recovery = useAttendanceRecovery();
  const update = useUpdateCheck();
  const { isSigningOut, handleLogout } = useSignOut();
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);

  // Saved by the QR sign-in; the mobile sign-in knows only the server address.
  const [savedCompany, setSavedCompany] = useState(null);
  useEffect(() => { AsyncStorage.getItem('company').then(setSavedCompany, () => {}); }, []);

  const sample = SAMPLE_DATA ? profileSample(t) : {};
  const cards = SAMPLE_DATA ? homeSample(t) : {};
  const company = savedCompany || sample.company || server;
  const { counts, automaticEvents = [] } = recovery;
  const review = automaticEvents.filter((event) => event.status === 'needs_review').length;
  const waiting = (counts?.recoverableCount ?? 0) + (counts?.syncingCount ?? 0) + automaticEvents.length - review;
  const attention = (counts?.rejectedCount ?? 0) + (counts?.unknownTenantCount ?? 0) + (counts?.reviewCount ?? 0) + review;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const updated = useMemo(() => formatClock(Date.now()), [counts]);

  const version = isolateBidi(`${Constants.nativeAppVersion ?? Constants.expoConfig?.version ?? ''} (${Constants.nativeBuildVersion ?? '–'})`);
  const languages = languageOptions(t);
  const looks = appearanceOptions(t);
  const metas = {
    attendance: [rules.shift && t('Shift {{from}} – {{to}}', rules.shift), rules.place].filter(Boolean).join(' · '),
    hr: sample.leaveBalance,
  };

  return (
    <>
      <ProfileView
        company={company}
        job={sample.job}
        place={rules.place}
        employee={employee}
        apps={modules.map((module) => ({ ...module, meta: metas[module.key] || cards[module.key]?.short, onPress: () => navigation.popTo(module.route) }))}
        language={languages.find(({ value }) => value === language.value)?.title}
        appearance={looks.find(({ value }) => value === mode)?.title}
        notifications={allowed == null ? undefined : allowed ? t('On') : t('Off')}
        sync={{ loading: recovery.loading, error: recovery.error, waiting, attention, updated }}
        version={version}
        settingsError={features.isError}
        onRetrySettings={features.isLoading ? undefined : features.refresh}
        onBack={navigation.goBack}
        onLanguage={() => setOpen('language')}
        onAppearance={() => setOpen('appearance')}
        onNotifications={() => (allowed === false ? Linking.openSettings() : navigation.navigate('Notifications'))}
        onCompany={() => setOpen('company')}
        onSync={recovery.open}
        onVersion={() => setOpen('version')}
        onSignOut={() => setOpen('signOut')}
      >
        {__DEV__ ? (
          <>
            <AttendanceSyncTestSetting />
            <LocationOnboardingTestSetting />
            <CrashlyticsTestSetting />
          </>
        ) : null}
      </ProfileView>
      <ChoiceSheet visible={open === 'language'} onClose={close} title={t('Language')} options={languages} value={language.value} error={language.failed ? t('Could not save your language. Please try again.') : null} onChoose={async (value) => { if (await language.choose(value)) close(); }} />
      <ChoiceSheet visible={open === 'appearance'} onClose={close} title={t('Appearance')} options={looks} value={mode} onChoose={(value) => { setMode(value); close(); }} />
      <InfoSheet visible={open === 'company'} onClose={close} title={t('Company')} rows={[[t('Name'), company], server ? [t('Server address'), server] : null]} />
      <InfoSheet
        visible={open === 'version'}
        onClose={close}
        title={t('App version')}
        rows={[
          [t('Version'), version],
          [t('Phone'), Device.deviceName || Device.modelName || '–'],
          [t('System'), `${Device.osName || ''} ${Device.osVersion || ''}`.trim() || '–'],
          [t('Update'), [update.runningUpdate.label, update.runningUpdate.detail].filter(Boolean).join('\n')],
          [t('Runtime'), update.runningUpdate.runtimeVersion],
          [t('Status'), <Appear key="status" when={update.updateStatus.key} initial={false} rise={0}><Txt s="bodyM">{t(update.updateStatus.key, update.updateStatus.values)}</Txt></Appear>],
        ]}
        footer={<Button kind="secondary" label={t('Check for updates')} loading={update.isCheckingUpdate} onPress={update.handleCheckForUpdates} />}
      />
      <SyncSheet recovery={recovery} />
      <SignOutDialog visible={open === 'signOut'} waiting={waiting} busy={isSigningOut} onStay={close} onSignOut={async () => { await handleLogout(); close(); }} />
    </>
  );
}
