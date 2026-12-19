/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { formatDay } from '../../format';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Avatar, Card, Icon, Priority, Status, Txt } from '../../ui';
import { dueState, overdueCount, percent } from './logic';

export function Bar({ value, tone = 'brand' }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.sunken }}>
      <View style={{ width: `${Math.min(100, Math.max(0, value))}%`, height: 6, borderRadius: 3, backgroundColor: c[tone] }} />
    </View>
  );
}

/** Wording of dates and states, shared by every card. */
export function useWords() {
  const { t, language } = useT();
  const day = (value, options) => formatDay(value, language, options);
  const dueText = (item, now) => {
    const state = dueState(item, now);
    if (state === 'none') return { text: t('No due date'), tone: 'ink2' };
    if (state === 'overdue') return { text: t('Overdue · due {{day}}', { day: day(item.due) }), tone: 'alert' };
    if (state === 'today') return { text: item.time ? t('Due today · {{time}}', { time: item.time }) : t('Due today'), tone: 'warn' };
    return { text: t('Due {{day}}', { day: day(item.due) }), tone: 'ink2' };
  };
  const statusOf = (task, now) => {
    if (dueState(task, now) === 'overdue') return { label: t('Overdue'), tone: 'alert' };
    return { open: { label: t('Open'), tone: 'neutral' }, working: { label: t('Working'), tone: 'accent' }, completed: { label: t('Completed'), tone: 'ok' }, cancelled: { label: t('Cancelled'), tone: 'neutral' } }[task.status];
  };
  const projectTag = (project, tasks, now) => {
    const late = overdueCount(project, tasks, now);
    if (late) return { label: t('{{count}} overdue', { count: late }), tone: 'alert' };
    return project.health === 'at_risk' ? { label: t('At risk'), tone: 'warn' } : { label: t('On track'), tone: 'ok', quiet: true };
  };
  const projectSub = (project) => (project.due
    ? t('{{title}} · {{kind}} {{day}}', { title: project.title, kind: project.dueKind === 'handover' ? t('handover') : t('go-live'), day: day(project.due) })
    : project.title);
  const progressText = (project) => t('{{done}} of {{total}} tasks · {{percent}}%', { done: project.done, total: project.total, percent: percent(project) });
  return { t, language, day, dueText, statusOf, projectTag, projectSub, progressText };
}

export function TaskCard({ task, project, people, now, onPress }) {
  const { c } = useTheme();
  const { dueText, statusOf } = useWords();
  const late = dueState(task, now) === 'overdue';
  const due = dueText(task, now);
  const status = statusOf(task, now);
  const person = people.find((p) => p.id === task.assignee);
  return (
    <PressableScale onPress={onPress} scaleTo={0.99} accessibilityLabel={`${task.title}, ${due.text}`}>
      <Card style={late ? { borderStartWidth: 3, borderStartColor: c.alert } : null}>
        <View style={{ gap: SPACE.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
            <Priority level={task.priority} />
            <Txt s="mono" c="ink2" ltr style={{ flexShrink: 1 }} numberOfLines={1}>{task.id}</Txt>
            <View style={{ flex: 1 }} />
            {late || task.status === 'open' ? null : <Status label={status.label} tone={status.tone} />}
          </View>
          <Txt s="headline">{task.title}</Txt>
          {project ? (
            <View style={{ flexDirection: 'row', gap: SPACE.sm, alignItems: 'center' }}>
              <Icon name="briefcase-outline" size={16} c="ink3" />
              <Txt s="bodyM" c="ink2" style={{ flex: 1 }}>{`${project.customer} · ${project.title}`}</Txt>
            </View>
          ) : null}
          <View style={{ height: 1, backgroundColor: c.line }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
            <Icon name="calendar-outline" size={16} c={due.tone === 'ink2' ? 'ink3' : due.tone} />
            <Txt s="label" c={due.tone} style={{ flex: 1 }}>{due.text}</Txt>
            {person ? <Avatar initials={person.initials} size={28} tint /> : null}
          </View>
        </View>
      </Card>
    </PressableScale>
  );
}

export function ProjectProgress({ project, stacked }) {
  const { progressText } = useWords();
  const text = <Txt s="bodyS" c="ink2">{progressText(project)}</Txt>;
  return (
    <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'stretch' : 'center', gap: stacked ? SPACE.sm : SPACE.md }}>
      <View style={{ flexDirection: 'row', flex: stacked ? undefined : 1 }}><Bar value={percent(project)} tone={project.health === 'at_risk' ? 'warn' : 'brand'} /></View>
      {text}
    </View>
  );
}

