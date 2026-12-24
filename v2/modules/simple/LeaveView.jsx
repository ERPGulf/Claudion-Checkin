/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countLeaveDays } from '../../../utils/leaveRequest';
import { formatDay, formatRange } from '../../format';
import { tick } from '../../ui';
import { dayKey } from '../attendance/day';
import { leaveTypeLabel } from '../hr/words';
import { Month } from './DaysView';
import { Bar, Btn, Fact, Flood, M, Page, Press, Round, Scroll, Sign, Stop, T, useKit, useLate } from './kit';

/** Leave types are the company's own words, so the sign is a guess with the calendar behind it. */
const SIGNS = [[/sick|medical|مرض/i, 'sick'], [/emergency|casual|طارئ|اضطرار|عارض/i, 'clock'], [/unpaid|without pay|بدون راتب/i, 'money'], [/remote|عن بعد/i, 'laptop'], [/annual|vacation|privilege|earned|سنوي/i, 'plane']];
export const leaveSign = (type) => SIGNS.find(([pattern]) => pattern.test(type))?.[1] || 'days';

function Kinds({ types, onPick }) {
  const { c, t } = useKit();
  const late = useLate(6000);
  if (!types.length) return late ? <Stop title={t('Your company has no leave types for you yet')} /> : <T s="word" c="soft">{t('Wait a moment')}</T>;
  return (
    <View style={{ gap: 12, paddingTop: 6 }}>
      {types.map((type) => (
        <Press key={type} onPress={() => onPick(type)} accessibilityLabel={leaveTypeLabel(type, t)} style={{ minHeight: 84, borderRadius: 14, borderWidth: 2.5, borderColor: c.ink, paddingHorizontal: 18, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Sign name={leaveSign(type)} size={44} /><T s="word" w={7} style={{ flex: 1 }}>{leaveTypeLabel(type, t)}</T><Sign name="next" size={28} />
        </Press>
      ))}
    </View>
  );
}

/** Tap the first day, then the last one. One tap is one day; a day before it, or a third tap, starts again. */
function Which({ range, onRange, now }) {
  const { c, t, language } = useKit();
  const [first, last] = range;
  const [month, setMonth] = useState(() => { const date = first || new Date(now); return new Date(date.getFullYear(), date.getMonth(), 1); });
  const turn = (by) => () => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const [a, b, today] = [first && dayKey(first), last && dayKey(last), dayKey(now)];
  const pick = (date) => {
    tick();
    onRange(a && a === b && dayKey(date) > a ? [first, date] : [date, date]);
  };
  return (
    <View style={{ gap: 6 }}>
      <T c="soft">{t('Tap the first day, then the last day.')}</T>
      <Month month={month} onPrevious={turn(-1)} onNext={turn(1)} render={(date, size) => {
        const key = dayKey(date);
        const end = key === a || key === b;
        const inside = a && key > a && key < b;
        return (
          <>
            {a !== b && (end || inside) ? <View pointerEvents="none" style={{ position: 'absolute', top: 4, bottom: 4, start: key === a ? size / 2 : 0, end: key === b ? size / 2 : 0, backgroundColor: c.go, opacity: 0.45 }} /> : null}
            <Pressable accessibilityRole="button" accessibilityState={{ selected: end || !!inside }} accessibilityLabel={formatDay(date, language, { weekday: true })} onPress={() => pick(date)} hitSlop={3} style={{ width: size - 6, height: size - 6, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: end ? c.go : 'transparent', borderWidth: key === today ? 2.5 : 0, borderColor: c.ink }}>
              <T w={7} num align="center" maxFontSizeMultiplier={1.15} c={end ? 'onGo' : 'ink'}>{date.getDate()}</T>
            </Pressable>
          </>
        );
      }} />
    </View>
  );
}

function Check({ kind, range, days, remote, policy, agreed, onAgree, reason, onReason, file, onFile, onRemoveFile, problem }) {
  const { c, t, language, isRTL } = useKit();
  const extra = { minHeight: 68, borderRadius: 14, borderWidth: 2, borderColor: c.line, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 };
  return (
    <View style={{ gap: 12 }}>
      {problem ? <Stop title={t('Your request wasn’t sent')} body={problem === 'offline' ? t('Nothing is lost. Check your connection, then send it again.') : t('Nothing is lost. Try again. If it keeps happening, tell HR.')} /> : null}
      <View>
        <Fact sign={leaveSign(kind)} title={leaveTypeLabel(kind, t)} />
        <Fact sign="days" title={t('{{count}} days', { count: days })} meta={formatRange(...range, language)} />
      </View>
      {remote ? (
        <View style={[extra, { flexDirection: 'column', alignItems: 'stretch', paddingVertical: 14 }]}>
          <T w={7} accessibilityRole="header">{t('Remote work policy')}</T>
          <T c="soft">{policy}</T>
          <Btn small strong={agreed} sign={agreed ? 'tick' : undefined} word={t('I’ve read it and I agree')} onPress={() => onAgree(!agreed)} />
        </View>
      ) : null}
      <View style={extra}>
        <Sign name="edit" size={30} />
        <TextInput value={reason} onChangeText={onReason} multiline placeholder={t('Add a note')} placeholderTextColor={c.soft} accessibilityLabel={t('Add a note')} style={{ flex: 1, minHeight: 60, paddingVertical: 16, fontFamily: 'ReadexPro_500Medium', fontSize: 18, color: c.ink, textAlign: isRTL ? 'right' : 'left' }} />
      </View>
      <View style={[extra, { paddingEnd: 6 }]}>
        <Press onPress={onFile} accessibilityLabel={file ? file.name : [t('Add a photo'), t('Not needed')].join(', ')} style={{ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Sign name="camera" size={30} /><T numberOfLines={1} style={{ flex: 1, fontSize: 18 }}>{file ? file.name : t('Add a photo')}</T>{file ? null : <T c="soft" style={{ paddingEnd: 10 }}>{t('Not needed')}</T>}
        </Press>
        {file ? <Press onPress={onRemoveFile} accessibilityLabel={t('Remove')} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Sign name="cross" size={26} /></Press> : null}
      </View>
    </View>
  );
}

/** Three blocks, filled one after another. */
function Steps({ at }) {
  const { c, t } = useKit();
  return <View accessible accessibilityLabel={t('Step {{n}} of 3', { n: at })} style={{ flexDirection: 'row', gap: 6 }}>{[1, 2, 3].map((n) => <View key={n} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: n <= at ? c.go : c.line }} />)}</View>;
}

/** Asking for leave: one question on a page. `step`: what leave, which days, send it. */
export default function LeaveView({ step, onStep, types, kind, onKind, range = [], onRange, now = Date.now(), remote, agreed, sending, onSubmit, sent, onDone, onBack, sheets, ...check }) {
  const { c, t } = useKit();
  const { bottom } = useSafeAreaInsets();
  const ready = !!range[1];
  const days = ready ? countLeaveDays(...range) : 0;
  const title = step === 1 ? t('What leave?') : step === 2 ? t('Which days?') : t('Send it?');
  return (
    <View style={{ flex: 1 }}>
      <Page flood={!!sent}>
        <Bar title={title} home={step > 1 ? false : undefined} onBack={sending ? undefined : step > 1 ? () => onStep(step - 1) : onBack} />
        <View style={{ paddingHorizontal: M, paddingBottom: 10 }}><Steps at={step} /></View>
        <Scroll key={step} style={{ paddingBottom: 12 }}>
          {step === 1 ? <Kinds types={types} onPick={(type) => { onKind(type); onStep(2); }} /> : step === 2 ? <Which range={range} onRange={onRange} now={now} /> : <Check kind={kind} range={range} days={days} remote={remote} agreed={agreed} {...check} />}
        </Scroll>
        {step === 2 && ready ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: M, paddingBottom: Math.max(14, bottom - 6) }}>
            <View accessible accessibilityLiveRegion="polite" style={{ flex: 1 }}><T s="big" w={7}>{t('{{count}} days', { count: days })}</T>{days > 1 ? <T c="soft">{t('Weekends inside the dates are counted.')}</T> : null}</View>
            <Round size={112} sign="next" word={t('Next')} onPress={() => onStep(3)} />
          </View>
        ) : null}
        {step === 3 ? (
          <View style={{ alignItems: 'center', paddingBottom: Math.max(14, bottom - 6), borderTopWidth: 2, borderTopColor: c.line, paddingTop: 8 }}>
            <Round size={120} busy={sending} sign="tick" word={sending ? t('Sending…') : t('Send')} onPress={sending || (remote && !agreed) ? undefined : onSubmit} />
          </View>
        ) : null}
      </Page>
      {sent ? <Flood last from={sent.from} word={t('Request sent')} still={sent.still} onDone={onDone} /> : null}
      {sheets}
    </View>
  );
}
