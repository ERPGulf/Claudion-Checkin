/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { format } from 'date-fns';
import PressableScale from '../../../components/common/PressableScale';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { useT } from '../../strings';
import { formatDay } from '../../format';
import { Appear, Banner, Bone, Button, Card, Empty, Header, IconButton, ListRow, ModuleHeader, Result, Row, Screen, SectionHead, SkeletonList, Stat, Status, Txt } from '../../ui';
import { daySpan, dayStatus, formatDuration, monthKey, weekdayName } from './day';
import { LOADED, usePrevious } from './parts';

const FULL = 52;

/** Hours of one week as seven bars. Without a target the longest day is the full height. */
function WeekChart({ bars, dayTarget }) {
  const { c } = useTheme();
  const { t, language } = useT();
  const scale = dayTarget || Math.max(480, ...bars.map(({ minutes }) => minutes));
  const look = {
    today: { height: FULL, backgroundColor: c.accentSurface, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.accent },
    worked: { backgroundColor: c.accent },
    late: { backgroundColor: c.warn },
    upcoming: { height: FULL, backgroundColor: c.sunken },
    off: { height: 4, borderRadius: 2, backgroundColor: c.line },
  };
  return (
    <View>
      {dayTarget ? (
        <View accessible={false} style={{ position: 'absolute', top: 64 - FULL, start: 0, end: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({ length: 64 }, (_, i) => <View key={i} style={{ width: 3, height: 1, backgroundColor: c.ink3 }} />)}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row' }}>
        {bars.map(({ key, weekday, minutes, kind }) => (
          <View key={key} accessible accessibilityLabel={[weekdayName(weekday, language), minutes ? formatDuration(minutes, t) : null, kind === 'late' ? t('Late') : null].filter(Boolean).join(', ')} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <View style={{ height: 64, justifyContent: 'flex-end' }}>
              <View style={[{ width: 24, borderRadius: 6, height: Math.min(64, Math.max(4, (minutes / scale) * FULL)) }, look[kind]]} />
            </View>
            <Txt s={kind === 'today' ? 'badge' : 'caption'} c={kind === 'today' ? 'accent' : 'ink3'} align="center" numberOfLines={1} maxFontSizeMultiplier={1.2}>{weekdayName(weekday, language)}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

function Legend() {
  const { c } = useTheme();
  const { t } = useT();
  const item = (label, style) => (
    <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={[{ width: 10, height: 10, borderRadius: 4 }, style]} />
      <Txt s="caption" c="ink2">{label}</Txt>
    </View>
  );
  return (
    <View accessible={false} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.lg }}>
      {item(t('On time'), { backgroundColor: c.accent })}
      {item(t('Late'), { backgroundColor: c.warn })}
      {item(t('Upcoming'), { backgroundColor: c.sunken, borderWidth: 1, borderColor: c.lineStrong })}
    </View>
  );
}

/** Hours from midnight. A check-out after midnight goes past 24. */
const hourOf = (day, at) => (at - day.date.getTime()) / 3600000;

function DayRow({ day, now, hours, range, today, last, onPress }) {
  const { c } = useTheme();
  const { t, language } = useT();
  const status = dayStatus(day, hours, t);
  const [first, width] = range;
  const at = (hour) => `${Math.min(100, Math.max(0, ((hour - first) / width) * 100))}%`;
  const bar = (from, to, colour) => <View style={{ position: 'absolute', top: 0, height: 6, borderRadius: 2, start: at(from), width: `${Math.max(2, ((to - from) / width) * 100)}%`, backgroundColor: c[colour] }} />;
  const from = day.from || day.to;
  const until = day.to || (day.open ? now : day.from);
  const worked = day.minutes ? formatDuration(day.minutes, t) : null;
  const span = daySpan(day, t);
  return (
    <View>
      <PressableScale onPress={onPress} scaleTo={0.99} accessibilityLabel={[formatDay(day.date, language, { weekday: true }), span, worked, status?.label].filter(Boolean).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md }}>
        <View style={{ minWidth: 36, alignItems: 'center' }}>
          <Txt s="caption" c="ink3" align="center">{weekdayName(day.date.getDay(), language)}</Txt>
          <Txt s="numM" c={today ? 'accent' : 'ink'} align="center">{day.date.getDate()}</Txt>
        </View>
        <View style={{ flex: 1, gap: SPACE.sm }}>
          <Txt s="bodyM">{span}</Txt>
          <View style={{ height: 6, borderRadius: 2, maxWidth: 160, backgroundColor: c.sunken }}>
            {hours ? bar(hours.from, hours.to, 'lineStrong') : null}
            {from ? bar(hourOf(day, from), hourOf(day, until), day.open ? 'accent' : status && !status.unsent ? status.tone : 'accent') : null}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6, flexShrink: 1 }}>
          {worked ? <Txt s="label">{worked}</Txt> : null}
          {status ? <Status label={status.label} tone={status.tone} style={{ alignSelf: 'flex-end' }} /> : null}
        </View>
      </PressableScale>
      {last ? null : <View style={{ height: 1, marginStart: 64, backgroundColor: c.line }} />}
    </View>
  );
}

/** One timeline for the whole list: 07:00 to 20:30 as designed, wider when a day needs it. */
function rangeOf(days, now) {
  const hours = days.flatMap((day) => [day.from || day.to, day.to || (day.open ? now : day.from)].filter(Boolean).map((at) => hourOf(day, at)));
  const first = Math.min(7, ...hours.map(Math.floor));
  return [first, Math.max(20.5, ...hours.map(Math.ceil)) - first];
}

/** Saved days without a connection (D11): hours, then the days. */
function SavedDays({ title, days, hours, place, onOpen }) {
  const { t, language } = useT();
  if (!days.length) return null;
  return (
    <>
      <SectionHead title={title} />
      <Card flush>
        {days.map((day, i) => {
          const status = dayStatus(day, hours, t);
          return (
            <ListRow
              key={day.key} icon="calendar-outline" tone={status?.late ? 'warn' : 'neutral'} title={formatDay(day.date, language, { weekday: true })}
              meta={[daySpan(day, t), place, status?.unsent ? status.label : null].filter(Boolean).join(' · ')} value={day.minutes ? formatDuration(day.minutes, t) : undefined}
              onPress={() => onOpen(day)} last={i === days.length - 1}
            />
          );
        })}
      </Card>
    </>
  );
}

/**
 * Attendance history. `state`: 'loading' | 'error' | 'empty' | 'ready' | 'offline'. `hours` is the
 * shift ({ start, end }); without it nothing about lateness, target or overtime is shown.
 * `month`, `stats` and `days` describe the month on screen; `saved` the days kept for offline.
 */
export default function HistoryView({
  state, tabbed, place, dayPlace, now, hours, month, onPrevious, onNext, week, stats, days = [], count = days.length, stale, loadingOlder,
  updated, saved, onOpen, onRetry, onBack, refreshing, onRefresh,
}) {
  const { c } = useTheme();
  const { t, language } = useT();
  // What replaces the skeleton or another state fades in; at the first paint it just shows.
  const last = usePrevious(state);
  const lastStats = usePrevious(stats);
  const loaded = { initial: last !== undefined, ...LOADED };
  const subtitle = [t('History'), state === 'offline' ? (updated && t(`updated ${updated.when}, {{time}}`, updated)) : state === 'ready' ? place : null].filter(Boolean).join(' · ');
  const header = tabbed ? <ModuleHeader title={t('Attendance')} subtitle={subtitle} /> : <Header title={t('Attendance')} subtitle={subtitle} onBack={onBack} />;
  const page = { tabbed, header, refreshing, onRefresh };

  if (state === 'loading') return <Screen {...page}>{[0, 1, 2].map((i) => <SkeletonList key={i} rows={3} />)}</Screen>;
  if (state === 'error') {
    return (
      <Screen {...page}>
        <Result tone="warn" icon="warning-outline" title={t('Couldn’t load your history')} body={t('Check your connection, then try again. Punches saved on this phone are safe.')} />
        <Button kind="secondary" icon="refresh-outline" label={t('Try again')} onPress={onRetry} />
      </Screen>
    );
  }
  if (state === 'empty') return <Screen {...page}><Appear {...loaded}><Empty icon="calendar-outline" title={t('No attendance yet')} body={t('Your check-ins and check-outs show up here.')} /></Appear></Screen>;

  if (state === 'offline') {
    const total = saved.week.reduce((sum, day) => sum + day.minutes, 0);
    const h = Math.floor(total / 60);
    return (
      <Screen {...page}>
        <Banner tone="offline" title={t('You’re offline')} body={updated ? t(`Showing what was saved ${updated.when} at {{time}}. It updates when you’re back online.`, updated) : t('Showing the punches saved on this phone. The rest comes back when you’re online.')} />
        <Appear {...loaded} style={{ gap: SPACE.lg }}>
          <Row gap={SPACE.lg}>
            <Stat label={t('This week')} value={h} unit={t('h {{m}} m', { m: String(Math.floor(total % 60)).padStart(2, '0') })} />
            <Stat label={t('Days worked')} value={saved.week.filter(({ from, to }) => from || to).length} />
          </Row>
          <SavedDays title={t('This week')} days={saved.week} hours={hours} place={dayPlace} onOpen={onOpen} />
          <SavedDays title={t('Earlier')} days={saved.earlier} hours={hours} place={dayPlace} onOpen={onOpen} />
        </Appear>
      </Screen>
    );
  }

  const name = t(format(month, 'MMMM'));
  const monthHours = hours ? { from: parseInt(hours.start, 10), to: parseInt(hours.end, 10), ...hours } : null;
  const range = rangeOf(days, now);
  const line = <View style={{ height: 1, backgroundColor: c.line }} />;
  // Another month, or days that come after the page: those parts fade in again.
  const again = { initial: last === 'ready', ...LOADED };
  const m = monthKey(month);
  return (
    <Screen {...page}>
      <Appear {...loaded} style={{ gap: SPACE.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
          <IconButton icon="chevron-back" label={t('Previous month')} disabled={!onPrevious} onPress={onPrevious} />
          <Txt s="heading" align="center" accessibilityRole="header" accessibilityLiveRegion="polite" style={{ flex: 1 }}>{`${name} ${month.getFullYear()}`}</Txt>
          <IconButton icon="chevron-forward" label={t('Next month')} disabled={!onNext} onPress={onNext} />
        </View>

        {stale ? <Banner tone="warn" title={t('Couldn’t refresh')} body={t('Showing saved records. Pull down to try again.')} /> : null}

        {week || stats ? (
          <Appear key={`sum${m}`} {...again}>
            <Card style={{ gap: SPACE.lg }}>
              {week ? (
                <View style={{ gap: 14 }}>
                  <View style={{ gap: 2 }}>
                    <Txt s="label" c="ink2">{t('This week')}</Txt>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
                      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}>
                        <Txt s="numL">{formatDuration(week.minutes, t)}</Txt>
                        {week.target ? <Txt s="bodyS" c="ink3">{t('of {{hours}} h', { hours: week.target / 60 })}</Txt> : null}
                      </View>
                      {week.target ? <Status tone="accent" label={t('{{percent}}% of target', { percent: Math.round((week.minutes / week.target) * 100) })} style={{ alignSelf: 'center' }} /> : null}
                    </View>
                  </View>
                  <WeekChart bars={week.bars} dayTarget={week.dayTarget} />
                  {hours ? <Legend /> : null}
                </View>
              ) : null}
              {week && stats ? line : null}
              {stats === 'loading' ? <Row gap={SPACE.lg}>{[0, 1].map((i) => <Bone key={i} width="38%" height={40} />)}</Row> : null}
              {stats && stats !== 'loading' ? (
                <Appear initial={last === 'ready' && lastStats === 'loading'} {...LOADED}>
                  <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>{stats.map((stat) => <Stat key={stat.label} {...stat} />)}</Row>
                </Appear>
              ) : null}
            </Card>
          </Appear>
        ) : null}

        <SectionHead title={name} count={days.length ? t('{{count}} days', { count }) : undefined} />
        {days.length || !loadingOlder ? (
          <Appear key={`${m}${days.length ? 'days' : 'none'}`} {...again}>
            {days.length ? (
              <Card flush>
                {days.map((day, i) => <DayRow key={day.key} day={day} now={now} hours={monthHours} range={range} today={day.date.toDateString() === new Date(now).toDateString()} last={i === days.length - 1} onPress={() => onOpen(day)} />)}
              </Card>
            ) : <Empty title={t('No attendance in {{month}}', { month: name })} body={t('Your check-ins and check-outs show up here.')} />}
          </Appear>
        ) : null}
        {loadingOlder ? <SkeletonList rows={days.length ? 1 : 3} /> : null}
      </Appear>
    </Screen>
  );
}
