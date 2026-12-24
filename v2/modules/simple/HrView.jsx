/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { board, HR } from './board';
import { Plates } from './HomeView';
import { Bar, Btn, Page, Press, Scroll, Sign, Stop, T, useKit } from './kit';

const KINDS = { leave: 'plane', expense: 'receipt', loan: 'loan' };
const MOST = 6;

/** An hourglass, a tick or a cross. */
export const answerSign = (state) => (state.open ? 'wait' : state.tone === 'ok' ? 'tick' : 'cross');

/** One request and its answer: the sign and the word. */
function Request({ row, onPress }) {
  const { c } = useKit();
  const { state } = row;
  return (
    <Press scaleTo={0.99} onPress={onPress} accessibilityLabel={[row.title, row.meta, state.label].filter(Boolean).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingVertical: 8, borderTopWidth: 2, borderTopColor: c.line }}>
      <Sign name={KINDS[row.kind]} size={34} />
      <View style={{ flex: 1 }}><T s="word" w={7}>{row.title}</T>{row.meta ? <T c="soft">{row.meta}</T> : null}</View>
      <View style={{ alignItems: 'center', width: 106 }}><Sign name={answerSign(state)} size={28} c={state.tone === 'alert' ? 'bad' : 'ink'} /><T align="center" style={{ alignSelf: 'stretch' }}>{state.label}</T></View>
    </Press>
  );
}

/** Everything HR has for this person, and what became of what they asked for. Rows: modules/hr/useHrRequests.js. `asked`: only the second part. */
export default function HrView({ asked, has, rows, loading, failed, onRetry, refreshing, onRefresh, onOpen, go, onBack }) {
  const { t } = useKit();
  const { bottom } = useSafeAreaInsets();
  const [all, setAll] = useState(false);
  // What still waits comes first.
  const sorted = [...rows].sort((a, b) => Number(!!b.state.open) - Number(!!a.state.open));
  const shown = all ? sorted : sorted.slice(0, MOST);
  const asks = has.leave || has.expense || has.loan;
  // When Home already shows the plates, this page is what the person asked for.
  const only = asked || board(has).plates.includes('asked');
  return (
    <Page>
      <Bar title={only ? t('My requests') : t('HR')} onBack={onBack} />
      <Scroll refreshing={refreshing} onRefresh={onRefresh} style={{ paddingBottom: Math.max(16, bottom), gap: 20 }}>
        {only ? null : <Plates plates={HR.filter((key) => has[key])} size="M" go={go} />}
        {asks ? (
          <View style={{ gap: 8 }}>
            {only ? null : <T s="word" w={7} accessibilityRole="header">{t('My requests')}</T>}
            {failed ? <Stop title={t(rows.length ? 'Some requests didn’t load' : "This didn't load")} body={t('Check your connection and try again.')} action={t('Try again')} onAction={onRetry} /> : null}
            {loading ? <T c="soft">{t('Wait a moment')}</T> : !rows.length && !failed ? <T c="soft">{t('You have not asked for anything yet.')}</T> : null}
            <View>{shown.map((row) => <Request key={row.id} row={row} onPress={() => onOpen(row)} />)}</View>
            {sorted.length > shown.length ? <Btn sign="list" word={t('See all')} onPress={() => setAll(true)} /> : null}
          </View>
        ) : null}
      </Scroll>
    </Page>
  );
}
