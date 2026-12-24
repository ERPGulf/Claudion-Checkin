/* eslint-disable react/prop-types */
/**
 * Notices and payslips. The server has neither yet (docs/claudion-2/api/hr.md),
 * so these screens know only sample data and index.js leaves them out of a release.
 */
import React from 'react';
import Toast from 'react-native-toast-message';
import { useT } from '../../strings';
import { NoticesView, NoticeView, PayslipsView, PayslipView } from './NewsView';
import { sampleNotices, samplePayslips } from './sample';

const noFile = (t) => () => Toast.show({ type: 'info', text1: t('Sample data has no files') });

export function Notices({ navigation, tabbed }) {
  const { t, language } = useT();
  return <NoticesView groups={sampleNotices(language, t)} onBack={tabbed ? undefined : navigation.goBack} onOpen={({ id }) => navigation.navigate('HR notice', { id })} />;
}

/** Opened with { id }. */
export function Notice({ navigation, route }) {
  const { t, language } = useT();
  const all = sampleNotices(language, t).flatMap((group) => group.items);
  return <NoticeView {...(all.find(({ id }) => id === route.params?.id) || all[0])} onOpenFile={noFile(t)} onBack={navigation.goBack} />;
}

export function Payslips({ navigation }) {
  const { t, language } = useT();
  return <PayslipsView {...samplePayslips(language, t)} onOpen={({ id }) => navigation.navigate('Payslip', { id })} onBack={navigation.goBack} />;
}

/** Opened with { id }. */
export function Payslip({ navigation, route }) {
  const { t, language } = useT();
  const { items } = samplePayslips(language, t).years[0];
  return <PayslipView {...(items.find(({ id }) => id === route.params?.id) || items[0]).slip} onDownload={noFile(t)} onBack={navigation.goBack} />;
}
