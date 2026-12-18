import { useSyncExternalStore } from 'react';
import { SAMPLE_NOW, ME, TEMPLATES, createSample } from './sample';
import { isOpen } from './logic';

/**
 * The one place the screens read from. Today it holds sample records in module state;
 * a real source replaces `state` and the actions and keeps the shape of `useImplementor()`.
 * ponytail: "today" is fixed to the sample week so the sample dates stay meaningful.
 */
export const NOW = new Date(SAMPLE_NOW);

let state = createSample();
const listeners = new Set();
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const getState = () => state;
const update = (patch) => { state = { ...state, ...patch }; listeners.forEach((listener) => listener()); };
const stamp = (kind) => { const n = state.next[kind]; state = { ...state, next: { ...state.next, [kind]: n + 1 } }; return n; };
const patchTask = (id, change) => update({ tasks: state.tasks.map((task) => (task.id === id ? { ...task, ...change } : task)) });
const patchProject = (id, change) => state.projects.map((project) => (project.id === id ? { ...project, ...change(project) } : project));

/** Completed tasks count toward the project's progress. */
const progress = (item, sign) => (item.status === 'completed' ? { done: sign } : {});

const actions = {
  setTaskStatus(id, status) {
    const old = state.tasks.find((task) => task.id === id);
    if (!old || old.status === status) return;
    const delta = (status === 'completed' ? 1 : 0) - (old.status === 'completed' ? 1 : 0);
    patchTask(id, { status });
    update({ projects: patchProject(old.projectId, (p) => ({ done: Math.max(0, p.done + delta) })) });
  },
  setTaskPriority: (id, priority) => patchTask(id, { priority }),
  setTaskDue: (id, due) => patchTask(id, { due }),
  setTaskAssignee: (id, assignee) => patchTask(id, { assignee }),
  addNote(id, text) {
    const note = { id: `n${stamp('note')}`, by: ME, date: NOW.toISOString(), text: text.trim() };
    patchTask(id, { notes: [note, ...state.tasks.find((task) => task.id === id).notes] });
  },
  addTask(values) {
    const id = `TASK-2026-00${stamp('task')}`;
    const created = { id, ...values, title: values.title.trim(), status: 'open', time: null, createdBy: ME, created: NOW.toISOString(), notes: [] };
    update({ tasks: [created, ...state.tasks], projects: patchProject(values.projectId, (p) => ({ total: p.total + 1 })) });
    return id;
  },
  deleteTask(id) {
    const old = state.tasks.find((task) => task.id === id);
    if (!old) return;
    update({ tasks: state.tasks.filter((task) => task.id !== id), projects: patchProject(old.projectId, (p) => ({ total: Math.max(0, p.total - 1), done: Math.max(0, p.done - (progress(old, 1).done || 0)) })) });
  },
  toggleTodo: (id) => update({ todos: state.todos.map((item) => (item.id === id ? { ...item, done: !item.done } : item)) }),
  addTodo(values) {
    const id = `TODO-${stamp('todo')}`;
    update({ todos: [{ id, taskId: null, projectId: null, ...values, title: values.title.trim(), done: false }, ...state.todos] });
    return id;
  },
  addProject(values) {
    const id = `PROJ-00${stamp('project')}`;
    const template = TEMPLATES.find((item) => item.id === values.template) || TEMPLATES[2];
    const milestones = template.milestones.map((title, i) => ({ id: `m${stamp('milestone')}`, title, due: null, done: false, percent: i === 0 ? 100 : 0 }));
    update({ projects: [{ id, customer: values.customer, title: values.name.trim(), stage: 'active', health: 'on_track', manager: values.manager, company: values.company, due: null, dueKind: 'go-live', done: 0, total: template.tasks, milestones }, ...state.projects] });
    return id;
  },
  addMilestone(projectId, values) {
    const item = { id: `m${stamp('milestone')}`, title: values.title.trim(), due: values.due, start: values.start, done: false, percent: values.percent === '' ? null : Number(values.percent) };
    update({ projects: patchProject(projectId, (p) => ({ milestones: [...p.milestones, item] })) });
  },
  /** Back to the first sample. For tests. */
  reset: () => { state = createSample(); listeners.forEach((listener) => listener()); },
};

export function useImplementor() {
  const snapshot = useSyncExternalStore(subscribe, getState, getState);
  return { ...snapshot, now: NOW, me: ME, open: snapshot.tasks.filter((task) => isOpen(task.status)), ...actions };
}
export const personName = (people, id) => people.find((person) => person.id === id)?.name || '';
