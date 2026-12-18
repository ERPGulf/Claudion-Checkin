import React, { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useImplementor } from './data';
import { DEFAULT_FILTERS } from './logic';
import { ProjectDetailView, TaskDetailView } from './detail';
import { ProjectFormView, TaskFormView, TodoFormView } from './forms';
import { OverviewView, ProjectsView, TasksView, TodosView } from './lists';

export function Overview({ tabbed }) {
  const navigation = useNavigation();
  const { tasks, projects, people, now } = useImplementor();
  return (
    <OverviewView
      tabbed={tabbed} tasks={tasks} projects={projects} people={people} now={now}
      onTask={(id) => navigation.navigate('Task detail', { id })}
      onNewTask={() => navigation.navigate('New task')}
      onAllTasks={() => navigation.navigate('Tasks')}
      onAllProjects={() => navigation.navigate('Projects')}
      onProject={(id) => navigation.navigate('Project detail', { id })}
    />
  );
}

export function Projects({ tabbed }) {
  const navigation = useNavigation();
  const { tasks, projects, now } = useImplementor();
  const [stage, setStage] = useState('active');
  const [search, setSearch] = useState('');
  return (
    <ProjectsView
      tabbed={tabbed} tasks={tasks} projects={projects} now={now} stage={stage} onStage={setStage} search={search} onSearch={setSearch}
      onProject={(id) => navigation.navigate('Project detail', { id })} onNew={() => navigation.navigate('New project')}
    />
  );
}

export function Tasks({ tabbed }) {
  const navigation = useNavigation();
  const { params } = useRoute();
  const { tasks, projects, people, now } = useImplementor();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('due');
  const [sheet, setSheet] = useState(null);
  // "All tasks" on a project arrives with its id.
  useEffect(() => { if (params?.project) setFilters({ ...DEFAULT_FILTERS, project: params.project }); }, [params?.project]);
  return (
    <TasksView
      tabbed={tabbed} tasks={tasks} projects={projects} people={people} now={now}
      filters={filters} onFilters={setFilters} search={search} onSearch={setSearch} sort={sort} onSort={setSort} sheet={sheet} onSheet={setSheet}
      onTask={(id) => navigation.navigate('Task detail', { id })}
    />
  );
}

export function Todos({ tabbed }) {
  const navigation = useNavigation();
  const { todos, projects, now, toggleTodo } = useImplementor();
  const [tab, setTab] = useState('open');
  return <TodosView tabbed={tabbed} todos={todos} projects={projects} now={now} tab={tab} onTab={setTab} onToggle={toggleTodo} onNew={() => navigation.navigate('New to-do')} />;
}

export function TaskDetail() {
  const navigation = useNavigation();
  const { id } = useRoute().params || {};
  const data = useImplementor();
  const [sheet, setSheet] = useState(null);
  const task = data.tasks.find((item) => item.id === id);
  return (
    <TaskDetailView
      task={task} project={data.projects.find((p) => p.id === task?.projectId)} people={data.people} now={data.now} sheet={sheet} onSheet={setSheet} onBack={navigation.goBack}
      onStatus={(status) => data.setTaskStatus(id, status)} onPriority={(p) => data.setTaskPriority(id, p)} onDue={(due) => data.setTaskDue(id, due)}
      onAssignee={(who) => data.setTaskAssignee(id, who)} onNote={(text) => data.addNote(id, text)}
      onDelete={() => { navigation.goBack(); data.deleteTask(id); }}
    />
  );
}

export function NewTask() {
  const navigation = useNavigation();
  const { project } = useRoute().params || {};
  const { projects, people, now, addTask } = useImplementor();
  return <TaskFormView initial={{ projectId: project || null }} projects={projects} people={people} now={now} onBack={navigation.goBack} onSubmit={(values) => { addTask(values); navigation.goBack(); }} />;
}

export function NewTodo() {
  const navigation = useNavigation();
  const { projects, tasks, people, now, addTodo } = useImplementor();
  return <TodoFormView projects={projects} tasks={tasks} people={people} now={now} onBack={navigation.goBack} onSubmit={(values) => { addTodo(values); navigation.goBack(); }} />;
}

export function NewProject() {
  const navigation = useNavigation();
  const { people, addProject } = useImplementor();
  return <ProjectFormView people={people} onBack={navigation.goBack} onSubmit={(values) => navigation.replace('Project detail', { id: addProject(values) })} />;
}

export function ProjectDetail() {
  const navigation = useNavigation();
  const { id } = useRoute().params || {};
  const data = useImplementor();
  const [sheet, setSheet] = useState(null);
  return (
    <ProjectDetailView
      project={data.projects.find((p) => p.id === id)} tasks={data.tasks} people={data.people} now={data.now} sheet={sheet} onSheet={setSheet} onBack={navigation.goBack}
      onTask={(task) => navigation.navigate('Task detail', { id: task })} onNewTask={() => navigation.navigate('New task', { project: id })}
      onAllTasks={() => navigation.navigate('Tasks', { project: id })} onMilestone={(values) => data.addMilestone(id, values)}
    />
  );
}
