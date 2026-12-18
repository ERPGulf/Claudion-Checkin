import { NewProject, NewTask, NewTodo, Overview, ProjectDetail, Projects, TaskDetail, Tasks, Todos } from './screens';

/**
 * Root stack routes and module tabs of this module. See docs/claudion-2/GUIDE.md.
 * The module only exists in test builds (it runs on sample data); see data.js.
 */
export const routes = [
  { name: 'Project detail', component: ProjectDetail },
  { name: 'Task detail', component: TaskDetail },
  { name: 'New task', component: NewTask },
  { name: 'New to-do', component: NewTodo },
  { name: 'New project', component: NewProject },
];
export const tabs = [
  { name: 'Implementor overview', label: 'Overview', icon: 'bar-chart-outline', component: Overview },
  { name: 'Projects', label: 'Projects', icon: 'briefcase-outline', component: Projects },
  { name: 'Tasks', label: 'Tasks', icon: 'checkbox-outline', component: Tasks },
  { name: 'To-dos', label: 'To-dos', icon: 'list-outline', component: Todos },
];
