import { SAMPLE_DATA } from '../../flags';
import gate from '../../navigation/gate';
import ComplaintForm from './ComplaintForm';
import Documents, { Document, MyQr, Shortcut1, Shortcut2, Shortcut3 } from './Documents';
import ExpenseForm from './ExpenseForm';
import LeaveForm from './LeaveForm';
import LoanForm from './LoanForm';
import { Notice, Notices, Payslip, Payslips } from './News';
import Overview from './Overview';
import Requests, { NewRequest, RequestDetail } from './Requests';
import ResignForm from './ResignForm';
import { HR_TABS } from './tabs';

/**
 * Root stack routes and module tabs of this module. See docs/claudion-2/GUIDE.md.
 * The Documents tab and page obey the switch of the record shortcuts: their own
 * names are not in utils/featureSettings.
 */
const records = (component) => gate({ name: 'Shortcut1', component });

export const routes = [
  { name: 'Leave request', component: LeaveForm },
  { name: 'Expense claim', component: ExpenseForm },
  { name: 'Loan application', component: LoanForm },
  { name: 'Complaints', component: ComplaintForm },
  { name: 'Resignation', component: ResignForm },
  { name: 'My QR Code', component: MyQr },
  { name: 'Shortcut1', component: Shortcut1 },
  { name: 'Shortcut2', component: Shortcut2 },
  { name: 'Shortcut3', component: Shortcut3 },
  { name: 'New HR request', component: NewRequest },
  { name: 'HR request detail', component: RequestDetail },
  { name: 'HR document', component: records(Document) },
  // No server side yet: a release has no such routes, so it cannot show made-up pay.
  ...(SAMPLE_DATA
    ? [{ name: 'HR notice', component: Notice }, { name: 'Payslips', component: Payslips }, { name: 'Payslip', component: Payslip }]
    : []),
];

const SCREENS = { 'HR overview': Overview, 'HR requests': Requests, 'HR documents': records(Documents), 'HR notices': Notices };
export const tabs = HR_TABS.map((tab) => ({
  ...tab,
  component: SCREENS[tab.name],
  ...(tab.name === 'HR documents' ? { guard: 'Shortcut1' } : {}),
}));
