/**
 * Made-up Implementor records. Only a test build shows them; a real source replaces
 * `createSample` in data.js. Dates are fixed to the week of the design.
 */
export const SAMPLE_NOW = '2026-12-15T09:41:00';

export const PEOPLE = [
  { id: 'khalid', name: 'Khalid Nasser', initials: 'KN' },
  { id: 'sara', name: 'Sara Al-Amri', initials: 'SA' },
  { id: 'faisal', name: 'Faisal Al-Harbi', initials: 'FA' },
];
export const ME = 'khalid';

export const TYPES = ['Coordination', 'Technical', 'Functional', 'Designing', 'Training'];
export const DIVISIONS = ['Projects', 'Support', 'Sales'];
export const CUSTOMERS = ['Najd Auto Parts', 'Desert Rose Trading', 'Gulf Star Foods', 'Al Malqa Clinic'];
export const COMPANIES = ['Rimal Consulting'];
export const TEMPLATES = [
  { id: 'erpnext', name: 'ERPNext · standard rollout', tasks: 17, milestones: ['Kick-off and scope', 'User testing signed', 'Go-live'] },
  { id: 'fitout', name: 'Fit-out · standard', tasks: 15, milestones: ['Site survey', 'Handover'] },
  { id: 'blank', name: 'Blank project', tasks: 0, milestones: [] },
];

const project = (id, customer, title, stage, extra = {}) => ({ id, customer, title, stage, health: 'on_track', manager: 'Khalid Nasser', company: 'Rimal Consulting', due: null, dueKind: 'go-live', done: 0, total: 0, milestones: [], ...extra });

const projects = () => [
  project('PROJ-0040', 'Desert Rose Trading', 'ERPNext rollout', 'active', {
    due: '2027-01-12', done: 8, total: 13,
    milestones: [
      { id: 'm1', title: 'Kick-off and scope', due: '2026-11-04', done: true, percent: 30, paid: true },
      { id: 'm2', title: 'User testing signed', due: '2026-12-22', done: false, percent: 40 },
      { id: 'm3', title: 'Go-live', due: '2027-01-12', done: false, percent: 30 },
    ],
  }),
  project('PROJ-0041', 'Gulf Star Foods', 'ERPNext rollout', 'active', { health: 'at_risk', due: '2027-02-02', done: 6, total: 17 }),
  project('PROJ-0039', 'Al Malqa Clinic', 'Fit-out', 'active', { due: '2026-12-20', dueKind: 'handover', done: 12, total: 15 }),
  project('PROJ-0036', 'Najd Auto Parts', 'ERPNext rollout', 'go-live', { due: '2026-12-28', done: 20, total: 22 }),
  project('PROJ-0031', 'Riyadh Logistics', 'Warehouse module', 'hypercare', { due: '2026-11-30', done: 9, total: 9 }),
  project('PROJ-0030', 'Sahara Pharma', 'ERPNext rollout', 'hypercare', { due: '2026-11-18', done: 14, total: 14 }),
  ...['Oasis Dental', 'Palm Trading', 'Bayan Steel', 'Tamimi Foods', 'Noor Optics', 'Hijaz Travel'].map((name, i) => project(`PROJ-002${i}`, name, 'Support contract', 'amc', { due: '2027-06-30', dueKind: 'handover', done: 4, total: 4 })),
];

const task = (n, title, projectId, priority, status, due, time, assignee, extra = {}) => ({
  id: `TASK-2026-00${n}`, title, projectId, priority, status, due, time, assignee, createdBy: 'khalid', created: '2026-12-08', type: 'Coordination', division: 'Projects', description: '', notes: [], ...extra,
});

const tasks = () => [
  task(418, 'Confirm HVAC supplier quote', 'PROJ-0039', 'urgent', 'open', '2026-12-14', null, 'sara', {
    description: 'Compare the Zamil and Daikin quotes and confirm one with the client before the procurement cut-off.',
    notes: [
      { id: 'n1', by: 'sara', date: '2026-12-14T16:20:00', text: 'The Daikin quote expires on 18 Dec. Waiting for the client.' },
      { id: 'n2', by: 'khalid', date: '2026-12-08T10:05:00', text: 'The client wants one supplier for all three floors.' },
    ],
  }),
  task(431, 'Send the revised BOQ', 'PROJ-0040', 'high', 'open', '2026-12-15', '13:00', 'sara'),
  task(422, 'Map the chart of accounts', 'PROJ-0040', 'high', 'working', '2026-12-18', null, 'faisal'),
  task(433, 'Collect the signed UAT forms', 'PROJ-0041', 'medium', 'open', '2026-12-17', null, 'faisal'),
  task(434, 'Train the warehouse team', 'PROJ-0041', 'medium', 'working', '2026-12-15', null, 'sara'),
  task(435, 'Migrate opening balances', 'PROJ-0041', 'urgent', 'working', '2026-12-21', null, 'khalid'),
  task(436, 'Order the display units', 'PROJ-0039', 'medium', 'working', '2026-12-19', null, 'sara'),
  task(437, 'Final site walkthrough', 'PROJ-0039', 'low', 'open', '2026-12-20', null, 'khalid'),
  task(438, 'Prepare the go-live checklist', 'PROJ-0040', 'medium', 'open', '2026-12-30', null, 'faisal'),
  task(439, 'Set up the item groups', 'PROJ-0040', 'low', 'open', '2027-01-04', null, 'faisal'),
  task(440, 'Review the price list', 'PROJ-0041', 'high', 'open', '2026-12-24', null, 'sara'),
  task(441, 'Plan the hypercare rota', 'PROJ-0036', 'medium', 'open', '2026-12-26', null, 'khalid'),
  task(401, 'Install the ERPNext server', 'PROJ-0040', 'high', 'completed', '2026-11-20', null, 'faisal'),
  task(402, 'Import the customer list', 'PROJ-0040', 'medium', 'completed', '2026-11-25', null, 'sara'),
  task(403, 'Sign the scope document', 'PROJ-0039', 'low', 'completed', '2026-11-12', null, 'khalid'),
  task(404, 'Book the old training room', 'PROJ-0041', 'low', 'cancelled', '2026-12-01', null, 'sara'),
];

const todo = (n, title, due, priority, projectId, done = false) => ({ id: `TODO-${n}`, title, due, priority, projectId, taskId: null, assignee: ME, done });

const todos = () => [
  todo(1, 'Call the clinic about access', '2026-12-13', 'high', 'PROJ-0039'),
  todo(2, 'Book the training room', '2026-12-15', 'medium', 'PROJ-0041'),
  todo(3, 'Review the UAT script', '2026-12-17', 'medium', 'PROJ-0040'),
  todo(4, 'Update the AMC price list', '2026-12-22', 'low', null),
  ...[
    'Send the kick-off agenda', 'Share the data template', 'Confirm the server size', 'Reply to the finance team', 'Print the scope document',
    'Check the VPN access', 'Send the invoice draft', 'Book the site visit', 'Update the risk list', 'Archive the old quotes', 'Call the supplier',
  ].map((title, i) => todo(10 + i, title, `2026-12-${String(1 + i).padStart(2, '0')}`, 'medium', null, true)),
];

export const createSample = () => ({ people: PEOPLE, projects: projects(), tasks: tasks(), todos: todos(), next: { task: 442, todo: 50, project: 50, milestone: 10, note: 10 } });
