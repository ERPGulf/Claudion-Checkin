import gate from '../../navigation/gate';
import AutoScreen from './AutoScreen';
import PunchDetail from './PunchDetail';
import RequestForm from './RequestForm';
import Requests, { RequestDetail } from './Requests';

/**
 * Root stack routes and module tabs of this module. See docs/claudion-2/GUIDE.md.
 * The list, the type sheet and the detail obey the `Attendance request` switch:
 * their own names are not in utils/featureSettings.
 */
const guarded = (component) => gate({ name: 'Attendance request', component });

export const routes = [
  { name: 'Auto attendance', component: AutoScreen },
  { name: 'Punch detail', component: PunchDetail },
  { name: 'Attendance request', component: RequestForm },
  { name: 'New attendance request', component: guarded(Requests) },
  { name: 'Attendance request detail', component: guarded(RequestDetail) },
];
export const tabs = [{ name: 'Attendance requests', label: 'Requests', icon: 'document-text-outline', component: guarded(Requests) }];
