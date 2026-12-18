import { DEFAULT_FILTERS, dueState, filterTasks, inThisWeek, taskStats } from '../v2/modules/implementor/logic';
import { createSample } from '../v2/modules/implementor/sample';

const NOW = new Date(2026, 11, 15, 9, 41); // Tuesday 15 December 2026
const { tasks, projects } = createSample();

test('overdue and due-today come from the dates', () => {
  expect(dueState({ due: '2026-12-14', status: 'open' }, NOW)).toBe('overdue');
  expect(dueState({ due: '2026-12-14', status: 'completed' }, NOW)).toBe('later');
  expect(dueState({ due: '2026-12-15', status: 'working' }, NOW)).toBe('today');
  expect(taskStats(tasks, NOW)).toEqual({ open: 12, overdue: 1, today: 2, working: 4 });
});

test('the week runs Monday to Sunday', () => {
  expect(inThisWeek('2026-12-14', NOW)).toBe(true);
  expect(inThisWeek('2026-12-20', NOW)).toBe(true);
  expect(inThisWeek('2026-12-21', NOW)).toBe(false);
});

test('filters, search and the empty result', () => {
  const run = (filters, search = '') => filterTasks(tasks, projects, { ...DEFAULT_FILTERS, ...filters }, search, NOW).map((task) => task.id);
  expect(run({})).toHaveLength(12);
  expect(run({ priority: ['urgent', 'high'], due: 'week' })).toEqual(['TASK-2026-00418', 'TASK-2026-00431', 'TASK-2026-00422']);
  expect(run({ due: 'today' })).toHaveLength(2);
  expect(run({}, 'daikin')).toEqual([]);
  expect(run({}, 'gulf star')).toHaveLength(4);
  expect(run({ status: ['completed'], priority: ['urgent'], due: 'week' })).toEqual([]);
});
