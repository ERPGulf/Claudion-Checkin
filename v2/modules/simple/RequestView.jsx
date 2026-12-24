/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDay, formatRange } from '../../format';
import { money } from '../hr/requests';
import { answerSign } from './HrView';
import { Bar, Btn, Fact, M, Page, PLATES, Scroll, Sign, Stop, T, useKit } from './kit';
import { leaveSign } from './LeaveView';

/** What was asked, as [sign, words, more words]. The fields are the server's: modules/hr/requests.js. */
function facts({ kind, item, title }, t, language) {
  const cash = (amount) => money(amount, item.currency, t);
  if (kind === 'leave') {
    const range = formatRange(item.from_date, item.to_date, language);
    const count = Number(item.total_leave_days);
    return [[leaveSign(item.leave_type), title], count > 0 ? ['days', t('{{count}} days', { count }), range] : ['days', range], ['edit', null, item.reason]];
  }
  if (kind === 'expense') return [['receipt', cash(item.amount), item.expense_type], ['days', formatDay(item.expense_date, language, { weekday: true })], ['edit', null, item.description]];
  return [['loan', cash(item.loan_amount), item.loan_product], Number(item.repayment_amount) > 0 && ['money', cash(item.repayment_amount), t('Pay back each month')], ['edit', null, item.reason]];
}

/** The answer comes first and fills the width: yes, no, or not yet. It is a notice, not a plate, so it has no corners to press. */
function Answer({ state, sent }) {
  const { c, t } = useKit();
  const [ground, ink] = state.tone === 'ok' ? [c.go, c.onGo] : state.tone === 'alert' ? [c.bad, c.ground] : [c.pale, c.ink];
  return (
    <View accessible style={{ backgroundColor: ground, marginHorizontal: -M, paddingHorizontal: M, paddingVertical: 22, alignItems: 'center', gap: 6 }}>
      <Sign name={answerSign(state)} size={112} c={ink} />
      <T s="state" w={7} c={ink} align="center" style={{ alignSelf: 'stretch' }}>{state.label}</T>
      {state.tone === 'alert' ? <T s="word" c={ink} align="center" style={{ alignSelf: 'stretch' }}>{t('Ask HR why.')}</T> : null}
      {sent ? <T c={ink} align="center" style={{ alignSelf: 'stretch' }}>{sent}</T> : null}
    </View>
  );
}

/** One request and what became of it. `row` and `detail` come from hr/Requests.jsx; without a row it isn't in the list. */
export default function RequestView({ row, detail, loading, failed, onRetry, onOpenFile, onBack }) {
  const { t, language } = useKit();
  const { bottom } = useSafeAreaInsets();
  const file = detail?.file;
  return (
    <Page>
      <Bar title={row ? t(PLATES[row.kind][1]) : t('Request')} home={false} onBack={onBack} />
      <Scroll style={{ paddingTop: 4, paddingBottom: Math.max(16, bottom), gap: 14 }}>
        {row ? (
          <>
            <Answer state={row.state} sent={detail.sent} />
            <View>{facts(row, t, language).filter((fact) => fact && (fact[1] || fact[2])).map(([sign, title, meta]) => <Fact key={sign} sign={sign} title={title} meta={meta} />)}</View>
            {file?.url ? <Btn sign="clip" word={t('Open the file')} label={t('Open {{name}}', { name: file.name })} onPress={onOpenFile} /> : file ? <Fact sign="clip" meta={file.name} /> : null}
          </>
        ) : loading ? <T s="word" c="soft">{t('Wait a moment')}</T>
          : failed ? <Stop title={t("This didn't load")} body={t('Check your connection and try again.')} action={t('Try again')} onAction={onRetry} />
            : <Stop title={t('This request isn’t in your list')} body={t('It may be too old, or HR removed it.')} />}
      </Scroll>
    </Page>
  );
}
