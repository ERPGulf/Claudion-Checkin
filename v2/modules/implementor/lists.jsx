/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { SPACE, useTheme } from '../../theme';
import { Appear, Button, Card, Chip, Chips, Empty, Icon, ListRow, ModuleHeader, OptionSheet, Priority, Screen, SearchField, SectionHead, Segment, Sheet, Stat, Status, Txt, EASE_OUT, tick } from '../../ui';
import { DEFAULT_FILTERS, PRIORITIES, STATUSES, dueState, filterTasks, groupTodos, matchesDue, taskStats } from './logic';
import { ProjectProgress, TaskCard, useWords } from './parts';

const STAGES = ['active', 'go-live', 'hypercare', 'amc'];

function ProjectRow({ project, tasks, now, last, onPress }) {
  const { projectTag, projectSub } = useWords();
  const tag = projectTag(project, tasks, now);
  return (
    <ListRow
      last={last} onPress={onPress} chevron={false}
      title={(
        <View style={{ gap: SPACE.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
            <Txt s="bodyM" style={{ flex: 1 }}>{project.customer}</Txt>
            {tag.quiet ? null : <Status label={tag.label} tone={tag.tone} />}
          </View>
          <Txt s="bodyS" c="ink2">{projectSub(project)}</Txt>
          <ProjectProgress project={project} />
        </View>
      )}
    />
  );
}

/** T1. */
export function OverviewView({ tasks, projects, people, now, tabbed, onTask, onNewTask, onAllTasks, onAllProjects, onProject }) {
  const { t } = useWords();
  const stats = taskStats(tasks, now);
  const active = projects.filter((project) => project.stage === 'active');
  const urgent = tasks.filter((task) => ['overdue', 'today'].includes(dueState(task, now)));
  const next = filterTasks(urgent, projects, { ...DEFAULT_FILTERS, status: [] }, '', now).slice(0, 2);
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('Implementor')} subtitle={t('Overview · {{count}} projects', { count: active.length })} />}>
      <Card>
        <View style={{ gap: SPACE.md }}>
          <Txt s="bodyS" c="ink2">{t('Team · {{count}} open tasks', { count: stats.open })}</Txt>
          <View style={{ flexDirection: 'row', gap: SPACE.md }}>
            <Stat label={t('Overdue')} value={stats.overdue} tone={stats.overdue ? 'alert' : 'ink'} />
            <Stat label={t('Due today')} value={stats.today} tone={stats.today ? 'warn' : 'ink'} />
            <Stat label={t('In progress')} value={stats.working} />
          </View>
        </View>
      </Card>
      <Button label={t('New task')} icon="add" onPress={onNewTask} />
      <SectionHead title={t('Next up')} count={urgent.length} action={t('All tasks')} onAction={onAllTasks} />
      {next.map((task) => <TaskCard key={task.id} task={task} project={byId[task.projectId]} people={people} now={now} onPress={() => onTask(task.id)} />)}
      <SectionHead title={t('Projects')} count={active.length} action={t('All projects')} onAction={onAllProjects} />
      <Card flush>
        {active.map((project, i) => <ProjectRow key={project.id} project={project} tasks={tasks} now={now} last={i === active.length - 1} onPress={() => onProject(project.id)} />)}
      </Card>
    </Screen>
  );
}

/** T6. */
export function ProjectsView({ projects, tasks, now, tabbed, stage = 'active', onStage, search = '', onSearch, onProject, onNew }) {
  const { t, projectTag, projectSub } = useWords();
  const needle = search.trim().toLowerCase();
  const shown = projects.filter((p) => p.stage === stage && (!needle || `${p.customer} ${p.title} ${p.id}`.toLowerCase().includes(needle)));
  const names = { active: t('Active'), 'go-live': t('Go-live'), hypercare: t('Hypercare'), amc: t('AMC') };
  const empty = <Empty icon="briefcase-outline" title={t('No projects here')} body={t('Try another stage or a different search.')} />;
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('Implementor')} subtitle={t('Projects · {{count}} active', { count: projects.filter((p) => p.stage === 'active').length })} />} footer={<Button label={t('New project')} icon="add" onPress={onNew} />}>
      <SearchField placeholder={t('Search projects or customers')} value={search} onChangeText={onSearch} />
      <Chips>{STAGES.map((id) => <Chip key={id} label={names[id]} count={projects.filter((p) => p.stage === id).length} on={id === stage} onPress={() => onStage(id)} />)}</Chips>
      {shown.length ? shown.map((project) => {
        const tag = projectTag(project, tasks, now);
        const late = tag.tone === 'alert';
        return (
          <PressableScale key={project.id} onPress={() => onProject(project.id)} scaleTo={0.99} accessibilityLabel={`${project.customer}, ${projectSub(project)}`}>
            <Card>
              <View style={{ gap: SPACE.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
                  <Txt s="headline" style={{ flex: 1 }}>{project.customer}</Txt>
                  {/* The list shows one stage, so only a late project gets a tag. */}
                  {late ? <Status label={tag.label} tone="alert" /> : null}
                </View>
                <Txt s="bodyS" c="ink2">{projectSub(project)}</Txt>
                <ProjectProgress project={project} stacked />
              </View>
            </Card>
          </PressableScale>
        );
      }) : <Appear rise={4} accessibilityLiveRegion="polite">{empty}</Appear>}
    </Screen>
  );
}

const optionLabels = (t) => ({
  status: { open: t('Open'), working: t('Working'), completed: t('Completed'), cancelled: t('Cancelled') },
  priority: { urgent: t('Urgent'), high: t('High'), medium: t('Medium'), low: t('Low') },
});
const code = { urgent: 'P1', high: 'P2', medium: 'P3', low: 'P4' };
const toggle = (list, value) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

function FilterChip({ label, onRemove }) {
  const { c } = useTheme();
  const { t } = useWords();
  return (
    <PressableScale onPress={onRemove} accessibilityLabel={t('Remove filter {{name}}', { name: label })} hitSlop={2} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SPACE.md, borderRadius: 12, backgroundColor: c.accentTint }}>
      <Txt s="label" c="accent">{label}</Txt>
      <Icon name="close" size={14} c="accent" />
    </PressableScale>
  );
}

/** T3: pick filters, then "Show N tasks". `draft` is local to the sheet. */
export function FilterSheet({ visible, onClose, tasks, projects, now, filters, onApply }) {
  const { t } = useWords();
  const [draft, setDraft] = useState(filters);
  const [picking, setPicking] = useState(false);
  const labels = optionLabels(t);
  const count = (test) => tasks.filter(test).length;
  const shown = filterTasks(tasks, projects, draft, '', now).length;
  const projectName = projects.find((p) => p.id === draft.project)?.customer;
  return (
    <>
      <Sheet
        visible={visible} onClose={onClose} title={t('Filter tasks')}
        footer={(
          <View style={{ flexDirection: 'row', gap: SPACE.md, paddingBottom: SPACE.lg }}>
            <Button size="L" kind="secondary" label={t('Reset')} onPress={() => setDraft(DEFAULT_FILTERS)} />
            <Button label={t('Show {{count}} tasks', { count: shown })} onPress={() => { onApply(draft); onClose(); }} style={{ flex: 1 }} />
          </View>
        )}
      >
        <View style={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.lg, gap: SPACE.lg }}>
          <Group title={t('Status')}>
            {STATUSES.map((id) => <Chip key={id} label={labels.status[id]} count={count((x) => x.status === id)} on={draft.status.includes(id)} onPress={() => setDraft({ ...draft, status: toggle(draft.status, id) })} />)}
          </Group>
          <Group title={t('Priority')}>
            {PRIORITIES.map((id) => <Chip key={id} label={`${code[id]} ${labels.priority[id]}`} count={count((x) => x.priority === id)} on={draft.priority.includes(id)} onPress={() => setDraft({ ...draft, priority: toggle(draft.priority, id) })} />)}
          </Group>
          <Group title={t('Due')}>
            {[['today', t('Today')], ['week', t('This week')], ['any', t('Any time')]].map(([id, label]) => <Chip key={id} label={label} count={count((x) => matchesDue(x, id, now))} on={draft.due === id} onPress={() => setDraft({ ...draft, due: id })} />)}
          </Group>
          <Group title={t('Project')}>
            <Chip dropdown on={!!draft.project} label={projectName || t('All projects')} onPress={() => setPicking(true)} />
          </Group>
        </View>
      </Sheet>
      <OptionSheet
        visible={picking} onClose={() => setPicking(false)} title={t('Project')} value={draft.project}
        options={[{ value: null, label: t('All projects') }, ...projects.map((p) => ({ value: p.id, label: p.customer, meta: p.title }))]}
        onSelect={(project) => setDraft({ ...draft, project })}
      />
    </>
  );
}
function Group({ title, children }) {
  return <View style={{ gap: SPACE.sm }}><Txt s="label" c="ink2">{title}</Txt><Chips>{children}</Chips></View>;
}

const SORTS = ['due', 'priority'];

/** T2 and T15. Filters and search come from the screen so the sheet can change them. */
export function TasksView({ tasks, projects, people, now, tabbed, filters, onFilters, search = '', onSearch, sort = 'due', onSort, sheet, onSheet, onTask }) {
  const { t } = useWords();
  const labels = optionLabels(t);
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  const result = filterTasks(tasks, projects, filters, search, now, sort);
  const open = taskStats(tasks, now).open;
  const openOnly = filters.status.length > 0 && filters.status.every((s) => s === 'open' || s === 'working');
  const chips = [
    filters.status.length && { key: 'status', label: filters.status.map((s) => labels.status[s]).join(' · '), clear: () => onFilters({ ...filters, status: [] }) },
    filters.priority.length && { key: 'priority', label: filters.priority.map((s) => labels.priority[s]).join(' · '), clear: () => onFilters({ ...filters, priority: [] }) },
    filters.due !== 'any' && { key: 'due', label: filters.due === 'today' ? t('Due today') : t('Due this week'), clear: () => onFilters({ ...filters, due: 'any' }) },
  ].filter(Boolean);
  const project = byId[filters.project];
  const header = <ModuleHeader title={t('Implementor')} subtitle={t('Tasks · {{count}} open', { count: open })} />;
  const empty = (
    <View style={{ alignItems: 'center', gap: SPACE.xl, paddingTop: 48 }}>
      <Empty card={false} icon="funnel-outline" title={t('No tasks match')} body={t('Try fewer filters. There are {{count}} open tasks in your projects.', { count: open })} />
      <Button kind="secondary" label={t('Clear filters')} onPress={() => { onFilters(DEFAULT_FILTERS); onSearch(''); }} />
    </View>
  );
  return (
    <Screen tabbed={tabbed} header={header}>
      <SearchField placeholder={t('Search tasks, projects or ID')} value={search} onChangeText={onSearch} />
      <Chips>
        {chips.map(({ key, label, clear }) => <FilterChip key={key} label={label} onRemove={clear} />)}
        {project ? <FilterChip label={project.customer} onRemove={() => onFilters({ ...filters, project: null })} /> : <Chip dropdown label={t('Project')} onPress={() => onSheet('filter')} />}
      </Chips>
      {result.length ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt s="bodyS" c="ink2">{openOnly ? t('{{shown}} of {{total}} open tasks', { shown: result.length, total: open }) : t('{{count}} tasks', { count: result.length })}</Txt>
            <PressableScale onPress={() => { tick(); onSort(SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length]); }} accessibilityLabel={sort === 'due' ? t('Due first') : t('Priority first')} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="swap-vertical" size={16} c="accent" />
              <Txt s="label" c="accent">{sort === 'due' ? t('Due first') : t('Priority first')}</Txt>
            </PressableScale>
          </View>
          {result.map((task) => <TaskCard key={task.id} task={task} project={byId[task.projectId]} people={people} now={now} onPress={() => onTask(task.id)} />)}
        </>
      ) : <Appear rise={4} accessibilityLiveRegion="polite">{empty}</Appear>}
      <FilterSheet key={String(sheet === 'filter')} visible={sheet === 'filter'} onClose={() => onSheet(null)} tasks={tasks} projects={projects} now={now} filters={filters} onApply={onFilters} />
    </Screen>
  );
}

function TodoRow({ todo, project, now, last, settling, fade, onToggle }) {
  const { c } = useTheme();
  const { t, day } = useWords();
  const state = dueState({ ...todo, status: todo.done ? 'completed' : 'open' }, now);
  const when = !todo.due ? '' : state === 'today' ? t('Due today') : t('Due {{day}}', { day: day(todo.due, { weekday: state === 'overdue' || undefined }) });
  const tone = state === 'overdue' ? 'alert' : 'ink3';
  const check = <Icon name="checkmark" size={18} c="onAccent" />;
  return (
    <Animated.View style={{ opacity: settling ? fade : 1 }}>
      <ListRow
        last={last} chevron={false}
        leading={(
          <PressableScale onPress={onToggle} accessibilityRole="checkbox" accessibilityLabel={todo.title} accessibilityState={{ checked: todo.done }} hitSlop={8} style={{ width: 28, height: 28, borderRadius: 8, borderWidth: todo.done ? 0 : 1.5, borderColor: c.lineStrong, backgroundColor: todo.done ? c.accent : c.surface, alignItems: 'center', justifyContent: 'center' }}>
            {todo.done ? (settling ? <Appear rise={0} scale={0.88} duration={180}>{check}</Appear> : check) : null}
          </PressableScale>
        )}
        title={(
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt s="bodyM" style={todo.done ? { textDecorationLine: 'line-through' } : null} c={todo.done ? 'ink3' : 'ink'}>{todo.title}</Txt>
              {when || project ? <Txt s="bodyS" c={tone}>{[when, project?.customer].filter(Boolean).join(' · ')}</Txt> : null}
            </View>
            <Priority level={todo.priority} />
          </View>
        )}
      />
    </Animated.View>
  );
}

/** T8. */
export function TodosView({ todos, projects, now, tabbed, tab = 'open', onTab, onToggle, onNew }) {
  const { t } = useWords();
  // A ticked row stays in its list until 0.7 s after the last tick, then fades and leaves,
  // so the list does not move under a finger ticking several in a row. The tab counts change at once.
  const [settling, setSettling] = useState([]);
  const [ticked, setTicked] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!settling.length) return undefined;
    const timer = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 200, easing: EASE_OUT, useNativeDriver: true }).start(({ finished }) => { if (finished) setSettling([]); }), 700);
    return () => { clearTimeout(timer); fade.stopAnimation(); };
  }, [settling, fade]);
  const toggle = (id) => {
    tick();
    fade.setValue(1);
    setTicked(true);
    setSettling((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
    onToggle(id);
  };
  const changeTab = (value) => { setSettling([]); setTicked(false); onTab(value); };
  const kept = (todo) => settling.includes(todo.id);
  const latest = Object.fromEntries(todos.map((x) => [x.id, x]));
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  const open = todos.filter((x) => !x.done);
  const done = todos.filter((x) => x.done);
  const groups = groupTodos(todos.map((x) => (kept(x) ? { ...x, done: false } : x)), now);
  const doneShown = todos.filter((x) => x.done || kept(x));
  const titles = { overdue: t('Overdue'), today: t('Today'), later: t('Later') };
  const list = (items) => (
    <Card flush>{items.map((item, i) => <TodoRow key={item.id} todo={latest[item.id]} project={byId[item.projectId]} now={now} last={i === items.length - 1} settling={kept(item)} fade={fade} onToggle={() => toggle(item.id)} />)}</Card>
  );
  const keys = ['overdue', 'today', 'later'].filter((key) => groups[key].length);
  // The empty state after the last tick is an outcome, so it arrives; on opening the tab it is just there.
  const arrive = (node) => (ticked ? <Appear rise={4} accessibilityLiveRegion="polite">{node}</Appear> : node);
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('Implementor')} subtitle={t('To-dos · {{count}} open', { count: open.length })} />} footer={<Button label={t('New to-do')} icon="add" onPress={onNew} />}>
      <Segment value={tab} onChange={changeTab} options={[{ value: 'open', label: t('Open'), count: open.length }, { value: 'done', label: t('Done'), count: done.length }]} />
      {tab === 'done' ? (doneShown.length ? list(doneShown) : arrive(<Empty icon="checkmark-done-outline" title={t('Nothing done yet')} />))
        : keys.length ? keys.map((key) => (
          <View key={key} style={{ gap: SPACE.md }}><SectionHead title={titles[key]} count={groups[key].length} />{list(groups[key])}</View>
        )) : arrive(<Empty icon="checkmark-done-outline" title={t('Nothing left to do')} body={t('New to-dos you add show up here.')} />)}
    </Screen>
  );
}
