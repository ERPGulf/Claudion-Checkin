/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Button, Card, CardHead, ListRow, LoadError, ModuleHeader, Screen, SectionHead, SkeletonList, Stat, Txt, Reveal } from '../../ui';
import { RequestCard } from './RequestsView';

/** Rows on the overview; the rest is one tap away in Requests. */
const MOST = 5;

/**
 * E1. `balance` [{ label, days }] and `payslip` exist only in sample data: the
 * server has no leave balance and no payslips for the app yet.
 */
export function OverviewView({ rows, loading, failed, complete = true, onRetry, refreshing, onRefresh, onOpen, onAll, onNew, employeeCode, onQr, balance, onBalance, payslip, onPayslips, sheets }) {
  const { t } = useT();
  const waiting = rows.filter((row) => row.state.open);
  const counted = !loading && !failed && complete;
  return (
    <>
      <Screen tabbed header={<ModuleHeader title={t('HR self-service')} subtitle={counted ? t('{{count}} requests waiting', { count: waiting.length }) : undefined} />} refreshing={refreshing} onRefresh={onRefresh}>
        {balance ? (
          <Card style={{ gap: SPACE.md }}>
            <CardHead icon="calendar-outline" title={t('Leave balance')} subtitle={t('As of today')} onPress={onBalance} />
            <View style={{ flexDirection: 'row', gap: SPACE.md }}>
              {balance.map(({ label, days }) => <Stat key={label} label={label} value={days} unit={t('days', { count: days })} />)}
            </View>
          </Card>
        ) : null}
        {onNew ? <Button label={t('New request')} icon="add" onPress={onNew} /> : null}
        {loading || failed || waiting.length ? <SectionHead title={t('Waiting for an answer')} count={counted ? waiting.length : undefined} action={waiting.length > MOST ? t('See all') : undefined} onAction={onAll} /> : null}
        {loading ? <SkeletonList rows={2} /> : waiting.length ? <Reveal><RequestCard rows={waiting.slice(0, MOST)} onOpen={onOpen} /></Reveal> : failed ? null : <Reveal><Card><Txt c="ink2">{t('Nothing is waiting for an answer.')}</Txt></Card></Reveal>}
        {failed ? <LoadError title={rows.length ? t('Some requests didn’t load') : undefined} onRetry={onRetry} /> : null}
        <SectionHead title={t('Yours')} />
        <Card flush>
          <ListRow icon="qr-code-outline" title={t('My QR code')} meta={employeeCode ? <Txt s="bodyS" c="ink3" ltr>{employeeCode}</Txt> : undefined} onPress={onQr} last={!payslip} />
          {payslip ? <ListRow icon="wallet-outline" title={t('Payslips')} meta={t('Latest: {{month}}', { month: payslip })} onPress={onPayslips} last /> : null}
        </Card>
      </Screen>
      {sheets}
    </>
  );
}
