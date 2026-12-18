/* eslint-disable react/prop-types */
import React from 'react';
import { useT } from '../../strings';
import { Button, DetailCard, Header, Result, Screen, Txt } from '../../ui';
import { ApprovalCard, whenText } from './parts';

const ANSWERS = {
  approved: { icon: 'checkmark-circle-outline', tone: 'ok', title: 'You’re signed in', body: '{{device}} can open ERPNext now.' },
  denied: { icon: 'close-circle-outline', tone: 'alert', title: 'Sign-in stopped', body: 'Someone may know your password. Change it in ERPNext now. Your admin has been told.' },
  expired: { icon: 'time-outline', tone: 'neutral', title: 'This request has expired', body: 'Requests last 60 seconds. Sign in again in ERPNext to get a new one.' },
};

/** The question while `status` is `waiting`, otherwise how it ended. */
export default function RequestView({ request, status, left, onApprove, onDeny, onBack, onDone }) {
  const { t, language } = useT();
  const header = <Header title={t('Sign-in request')} onBack={onBack} />;
  if (status === 'waiting') {
    return (
      <Screen header={header}>
        <ApprovalCard request={request} onApprove={onApprove} onDeny={onDeny} />
        <Txt s="bodyS" c="ink3" align="center">{t('This request ends in {{count}} s', { count: left })}</Txt>
      </Screen>
    );
  }
  const a = ANSWERS[status];
  return (
    <Screen header={header} footer={<Button label={t('Done')} icon="checkmark" onPress={onDone} />}>
      <Result icon={a.icon} tone={a.tone} title={t(a.title)} body={t(a.body, { device: request.device })} />
      <DetailCard rows={[[t('Account'), request.account], [t('Device'), request.device], [t('Place'), request.place], [t('Time'), whenText(request.at, t, language)]]} />
    </Screen>
  );
}
