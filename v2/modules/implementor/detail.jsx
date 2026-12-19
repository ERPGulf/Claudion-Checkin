/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { View } from 'react-native';
import { SPACE } from '../../theme';
import { hapticsMessage } from '../../../utils/HapticsMessage';
import { Appear, Avatar, Banner, Button, Card, DetailCard, Dialog, Header, IconButton, ListRow, OptionSheet, Priority, Row, Screen, SectionHead, Sheet, Status, Steps, TextField, Txt } from '../../ui';
import { DateField } from './forms';
import { checkMilestone, checkNote, daysBetween, dueState, isOpen, nextDays, dayLabel, percent, PRIORITIES } from './logic';
import { Bar, useWords } from './parts';

const pad = { paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.xl };

function NoteSheet({ visible, onClose, draft = '', onSubmit }) {
  const { t } = useWords();
  const [text, setText] = useState(draft);
  const [error, setError] = useState('');
  const send = () => { const found = checkNote(text, t); setError(found); if (!found) { onSubmit(text); setText(''); } };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Add a work note')} footer={<View style={{ paddingBottom: SPACE.lg }}><Button label={t('Add note')} icon="checkmark" onPress={send} /></View>}>
      <View style={pad}>
        <TextField label={t('Note')} multiline value={text} onChangeText={(x) => { setText(x); setError(''); }} error={error} hint={t('Everyone on the project can read it. Notes can’t be changed later.')} />
      </View>
    </Sheet>
  );
}

/** T4, with T10 (note), T11 (change) and T12 (delete) as `sheet`. */
export function TaskDetailView({ task, project, people, now, sheet, noteDraft, onSheet, onBack, onStatus, onPriority, onDue, onAssignee, onNote, onDelete }) {
  const { t, language, day, statusOf } = useWords();
  if (!task) return <Screen header={<Header onBack={onBack} />}><Txt c="ink2">{t('This task no longer exists.')}</Txt></Screen>;
  const person = people.find((p) => p.id === task.assignee);
  const creator = people.find((p) => p.id === task.createdBy);
  const status = statusOf(task, now);
  const late = dueState(task, now) === 'overdue';
  const days = late ? daysBetween(task.due, now) : 0;
  const dueLine = [day(task.due, { weekday: true }), task.time].filter(Boolean).join(' · ');
  const priorityNames = { urgent: t('Urgent'), high: t('High'), medium: t('Medium'), low: t('Low') };
  const statusNames = { open: t('Open'), working: t('Working'), completed: t('Completed'), cancelled: t('Cancelled') };
  const relative = (value) => { const gap = daysBetween(value, now); return gap === 0 ? t('Today') : gap === 1 ? t('Yesterday') : day(value); };
  const done = !isOpen(task.status);
  const close = () => onSheet(null);
  const setStatus = (value) => {
    if (value !== task.status && value === 'completed') hapticsMessage('success');
    onStatus(value);
  };
  const rows = [
    [t('Assigned to'), person ? <Row><Avatar initials={person.initials} size={32} tint /><Txt s="bodyM">{person.name}</Txt></Row> : t('Nobody')],
    [t('Due'), task.due ? <Txt s="bodyM" c={late ? 'alert' : 'ink'}>{late ? t('{{day}} · {{count}} days overdue', { day: dueLine, count: days }) : dueLine}</Txt> : t('No due date')],
    [t('Project'), project ? `${project.customer} · ${project.title}` : ''],
    [t('Urgency'), priorityNames[task.priority]],
    [t('Created'), `${creator?.name || ''} · ${day(task.created)}`],
  ];
  return (
    <>
      <Screen
        header={<Header title={t('Task')} subtitle={`${task.id} · ${project?.customer || ''}`} onBack={onBack} end={<IconButton icon="ellipsis-horizontal" label={t('Change this task')} onPress={() => onSheet('change')} />} />}
        footer={(
          <Row>
            <Button kind="secondary" label={t('Add note')} icon="chatbubble-ellipses-outline" onPress={() => onSheet('note')} style={{ flex: 1 }} />
            {done ? <Button kind="secondary" label={t('Reopen')} icon="refresh" onPress={() => setStatus('open')} style={{ flex: 1 }} />
              : <Button label={t('Complete')} icon="checkmark" onPress={() => setStatus('completed')} style={{ flex: 1 }} />}
          </Row>
        )}
      >
        <Card>
          <View style={{ gap: SPACE.md }}>
            <Row style={{ justifyContent: 'space-between' }}><Priority level={task.priority} /><Appear when={status.label} initial={false} rise={4} accessibilityLiveRegion="polite"><Status label={status.label} tone={status.tone} /></Appear></Row>
            <Txt s="title">{task.title}</Txt>
            {task.description ? <Txt c="ink2">{task.description}</Txt> : null}
          </View>
        </Card>
        <DetailCard rows={rows} />
        <SectionHead title={t('Work notes')} count={task.notes.length} />
        <Card>
          {task.notes.length ? (
            <Steps items={task.notes.map((note) => {
              const author = people.find((p) => p.id === note.by);
              return { icon: 'chatbubble-ellipses-outline', tone: note.by === 'khalid' ? 'brand' : 'neutral', title: author?.name || '', time: relative(note.date), meta: `“${note.text}”` };
            })}
            />
          ) : <Txt c="ink2">{t('No notes yet.')}</Txt>}
        </Card>
      </Screen>
      <NoteSheet visible={sheet === 'note'} onClose={close} draft={noteDraft} onSubmit={(text) => { onNote(text); close(); }} />
      <Sheet visible={sheet === 'change'} onClose={close} title={t('Change this task')}>
        <View style={pad}>
          <Card flush>
            <ListRow icon="sync-outline" title={t('Status')} value={statusNames[task.status]} onPress={() => onSheet('status')} />
            <ListRow icon="calendar-outline" title={t('Due date')} value={task.due ? day(task.due, { weekday: true }) : ''} onPress={() => onSheet('due')} />
            <ListRow icon="person-outline" title={t('Assigned to')} value={person?.name} onPress={() => onSheet('assignee')} />
            <ListRow icon="flag-outline" title={t('Urgency')} value={priorityNames[task.priority]} onPress={() => onSheet('priority')} />
            <ListRow icon="trash-outline" tone="alert" title={t('Delete task')} titleTone="alert" chevron={false} last onPress={() => onSheet('delete')} />
          </Card>
        </View>
      </Sheet>
      <OptionSheet visible={sheet === 'status'} onClose={close} title={t('Status')} value={task.status} options={Object.entries(statusNames).map(([value, label]) => ({ value, label }))} onSelect={setStatus} />
      <OptionSheet visible={sheet === 'due'} onClose={close} title={t('Due date')} value={task.due} options={nextDays(now).map((value) => ({ value, label: dayLabel(value, language) }))} onSelect={onDue} />
      <OptionSheet visible={sheet === 'assignee'} onClose={close} title={t('Assigned to')} value={task.assignee} options={people.map((p) => ({ value: p.id, label: p.name }))} onSelect={onAssignee} />
      <OptionSheet visible={sheet === 'priority'} onClose={close} title={t('Urgency')} value={task.priority} options={PRIORITIES.map((value) => ({ value, label: priorityNames[value] }))} onSelect={onPriority} />
      <Dialog
        visible={sheet === 'delete'} icon="trash-outline" tone="alert" title={t('Delete this task?')}
        body={t('“{{title}}” will be permanently deleted. This can’t be undone.', { title: task.title })}
        cancel={{ label: t('Keep it'), onPress: () => onSheet('change') }} confirm={{ label: t('Delete'), kind: 'danger', onPress: onDelete }}
      />
    </>
  );
}

function MilestoneSheet({ visible, onClose, project, now, initial, onSubmit }) {
  const { t } = useWords();
  const [v, setV] = useState({ title: '', start: '', due: '', percent: '', ...initial });
  const [errors, setErrors] = useState({});
  const set = (key) => (value) => { setV((old) => ({ ...old, [key]: value })); setErrors((old) => ({ ...old, [key]: undefined })); };
  const covered = project.milestones.reduce((sum, m) => sum + (m.percent || 0), 0);
  const total = covered + (Number(v.percent) || 0);
  const send = () => { const found = checkMilestone(v, t); setErrors(found); if (!Object.keys(found).length) onSubmit(v); };
  return (
    <Sheet visible={visible} onClose={onClose} title={t('New milestone')} subtitle={project.customer} footer={<View style={{ paddingBottom: SPACE.lg }}><Button label={t('Add milestone')} icon="checkmark" onPress={send} /></View>}>
      <View style={[pad, { gap: SPACE.lg, paddingTop: SPACE.sm }]}>
        <TextField label={t('Title')} value={v.title} onChangeText={set('title')} error={errors.title} />
        <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><DateField label={t('Start')} value={v.start} now={now} onChange={set('start')} /></View>
          <View style={{ flex: 1 }}><DateField label={t('Due')} value={v.due} now={now} error={errors.due} onChange={set('due')} /></View>
        </Row>
        <TextField label={t('Payment')} value={String(v.percent)} onChangeText={(x) => set('percent')(x.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" ltr error={errors.percent} hint={t('Percent of the project price. Leave empty if none.')} />
        {total > 100 ? <Banner tone="warn" title={t('Payments add up to {{percent}}%', { percent: total })} body={t('The other {{count}} milestones already cover {{covered}}%. You can still save and correct them later.', { count: project.milestones.length, covered })} /> : null}
      </View>
    </Sheet>
  );
}

/** T7, with T14 (milestone) as `sheet`. */
export function ProjectDetailView({ project, tasks, people, now, sheet, milestoneDraft, onSheet, onBack, onTask, onNewTask, onAllTasks, onMilestone }) {
  const { t, day, projectTag, dueText } = useWords();
  if (!project) return <Screen header={<Header onBack={onBack} />}><Txt c="ink2">{t('This project no longer exists.')}</Txt></Screen>;
  const tag = projectTag(project, tasks, now);
  const next = tasks.filter((task) => task.projectId === project.id && isOpen(task.status)).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).slice(0, 2);
  const stage = { active: t('Active'), 'go-live': t('Go-live'), hypercare: t('Hypercare'), amc: t('AMC') }[project.stage];
  const late = tag.tone === 'alert';
  const milestoneMeta = (m) => [m.done ? t('Done {{day}}', { day: day(m.due) }) : m.due ? t('Due {{day}}', { day: day(m.due) }) : t('No due date'), m.percent != null ? `${m.percent}%` : null, m.paid ? t('paid') : null].filter(Boolean).join(' · ');
  return (
    <>
      <Screen header={<Header title={project.customer} subtitle={`${project.title} · ${project.id}`} onBack={onBack} />} footer={<Button label={t('New task')} icon="add" onPress={onNewTask} />}>
        <Card>
          <View style={{ gap: SPACE.md }}>
            <Row style={{ justifyContent: 'space-between' }}><Status label={late ? tag.label : stage} tone={late ? 'alert' : 'ok'} /><Txt s="label" c="ink2">{t('{{done}} of {{total}} tasks', { done: project.done, total: project.total })}</Txt></Row>
            <Bar value={percent(project)} tone={project.health === 'at_risk' ? 'warn' : 'brand'} />
          </View>
        </Card>
        <DetailCard rows={[[t('Customer'), project.customer], [t('Manager'), project.manager], project.due && [project.dueKind === 'handover' ? t('Handover') : t('Go-live'), day(project.due, { weekday: true, year: true })]]} />
        <SectionHead title={t('Milestones')} count={project.milestones.length} action={t('Add')} onAction={() => onSheet('milestone')} />
        <Card flush>
          {project.milestones.length ? project.milestones.map((m, i) => (
            <ListRow key={m.id} last={i === project.milestones.length - 1} icon="flag-outline" tone={m.done ? 'ok' : 'brand'} title={m.title} meta={milestoneMeta(m)} end={<Status label={m.done ? t('Done') : t('Open')} tone={m.done ? 'ok' : 'neutral'} />} />
          )) : <View style={{ padding: SPACE.lg }}><Txt c="ink2">{t('No milestones yet.')}</Txt></View>}
        </Card>
        <SectionHead title={t('Next tasks')} action={t('All tasks')} onAction={onAllTasks} />
        <Card flush>
          {next.length ? next.map((task, i) => {
            const due = dueText(task, now);
            const state = dueState(task, now);
            const person = people.find((p) => p.id === task.assignee);
            return <ListRow key={task.id} last={i === next.length - 1} icon="checkbox-outline" tone={state === 'overdue' ? 'alert' : state === 'today' ? 'warn' : 'neutral'} title={task.title} meta={[due.text, person?.name.split(' ')[0]].filter(Boolean).join(' · ')} onPress={() => onTask(task.id)} />;
          }) : <View style={{ padding: SPACE.lg }}><Txt c="ink2">{t('No open tasks.')}</Txt></View>}
        </Card>
      </Screen>
      <MilestoneSheet key={String(sheet === 'milestone')} visible={sheet === 'milestone'} onClose={() => onSheet(null)} project={project} now={now} initial={milestoneDraft} onSubmit={(values) => { onMilestone(values); onSheet(null); }} />
    </>
  );
}
