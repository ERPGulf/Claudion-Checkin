/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Chips, Field, Header, OptionSheet, Row, Screen, SelectField, TextField } from '../../ui';
import { SPACE } from '../../theme';
import { COMPANIES, CUSTOMERS, DIVISIONS, TEMPLATES, TYPES } from './sample';
import { checkProject, checkTask, checkTodo, dayLabel, nextDays } from './logic';
import { useWords } from './parts';

/** Select that opens a sheet of choices. */
export function PickField({ label, value, options, placeholder, error, hint, onChange, icon }) {
  const [open, setOpen] = useState(false);
  const found = value == null ? null : options.find((option) => option.value === value);
  return (
    <>
      <SelectField label={label} value={found?.label} placeholder={placeholder} error={error} hint={hint} icon={icon} onPress={() => setOpen(true)} />
      <OptionSheet visible={open} onClose={() => setOpen(false)} title={label} options={options} value={value} onSelect={onChange} />
    </>
  );
}

/** Date from the next four weeks. No date-picker package is installed. */
export function DateField({ label, value, now, error, onChange }) {
  const { language } = useWords();
  const days = nextDays(now);
  const options = (value && !days.includes(value) ? [value, ...days] : days).map((day) => ({ value: day, label: dayLabel(day, language) }));
  return <PickField label={label} value={value} options={options} error={error} icon="calendar-outline" onChange={onChange} />;
}

export function FormScreen({ title, subtitle, onBack, submit, onSubmit, children }) {
  return (
    <Screen header={<Header title={title} subtitle={subtitle} onBack={onBack} />} footer={<Button label={submit} icon="checkmark" onPress={onSubmit} />} gap={SPACE.lg}>
      {children}
    </Screen>
  );
}

const CODES = { urgent: 'P1', high: 'P2', medium: 'P3', low: 'P4' };

function useForm(initial, check) {
  const { t } = useWords();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const set = (key) => (value) => { setValues((old) => ({ ...old, [key]: value })); setErrors((old) => ({ ...old, [key]: undefined })); };
  const submit = (send) => () => { const found = check(values, t); setErrors(found); if (!Object.keys(found).length) send(values); };
  return { values, errors, set, submit };
}

const personOptions = (people, me, t) => people.map((p) => ({ value: p.id, label: p.id === me ? t('Me') : p.name }));
const projectOptions = (projects) => projects.map((p) => ({ value: p.id, label: `${p.customer} · ${p.title}` }));

/** T5. */
export function TaskFormView({ initial, projects, people, now, onBack, onSubmit }) {
  const { t } = useWords();
  const { values, errors, set, submit } = useForm({ title: '', projectId: null, priority: 'medium', type: TYPES[0], division: DIVISIONS[0], assignee: 'khalid', due: '', description: '', ...initial }, checkTask);
  const first = people.find((p) => p.id === values.assignee)?.name.split(' ')[0];
  const names = { urgent: t('Urgent'), high: t('High'), medium: t('Medium'), low: t('Low') };
  return (
    <FormScreen title={t('New task')} subtitle={t('Implementor')} onBack={onBack} submit={t('Create task')} onSubmit={submit(onSubmit)}>
      <TextField label={t('Title')} value={values.title} onChangeText={set('title')} error={errors.title} />
      <PickField label={t('Project')} value={values.projectId} options={projectOptions(projects)} placeholder={t('Choose a project')} error={errors.projectId} onChange={set('projectId')} />
      <Field label={t('Priority')}>
        <Chips>{Object.keys(CODES).map((id) => <Chip key={id} label={`${CODES[id]} ${names[id]}`} on={values.priority === id} onPress={() => set('priority')(id)} />)}</Chips>
      </Field>
      <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><PickField label={t('Type')} value={values.type} options={TYPES.map((x) => ({ value: x, label: t(x) }))} onChange={set('type')} /></View>
        <View style={{ flex: 1 }}><PickField label={t('Division')} value={values.division} options={DIVISIONS.map((x) => ({ value: x, label: t(x) }))} onChange={set('division')} /></View>
      </Row>
      <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><PickField label={t('Assign to')} value={values.assignee} options={personOptions(people, 'khalid', t)} onChange={set('assignee')} /></View>
        <View style={{ flex: 1 }}><DateField label={t('Due')} value={values.due} now={now} error={errors.due} onChange={set('due')} /></View>
      </Row>
      <TextField label={t('Details')} multiline placeholder={t('What needs to happen, with any links')} value={values.description} onChangeText={set('description')} hint={values.assignee === 'khalid' ? t('Optional.') : t('Optional. {{name}} gets a notification when you create it.', { name: first })} />
    </FormScreen>
  );
}

/** T9. */
export function TodoFormView({ initial, projects, tasks, people, now, onBack, onSubmit }) {
  const { t } = useWords();
  const { values, errors, set, submit } = useForm({ title: '', due: '', assignee: 'khalid', projectId: null, taskId: null, priority: 'medium', ...initial }, checkTodo);
  const names = { high: t('High'), medium: t('Medium'), low: t('Low') };
  const choices = tasks.filter((task) => (task.status === 'open' || task.status === 'working') && (!values.projectId || task.projectId === values.projectId));
  return (
    <FormScreen title={t('New to-do')} subtitle={t('Implementor')} onBack={onBack} submit={t('Create to-do')} onSubmit={submit(onSubmit)}>
      <TextField label={t('What needs doing?')} multiline value={values.title} onChangeText={set('title')} error={errors.title} />
      <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><DateField label={t('Due')} value={values.due} now={now} onChange={set('due')} /></View>
        <View style={{ flex: 1 }}><PickField label={t('For')} value={values.assignee} options={personOptions(people, 'khalid', t)} onChange={set('assignee')} /></View>
      </Row>
      <PickField label={t('Project')} value={values.projectId} hint={t('Optional')} placeholder={t('Choose a project')} options={[{ value: null, label: t('No project') }, ...projectOptions(projects)]} onChange={(id) => { set('projectId')(id); set('taskId')(null); }} />
      <PickField label={t('Task')} value={values.taskId} hint={t('Optional')} placeholder={t('Choose a task')} options={[{ value: null, label: t('No task') }, ...choices.map((task) => ({ value: task.id, label: task.title, meta: task.id }))]} onChange={set('taskId')} />
      <Field label={t('Priority')}>
        <Chips>{Object.keys(names).map((id) => <Chip key={id} label={names[id]} on={values.priority === id} onPress={() => set('priority')(id)} />)}</Chips>
      </Field>
    </FormScreen>
  );
}

/** T13. */
export function ProjectFormView({ initial, people, onBack, onSubmit }) {
  const { t } = useWords();
  const { values, errors, set, submit } = useForm({ name: '', template: TEMPLATES[0].id, customer: null, company: COMPANIES[0], manager: 'Khalid Nasser', ...initial }, checkProject);
  const template = TEMPLATES.find((item) => item.id === values.template);
  return (
    <FormScreen title={t('New project')} subtitle={t('Implementor')} onBack={onBack} submit={t('Create project')} onSubmit={submit(onSubmit)}>
      <TextField label={t('Project name')} value={values.name} onChangeText={set('name')} error={errors.name} />
      <PickField label={t('Template')} value={values.template} options={TEMPLATES.map((x) => ({ value: x.id, label: x.name }))} hint={t('Adds {{tasks}} tasks and {{milestones}} milestones', { tasks: template.tasks, milestones: template.milestones.length })} onChange={set('template')} />
      <PickField label={t('Customer')} value={values.customer} options={CUSTOMERS.map((x) => ({ value: x, label: x }))} placeholder={t('Choose a customer')} error={errors.customer} onChange={set('customer')} />
      <PickField label={t('Company')} value={values.company} options={COMPANIES.map((x) => ({ value: x, label: x }))} onChange={set('company')} />
      <PickField label={t('Project manager')} value={values.manager} options={people.map((p) => ({ value: p.name, label: p.name }))} onChange={set('manager')} />
    </FormScreen>
  );
}
