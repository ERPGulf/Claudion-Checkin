/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { formatClock, formatDay } from '../../format';
import { tick } from '../../ui';
import { dayKey, daySpan, dayStatus, formatDuration, monthKey, weekdayName } from '../attendance/day';
import { Bar, Btn, M, On, Page, Press, Scroll, Sign, Stop, T, Triangle, useKit } from './kit';

/** The month as everybody knows it from a wall. `render(date, size)` draws a day. */
export function Month({ month, onPrevious, onNext, render }) {
  const { t, language } = useKit();
  const size = Math.floor((useWindowDimensions().width - 2 * M) / 7);
  const [year, index] = [month.getFullYear(), month.getMonth()];
  const cells = [...Array(month.getDay()).fill(null), ...Array.from({ length: new Date(year, index + 1, 0).getDate() }, (_, i) => new Date(year, index, i + 1))];
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(7 * i, 7 * i + 7));
  const turn = (sign, label, onPress) => (onPress
    ? <Press onPress={onPress} accessibilityLabel={label} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}><Sign name={sign} size={30} /></Press>
    : <View style={{ width: 52, height: 52 }} />);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: 6 }}>
        {turn('back', t('Previous month'), onPrevious)}
        <T s="word" w={7} align="center" accessibilityLiveRegion="polite" style={{ flex: 1 }}>{`${t(format(month, 'MMMM'))} ${year}`}</T>
        {turn('next', t('Next month'), onNext)}
      </View>
      <View style={{ flexDirection: 'row' }}>{[0, 1, 2, 3, 4, 5, 6].map((day) => <T key={day} align="center" c="soft" maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ width: size, fontSize: language === 'ar' ? 13 : 15 }}>{weekdayName(day, language)}</T>)}</View>
      {weeks.map((week, i) => <View key={i} style={{ flexDirection: 'row' }}>{week.map((date, j) => <View key={j} style={{ width: size, height: size + 2, alignItems: 'center', justifyContent: 'center' }}>{date ? render(date, size) : null}</View>)}</View>)}
    </View>
  );
}

/** One day: a full disc is a day you worked, a triangle a day to look at. */
function Day({ date, size, record, nothing, status, today, future, on, onPress }) {
  const { c, t, language } = useKit();
  const d = size - (on ? 14 : 8);
  const look = status && ['warn', 'alert'].includes(status.tone);
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: on, disabled: future }} disabled={future} onPress={onPress} hitSlop={2}
      accessibilityLabel={[formatDay(date, language, { weekday: true }), record ? daySpan(record, t) : future ? null : nothing, status?.label].filter(Boolean).join(', ')}
      style={{ width: size - 3, height: size - 3, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 3 : 0, borderColor: c.ink }}
    >
      <View style={{ width: d, height: d, borderRadius: d / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: today ? c.go : record ? c.time : 'transparent' }}>
        <T w={record || today ? 7 : 5} num align="center" maxFontSizeMultiplier={1.15} c={today ? 'onGo' : record ? 'onPlate' : 'soft'}>{date.getDate()}</T>
      </View>
      {look ? <View pointerEvents="none" style={{ position: 'absolute', top: -5, end: -4 }}><Triangle size={21} /></View> : null}
    </Pressable>
  );
}

function Punch({ sign, word, time, missing }) {
  const { t } = useKit();
  return (
    <View accessible style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {missing ? <Triangle size={44} /> : <Sign name={sign} size={44} />}
      <View style={{ flex: 1 }}><T c="soft">{word}</T><T s="big" w={7} num={!!time} style={time ? null : { fontSize: 19, lineHeight: 35 }}>{time ? formatClock(time) : missing ? t('No record') : '–'}</T></View>
    </View>
  );
}

/**
 * My days: the month, and one day of it below. The props are those of attendance/HistoryView. `hours` (the shift) is
 * known only in sample builds, so a release never says that somebody was late. `onFix`: ask for a correction.
 */
export default function DaysView({ state, now, hours, month, onPrevious, onNext, days = [], stale, loadingOlder, onOpen, onFix, onRetry, onBack, refreshing, onRefresh }) {
  const { t, language } = useKit();
  const { bottom } = useSafeAreaInsets();
  const [picked, setPicked] = useState(null);
  const current = monthKey(month) === monthKey(now);
  // Until a day of this month is tapped: today, or the last day worked.
  const key = picked?.startsWith(monthKey(month)) ? picked : current ? dayKey(now) : days[0]?.key || dayKey(month);
  const day = days.find((item) => item.key === key);
  const status = day && dayStatus(day, hours, t);
  const look = status && ['warn', 'alert'].includes(status.tone);
  const check = days.filter((item) => ['warn', 'alert'].includes(dayStatus(item, hours, t)?.tone)).length;
  const known = ['ready', 'offline', 'empty'].includes(state);
  // A day without a record is only "No record" when the server's whole month is here.
  const partial = state === 'offline' || stale;
  const nothing = partial ? t('Not saved on this phone') : loadingOlder ? t('Wait a moment') : t('No record');
  const count = (value, word, mark) => <View accessible style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>{mark}<T s="big" w={7} num>{value}</T><T style={{ flexShrink: 1 }}>{word}</T></View>;
  return (
    <Page>
      <Bar title={t('My days')} onBack={onBack} />
      <Scroll refreshing={refreshing} onRefresh={onRefresh} style={{ paddingBottom: 14, gap: 8 }}>
        {state === 'offline' ? <Stop title={t('No internet')} body={t('You see what was saved on this phone.')} /> : null}
        {state === 'error' || stale ? <Stop title={t("This didn't load")} body={t('Check your connection and try again.')} action={t('Try again')} onAction={onRetry} /> : null}
        {known && !partial && !loadingOlder ? (
          <View style={{ flexDirection: 'row', gap: 12, minHeight: 44 }}>
            {count(days.filter(({ from, to }) => from || to).length, t('Days worked'), <Sign name="days" size={34} />)}
            {check ? count(check, t('to check'), <Triangle size={34} />) : null}
          </View>
        ) : null}
        {state === 'loading' || (loadingOlder && !partial) ? <T c="soft" accessibilityLiveRegion="polite">{t('Wait a moment')}</T> : null}
        <Month
          month={month} onPrevious={onPrevious} onNext={onNext}
          render={(date, size) => {
            const id = dayKey(date);
            const record = days.find((item) => item.key === id);
            return <Day date={date} size={size} record={record} nothing={nothing} status={record && dayStatus(record, hours, t)} today={id === dayKey(now)} future={date > now} on={id === key} onPress={() => { tick(); setPicked(id); }} />;
          }}
        />
      </Scroll>
      {known ? (
        <On teal>
          <Panel>
            <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}>
              <T s="big" w={7} accessibilityRole="header">{formatDay(`${key}T00:00:00`, language, { weekday: true })}</T>
              {look ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Triangle size={30} /><T s="word" w={7} c="warn">{status.label}</T></View> : day?.minutes >= 1 ? <T s="word" w={7} c="go">{formatDuration(day.minutes, t)}</T> : null}
            </View>
            {day ? (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Punch sign="in" word={t('In')} time={day.from} missing={!day.from} />
                <Punch sign="out" word={t('Out')} time={day.to} missing={day.missingOut} />
              </View>
            ) : <T s="word">{nothing}</T>}
            <View style={{ flexDirection: 'row', gap: 10, paddingBottom: Math.max(4, bottom - 12) }}>
              {day ? <Btn small sign="list" word={t('All times')} onPress={() => onOpen(day)} style={{ flex: 1 }} /> : null}
              {onFix ? <Btn small sign="edit" word={t('Something wrong?')} onPress={onFix} style={{ flex: 1.3 }} /> : null}
            </View>
          </Panel>
        </On>
      ) : null}
    </Page>
  );
}

function Panel({ children }) {
  const { c } = useKit();
  return <View style={{ backgroundColor: c.ground, paddingHorizontal: M, paddingTop: 14, paddingBottom: 12, gap: 12 }}>{children}</View>;
}
