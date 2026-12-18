/* eslint-disable react/prop-types */
import React from 'react';
import { formatDay } from '../../format';
import { useT } from '../../strings';
import { Banner, Card, DetailCard, Header, ListRow, Screen, Status, Txt } from '../../ui';

/** F9. Nothing here removes the account: the admin does that. */
export default function AccountView({ account, onBack }) {
  const { t, language } = useT();
  const on = <Status label={t('On')} tone="ok" />;
  return (
    <Screen header={<Header title={account.name} subtitle={account.meta} onBack={onBack} />}>
      <Card flush>
        <ListRow icon="notifications-outline" tone="brand" title={t('Approve on this phone')} meta={t('Sign-in requests come here')} end={on} chevron={false} />
        <ListRow icon="key-outline" tone="neutral" title={t('Offline codes')} meta={t('6 digits, new every 30 seconds')} end={on} chevron={false} last />
      </Card>
      <DetailCard rows={[[t('Added'), formatDay(account.added, language, { weekday: true })], [t('Server'), <Txt key="s" s="bodyM" ltr>{account.server}</Txt>]]} />
      <Banner title={t('Removing an account is done by your admin')} body={t('It keeps you from locking yourself out of ERPNext.')} />
    </Screen>
  );
}
