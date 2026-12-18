import gate from '../../navigation/gate';
import { SAMPLE_DATA } from '../../flags';
import Camera from './Camera';
import Day from './Day';
import History from './History';
import MissedPunch from './MissedPunch';
import Today from './Today';

/**
 * Root stack routes and module tabs of this module. See docs/claudion-2/GUIDE.md.
 * routes: [{ name, component }]   tabs: [{ name, label, icon, component }]
 * A day is part of the history, so it obeys the same server switch.
 */
export const routes = [
  { name: 'Attendance camera', component: Camera },
  { name: 'Attendance history', component: History },
  { name: 'Attendance day', component: gate({ name: 'Attendance history', component: Day }) },
  ...(SAMPLE_DATA ? [{ name: 'Missed punch', component: gate({ name: 'Attendance request', component: MissedPunch }) }] : []),
];
export const tabs = [
  { name: 'Attendance today', label: 'Today', icon: 'time-outline', component: Today },
  { name: 'Attendance history', label: 'History', icon: 'calendar-outline', component: History },
];
