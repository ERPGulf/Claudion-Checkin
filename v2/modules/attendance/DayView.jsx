/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { SPACE, useTheme } from '../../theme';
import { useT } from '../../strings';
import { formatClock, formatDay } from '../../format';
import { Appear, Button, Card, Empty, Header, Row, Screen, SectionHead, SkeletonList, Stat, Status, Txt } from '../../ui';
import { formatDuration } from './day';
import { LOADED, PlaceCard, PunchList, usePrevious } from './parts';

/**
 * One day. `day` comes from buildDays, `punches` are PunchList items. `status`, `place`,
 * `verified` (punches known to be inside the place) and `breakMinutes` are left out when unknown.
 */
export default function DayView({ date, day, loading, status, place, punches = [], breakMinutes, verified, onOpenPunch, onCorrect, onBack }) {
  const { c } = useTheme();
  const { t, language } = useT();
  // The day replaces the skeleton with a fade; opened from History it is there at the first paint.
  const painted = !!usePrevious(true);
  const title = formatDay(date, language, { weekday: true, year: date.getFullYear() !== new Date().getFullYear() });
  const header = <Header title={title} subtitle={[place, status && `${status.label.charAt(0).toLowerCase()}${status.label.slice(1)}`].filter(Boolean).join(' · ')} onBack={onBack} />;
  if (!day) return <Screen header={header}>{loading ? <SkeletonList rows={3} /> : <Empty icon="calendar-outline" title={t('No punches on this day')} body={t('Your check-ins and check-outs show up here.')} />}</Screen>;
  return (
    <Screen header={header}>
      <Appear initial={painted} {...LOADED} style={{ gap: SPACE.lg }}>
        <Card style={{ gap: SPACE.lg }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm }}>
            <View accessible style={{ gap: 2 }}>
              <Txt s="caption" c="ink2">{t('Worked')}</Txt>
              <Txt s="numL">{day.minutes ? formatDuration(day.minutes, t) : '—'}</Txt>
            </View>
            {status ? <Status label={status.label} tone={status.tone} style={{ alignSelf: 'center' }} /> : null}
          </View>
          <View style={{ height: 1, backgroundColor: c.line }} />
          <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>
            <Stat label={t('Check in')} value={formatClock(day.from) || '—'} />
            <Stat label={t('Check out')} value={(!day.open && formatClock(day.to)) || '—'} />
            {breakMinutes != null ? <Stat label={t('Break')} value={breakMinutes} unit={t('min')} /> : null}
          </Row>
        </Card>
        <SectionHead title={t('Punches')} count={punches.length} />
        <PunchList items={punches} onOpen={onOpenPunch} />
        {verified ? <PlaceCard state="verified" title={t('All punches inside {{place}}', { place })} meta={t('{{done}} of {{all}} verified', { done: verified, all: punches.length })} /> : null}
        {onCorrect ? <Button kind="secondary" icon="create-outline" label={t('Request a correction')} onPress={onCorrect} /> : null}
      </Appear>
    </Screen>
  );
}
