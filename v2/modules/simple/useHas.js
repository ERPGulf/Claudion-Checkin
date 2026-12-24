import { useSelector } from 'react-redux';
import { selectFeatureSettings } from '../../../redux/Slices/FeatureSettingsSlice';
import { isRouteEnabled } from '../../../utils/featureSettings';
import { SAMPLE_DATA } from '../../flags';
import { useModules } from '../../navigation/modules';

/** Where each plate leads. The route's own gate still decides; this only opens it. */
export const LEADS = {
  days: 'Attendance history', fix: 'New attendance request', hr: 'HR', asked: 'HR',
  leave: 'Leave request', expense: 'Expense claim', loan: 'Loan application', complain: 'Complaints', leaving: 'Resignation',
  payslips: 'Payslips', qr: 'My QR Code', papers: 'HR papers', news: 'HR news',
  work: 'Implementor', stock: 'Stock', chat: 'AI assistant', twofactor: 'Two-factor',
};

/** What this person has, from the administrator's switches: the only thing that decides Home (board.js). */
export default function useHas() {
  const settings = useSelector(selectFeatureSettings);
  const modules = useModules().map(({ key }) => key);
  const module = (key) => modules.includes(key);
  const on = (key, route) => module(key) && isRouteEnabled(settings, route);
  return {
    attendance: module('attendance'), days: on('attendance', LEADS.days), fix: on('attendance', 'Attendance request'),
    ...Object.fromEntries(['leave', 'expense', 'loan', 'complain', 'leaving'].map((key) => [key, on('hr', LEADS[key])])),
    qr: module('hr'), papers: on('hr', 'Shortcut1'),
    // No server side yet, as in modules/hr/index.js.
    payslips: SAMPLE_DATA && module('hr'), news: SAMPLE_DATA && module('hr'),
    work: module('implementor'), stock: module('stock'), chat: module('assistant'), twofactor: module('twofactor'),
  };
}
