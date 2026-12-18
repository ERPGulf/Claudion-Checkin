/** Made-up data for the gallery and for builds with SAMPLE_DATA. "Today" is Tue 15 Dec 2026. */

const punch = {
  id: 12, employeeId: 'EMP-0007', tenantKey: 'https://rimal.example', attendanceType: 'auto', action: 'checkin',
  timestamp: '2026-12-15 07:02:00', status: 'pending', address: 'Al Yasmin site', accuracy: 12, retryCount: 0,
  createdAt: new Date(2026, 11, 15, 7, 2).getTime(),
};
export const waitingPunch = punch;
export const unconfirmedPunch = { ...punch, status: 'needs_review', failureClass: 'verification-required', uploadAttemptAt: new Date(2026, 11, 15, 7, 15).getTime() };

const request = (name, reason, day, status, detail, month = 12) => ({ name, reason, from_date: `2026-${month}-${String(day).padStart(2, '0')}`, to_date: `2026-${month}-${String(day).padStart(2, '0')}`, status, detail });
/** `words` keeps the place and times readable in both languages of the pictures. */
export const sampleRequests = (words) => [
  request('HR-ARQ-26-12-00041', 'Missed punch', 8, 'Open', words('check-out at {{time}}', { time: '17:00' })),
  request('HR-ARQ-26-12-00038', 'Work From Home', 6, 'Open'),
  request('HR-ARQ-26-12-00035', 'Work From Home', 2, 'Approved'),
  request('HR-ARQ-26-11-00029', 'On Duty', 26, 'Rejected', words('Jeddah'), 11),
  request('HR-ARQ-26-11-00022', 'Work From Home', 15, 'Approved', undefined, 11),
  request('HR-ARQ-26-10-00017', 'Work From Home', 20, 'Approved', undefined, 10),
  request('HR-ARQ-26-10-00012', 'On Duty', 4, 'Approved', undefined, 10),
  request('HR-ARQ-26-09-00009', 'Work From Home', 14, 'Approved', undefined, '09'),
  request('HR-ARQ-26-09-00004', 'Work From Home', 2, 'Approved', undefined, '09'),
];
export const sentRequest = request('HR-ARQ-26-12-00044', 'Work From Home', 3, 'Open');

/** Approval steps and the approver: the server does not send them (docs/claudion-2/api/requests.md, 3). */
export const sampleProgress = (t) => ({
  approver: t('Khalid Nasser'),
  sent: t('Sent {{when}}', { when: t('{{day}}, {{time}}', { day: t('10 Dec'), time: '09:14' }) }),
  steps: [
    { icon: 'checkmark', tone: 'ok', title: t('Request sent'), meta: t('By you'), time: t('{{day}}, {{time}}', { day: t('10 Dec'), time: '09:14' }) },
    { icon: 'person-outline', tone: 'warn', title: t('With {{name}} for approval', { name: t('Khalid') }), meta: t('Since {{day}}', { day: t('10 Dec') }), time: t('Now') },
    { icon: 'calendar-outline', title: t('Added to your history'), meta: t('After approval') },
  ],
});
