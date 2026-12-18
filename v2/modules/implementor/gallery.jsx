/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import Frame from '../../gallery/Frame';
import { useImplementor } from './data';
import { DEFAULT_FILTERS } from './logic';
import { ProjectDetailView, TaskDetailView } from './detail';
import { ProjectFormView, TaskFormView, TodoFormView } from './forms';
import { OverviewView, ProjectsView, TasksView, TodosView } from './lists';

const noop = () => {};
const TABS = [
  { name: 'Implementor overview', label: 'Overview', icon: 'bar-chart-outline' },
  { name: 'Projects', label: 'Projects', icon: 'briefcase-outline' },
  { name: 'Tasks', label: 'Tasks', icon: 'checkbox-outline' },
  { name: 'To-dos', label: 'To-dos', icon: 'list-outline' },
];

function Overview() {
  const data = useImplementor();
  return <Frame tabs={TABS} active="Implementor overview"><OverviewView tabbed {...data} onTask={noop} onNewTask={noop} onAllTasks={noop} onAllProjects={noop} onProject={noop} /></Frame>;
}
function Projects() {
  const data = useImplementor();
  return <Frame tabs={TABS} active="Projects"><ProjectsView tabbed {...data} onStage={noop} onSearch={noop} onProject={noop} onNew={noop} /></Frame>;
}
function Tasks({ filters = { ...DEFAULT_FILTERS, priority: ['urgent', 'high'], due: 'week' }, sheet = null }) {
  const data = useImplementor();
  const [state, setState] = useState(filters);
  return <Frame tabs={TABS} active="Tasks"><TasksView tabbed {...data} filters={state} onFilters={setState} onSearch={noop} onSort={noop} sheet={sheet} onSheet={noop} onTask={noop} /></Frame>;
}
function Todos() {
  const data = useImplementor();
  return <Frame tabs={TABS} active="To-dos"><TodosView tabbed {...data} onTab={noop} onToggle={noop} onNew={noop} /></Frame>;
}

function TaskDetail({ sheet = null, noteDraft }) {
  const data = useImplementor();
  const task = data.tasks.find((item) => item.id === 'TASK-2026-00418');
  return <Frame><TaskDetailView task={task} project={data.projects.find((p) => p.id === task.projectId)} people={data.people} now={data.now} sheet={sheet} noteDraft={noteDraft} onSheet={noop} onBack={noop} onStatus={noop} onPriority={noop} onDue={noop} onAssignee={noop} onNote={noop} onDelete={noop} /></Frame>;
}
function ProjectDetail({ sheet = null }) {
  const data = useImplementor();
  return <Frame><ProjectDetailView project={data.projects[0]} tasks={data.tasks} people={data.people} now={data.now} sheet={sheet} milestoneDraft={{ title: 'Data migration signed off', start: '2026-12-20', due: '2026-12-27', percent: '10' }} onSheet={noop} onBack={noop} onTask={noop} onNewTask={noop} onAllTasks={noop} onMilestone={noop} /></Frame>;
}
function NewTask() {
  const data = useImplementor();
  return <Frame><TaskFormView initial={{ title: 'Collect the signed UAT forms', projectId: 'PROJ-0041', assignee: 'faisal', due: '2026-12-17', type: 'Coordination' }} {...data} onBack={noop} onSubmit={noop} /></Frame>;
}
function NewTodo() {
  const data = useImplementor();
  return <Frame><TodoFormView initial={{ title: 'Book the training room for two days.', due: '2026-12-15', projectId: 'PROJ-0041' }} {...data} onBack={noop} onSubmit={noop} /></Frame>;
}
function NewProject() {
  const data = useImplementor();
  return <Frame><ProjectFormView initial={{ name: 'ERPNext rollout', customer: 'Najd Auto Parts' }} {...data} onBack={noop} onSubmit={noop} /></Frame>;
}

/** Design code -> element, with fixed data. Used by the preview tool and tests. */
export default {
  T1: <Overview />,
  T6: <Projects />,
  T2: <Tasks />,
  T3: <Tasks sheet="filter" />,
  T8: <Todos />,
  T4: <TaskDetail />,
  T5: <NewTask />,
  T7: <ProjectDetail />,
  T9: <NewTodo />,
  T10: <TaskDetail sheet="note" noteDraft="Client confirmed Daikin by phone. Waiting for the signed copy." />,
  T11: <TaskDetail sheet="change" />,
  T12: <TaskDetail sheet="delete" />,
  T13: <NewProject />,
  T14: <ProjectDetail sheet="milestone" />,
  T15: <Tasks filters={{ ...DEFAULT_FILTERS, status: ['completed'], priority: ['urgent'], due: 'week' }} />,
};
