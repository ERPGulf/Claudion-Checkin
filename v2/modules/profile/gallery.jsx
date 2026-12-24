/* eslint-disable react/prop-types */
import React from 'react';
import { isolateBidi } from '../../../localization';
import Frame, { PEOPLE } from '../../gallery/Frame';
import { useT } from '../../strings';
import ProfileView, { appearanceOptions, ChoiceSheet, languageOptions, SignOutDialog } from './ProfileView';
import NotificationsView from './NotificationsView';
import sampleAccount from './sample';
import SyncView from './SyncView';

const noop = () => {};

function Account({ children }) {
  const { t, language } = useT();
  const { company, job, leaveBalance } = sampleAccount(t);
  const meta = { attendance: t('Shift {{from}} – {{to}}', { from: '08:00', to: '17:00' }) + ` · ${t('Head office')}`, hr: leaveBalance };
  return (
    <>
      <ProfileView
        company={company}
        job={job}
        place={t('Head office')}
        employee="HR-EMP-00214"
        apps={PEOPLE.sara.modules.map((module) => ({ ...module, meta: meta[module.key], onPress: noop }))}
        language={language === 'ar' ? 'العربية' : 'English'}
        appearance={t('Match phone')}
        design={t('Standard')}
        notifications={t('On')}
        sync={{ waiting: 0, attention: 0, updated: '10:41' }}
        version={isolateBidi('2.0.0 (214)')}
        onBack={noop}
        onLanguage={noop}
        onAppearance={noop}
        onDesign={noop}
        onNotifications={noop}
        onCompany={noop}
        onSync={noop}
        onHelp={noop}
        onVersion={noop}
        onSignOut={noop}
      />
      {children}
    </>
  );
}

function Language() {
  const { t, language } = useT();
  return <Account><ChoiceSheet visible onClose={noop} title={t('Language')} options={languageOptions(t)} value={language} onChoose={noop} /></Account>;
}

function Appearance() {
  const { t } = useT();
  return <Account><ChoiceSheet visible onClose={noop} title={t('Appearance')} options={appearanceOptions(t)} value="system" onChoose={noop} /></Account>;
}

/** Not in the design: punches saved on the phone, opened from the Sync row. */
function Saved() {
  const { t } = useT();
  return (
    <Account>
      <SyncView
        visible
        onClose={noop}
        onSend={noop}
        canSend
        alerts={{ supported: true, on: true, onChange: noop }}
        items={[
          { key: '1', title: `${t('Automatic check-in')} · 07:02`, status: { label: t('Waiting to send'), tone: 'neutral' }, text: t('They stay on this phone until they are sent') },
          { key: '2', title: `${t('Check out')} · 17:04`, status: { label: t('Needs attention'), tone: 'warn' }, text: t('They stay on this phone until they are sent'), onCheck: noop },
        ]}
      />
    </Account>
  );
}

function Inbox({ empty, open }) {
  const { t } = useT();
  const groups = [
    { title: t('Today'), unread: 2, items: [
      { key: '1', icon: 'checkmark-circle-outline', tone: 'ok', unread: true, title: t('Missed punch approved'), meta: t('Attendance · 10:12 · Mon 14 Dec now shows 9 h 06 m') },
      { key: '2', icon: 'calendar-clear-outline', tone: 'brand', unread: true, title: t('Leave request sent'), meta: t('HR · 09:30 · 21–24 Dec, with Khalid Nasser') },
    ] },
    { title: t('Yesterday'), unread: 0, items: [
      { key: '3', icon: 'log-out-outline', tone: 'neutral', title: t('Checked out 17:04'), meta: t('Attendance · Head office · sent') },
      { key: '4', icon: 'receipt-outline', tone: 'ok', title: t('Expense approved'), meta: t('HR · SAR 86.00 · taxi, 12 Dec') },
    ] },
    { title: t('Earlier this week'), unread: 0, items: [
      { key: '5', icon: 'megaphone-outline', tone: 'neutral', title: t('Office closed on 17 Dec'), meta: t('HR notice · Sun · maintenance') },
      { key: '6', icon: 'cash-outline', tone: 'neutral', title: t('November payslip is ready'), meta: t('HR · Sat') },
    ] },
  ];
  return (
    <NotificationsView
      groups={empty ? [] : groups}
      unread={empty ? 0 : 2}
      onBack={noop}
      onOpen={noop}
      onClose={noop}
      onAction={noop}
      opened={open ? { title: t('Missed punch approved'), body: t('Khalid Nasser approved your check-out at 17:04 on Monday 14 December. The day now shows 9 h 06 m.'), foot: t('Attendance · today, 10:12'), action: t('See the day') } : null}
    />
  );
}

export default {
  P1: <Frame person="sara"><Account /></Frame>,
  P2: <Frame person="sara"><Language /></Frame>,
  P3: <Frame person="sara"><Appearance /></Frame>,
  P1a: <Frame person="sara"><Saved /></Frame>,
  N1: <Frame person="sara"><Inbox /></Frame>,
  N2: <Frame person="sara"><Inbox empty /></Frame>,
  N3: <Frame person="sara"><Inbox open /></Frame>,
  P4: <Frame person="sara"><Account><SignOutDialog visible waiting={2} onStay={noop} onSignOut={noop} /></Account></Frame>,
};
