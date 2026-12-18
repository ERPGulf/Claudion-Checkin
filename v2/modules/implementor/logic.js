import { formatDay, toDate } from '../../format';

export const PRIORITIES = ['urgent', 'high', 'medium', 'low'];
export const STATUSES = ['open', 'working', 'completed', 'cancelled'];
export const DEFAULT_FILTERS = { status: ['open', 'working'], priority: [], due: 'any', project: null };

const pad = (n) => String(n).padStart(2, '0');
/** Local calendar day as "YYYY-MM-DD". */
export const dayKey = (value) => {
  const d = toDate(value);
  return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : '';
};
export const isOpen = (status) => status === 'open' || status === 'working';
const midnight = (value) => { const d = toDate(value); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
/** Whole days from `from` to `to`. */
export const daysBetween = (from, to) => Math.round((midnight(to) - midnight(from)) / 864e5);

/** 'overdue' | 'today' | 'later' | 'none'. Only open work can be late. */
export function dueState(item, now) {
  if (!item.due) return 'none';
  if (!isOpen(item.status)) return 'later';
  const due = dayKey(item.due);
  const today = dayKey(now);
  return due < today ? 'overdue' : due === today ? 'today' : 'later';
}

/** Monday to Sunday of the week that holds `now`. */
export function inThisWeek(due, now) {
  if (!due) return false;
  const n = midnight(now);
  const start = new Date(n.getFullYear(), n.getMonth(), n.getDate() - ((n.getDay() + 6) % 7));
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const key = dayKey(due);
  return key >= dayKey(start) && key <= dayKey(end);
}

export const matchesDue = (task, due, now) => due === 'any' || (due === 'today' ? dayKey(task.due) === dayKey(now) : inThisWeek(task.due, now));

/** Tasks that pass the filters and the search text, in the chosen order. */
export function filterTasks(tasks, projects, filters, search, now, sort = 'due') {
  const needle = search.trim().toLowerCase();
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  const rank = (task) => PRIORITIES.indexOf(task.priority);
  const dueKey = (task) => task.due || '9999';
  return tasks
    .filter((task) => (!filters.status.length || filters.status.includes(task.status))
      && (!filters.priority.length || filters.priority.includes(task.priority))
      && (!filters.project || task.projectId === filters.project)
      && matchesDue(task, filters.due, now)
      && (!needle || [task.title, task.id, byId[task.projectId]?.customer, byId[task.projectId]?.title].some((text) => text && text.toLowerCase().includes(needle))))
    .sort((a, b) => (sort === 'priority' ? rank(a) - rank(b) : 0) || dueKey(a).localeCompare(dueKey(b)) || rank(a) - rank(b));
}

export const openTasks = (tasks) => tasks.filter((task) => isOpen(task.status));

export function taskStats(tasks, now) {
  const open = openTasks(tasks);
  return {
    open: open.length,
    overdue: open.filter((task) => dueState(task, now) === 'overdue').length,
    today: open.filter((task) => dueState(task, now) === 'today').length,
    working: open.filter((task) => task.status === 'working').length,
  };
}

export const percent = (project) => (project.total ? Math.round((project.done / project.total) * 100) : 0);
export const overdueCount = (project, tasks, now) => tasks.filter((task) => task.projectId === project.id && dueState(task, now) === 'overdue').length;

/** Open to-dos grouped by when they fall due; done ones are not grouped. */
export function groupTodos(todos, now) {
  const open = todos.filter((todo) => !todo.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const groups = { overdue: [], today: [], later: [] };
  open.forEach((todo) => { const state = dueState({ ...todo, status: 'open' }, now); groups[state === 'none' ? 'later' : state].push(todo); });
  return groups;
}

export const nextDays = (now, count = 28) => {
  const start = midnight(now);
  return Array.from({ length: count }, (_, i) => dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)));
};
export const dayLabel = (key, language) => (key ? formatDay(key, language, { weekday: true }) : '');

const blank = (value) => !String(value ?? '').trim();
/** Messages for required fields; an empty object means the form can be sent. */
export function checkTask(v, t) {
  const e = {};
  if (blank(v.title)) e.title = t('Write a title for the task.');
  if (!v.projectId) e.projectId = t('Choose a project.');
  if (!v.due) e.due = t('Choose a due date.');
  return e;
}
export function checkTodo(v, t) {
  return blank(v.title) ? { title: t('Write what needs doing.') } : {};
}
export function checkProject(v, t) {
  const e = {};
  if (blank(v.name)) e.name = t('Write a name for the project.');
  if (!v.customer) e.customer = t('Choose a customer.');
  return e;
}
export function checkMilestone(v, t) {
  const e = {};
  if (blank(v.title)) e.title = t('Write a title for the milestone.');
  if (!v.due) e.due = t('Choose a due date.');
  if (v.percent !== '' && !(Number(v.percent) >= 0 && Number(v.percent) <= 100)) e.percent = t('Enter a number from 0 to 100.');
  return e;
}
export const checkNote = (text, t) => (blank(text) ? t('Write a note first.') : '');
