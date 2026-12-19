/* eslint-disable react/prop-types */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { describeQueueDiagnostics } from '../../../utils/offlineStatus';
import { parseLogTime } from '../../../utils/attendanceHistory';
import { formatDay } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, Button, Card, Row, Sheet, Status, Txt } from '../../ui';
import { useChanged } from './cards';
import { askForCorrection, describePunch, isCheckOut, openPunch, punchClock } from './punches';

function SavedPunch({ row, context, onCorrect, onOpen }) {
  const { t, language } = useT();
  const state = describePunch(row, context);
  const support = describeQueueDiagnostics(row);
  // Waiting to send, sending, needs attention: a punch that changes while the sheet is open eases into its new state.
  const changed = useChanged(state.reason);
  const Body = changed ? Appear : View;
  return (
    <Card>
      <Body key={state.reason} style={{ gap: SPACE.md }}>
        <View style={{ gap: 4 }}>
          <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Txt s="bodyM">{t(isCheckOut(row) ? 'Check-out · {{time}}' : 'Check-in · {{time}}', { time: punchClock(row) })}</Txt>
            <Status label={t(state.label)} tone={state.tone} />
          </Row>
          <Txt s="bodyS" c="ink3">{formatDay(parseLogTime(row.timestamp), language, { weekday: true })}</Txt>
        </View>
        <Txt s="bodyS" c="ink2">{t(state.reason)}</Txt>
        {state.canCorrect ? <Button size="M" kind="dark" label={t('Ask for a correction')} onPress={() => onCorrect(row)} />
          : state.kind === 'attention' ? <Button size="M" kind="secondary" label={t('Open')} onPress={() => onOpen(row)} /> : null}
        {support ? <Txt s="caption" c="ink3" accessibilityLabel={t('Details for support: {{text}}', { text: support })}>{support}</Txt> : null}
      </Body>
    </Card>
  );
}

/** Punches that have not reached the server. Same props as components/common/AttendanceSyncSheet. */
export default function SyncSheet({ visible, onClose, rows = [], online = true }) {
  const { t } = useT();
  const after = (go) => (row) => { onClose?.(); go(row); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Saved punches')} subtitle={rows.length ? t('{{count}} not confirmed by the server', { count: rows.length }) : undefined}>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.sm, gap: SPACE.md }}>
        {rows.length ? rows.map((row) => (
          <SavedPunch key={row.id} row={row} context={{ rows, deviceOnline: online }} onCorrect={after(askForCorrection)} onOpen={after(openPunch)} />
        )) : <Txt c="ink2">{t('All punches sent')}</Txt>}
        <Txt s="bodyS" c="ink3">{t('Punches stay on this phone until the server has them, even if that takes days.')}</Txt>
      </ScrollView>
    </Sheet>
  );
}
