/* eslint-disable react/prop-types, react/display-name */
import React from 'react';
import Frame, { PEOPLE } from '../../gallery/Frame';
import { useT } from '../../strings';
import { buildDays } from '../attendance/day';
import { sampleTime as at } from '../attendance/sample';
import { describe, describeDetail } from '../hr/requests';
import { describeNotification, groupNotifications } from '../profile/notifications';
import CameraView from './CameraView';
import DaysView from './DaysView';
import HomeView from './HomeView';
import HrView from './HrView';
import InboxView from './InboxView';
import LeaveView from './LeaveView';
import MeView from './MeView';
import RequestView from './RequestView';

const noop = () => {};
const FIELD = { attendance: true, days: true, fix: true };
const OFFICE = { ...FIELD, leave: true, expense: true, qr: true };
const ALL = { ...OFFICE, loan: true, complain: true, leaving: true, papers: true, payslips: true, news: true, work: true, stock: true, chat: true, twofactor: true };
const SHIFT = { start: at('08:00:00'), end: at('17:00:00') };

function Home({ person = 'bilal', has = FIELD, clock = '07:52', still = {}, waiting, ...today }) {
  const { t, language } = useT();
  const wait = { text: t('{{count}} waiting', { count: 1 }), corner: 'wait' };
  return (
    <HomeView
      state="checkIn" now={at(`${clock}:00`)} shift={SHIFT} place={language === 'ar' ? 'المكتب الرئيسي' : 'Head office'} breakButton={{ allowed: true }}
      onPunch={noop} onAgain={noop} onRecheck={noop} onLocation={noop} onMaps={noop} onConfirm={noop} onStartBreak={noop}
      {...today}
      still={still} waiting={waiting} has={has} go={noop} person={{ ...PEOPLE[person], unread: 1, openProfile: noop, openNotifications: noop }}
      notes={{ hr: wait, asked: wait, work: { text: t('Overdue'), corner: 'late' } }}
    />
  );
}
const IN = { state: 'onShift', checkedIn: true, clock: '14:26', since: at('07:58:00'), worked: 388 };

const RECORDS = [[1, '07:56', '17:05'], [2, '07:58', '17:02'], [3, '07:55', '17:00'], [6, '07:57', '17:03'], [7, '07:59', '17:00'], [8, '07:58', '17:02'], [9, '07:59', '17:00'], [10, '07:55'], [13, '08:18', '17:02'], [14, '07:58', '17:04'], [15, '07:58']]
  .flatMap(([day, ...times]) => times.map((time, i) => ({ name: `${day}-${i}`, log_type: i ? 'OUT' : 'IN', time: `2026-12-${String(day).padStart(2, '0')} ${time}:00`, device_id: 'MobileAPP' })));
const NOW = at('14:26:00');
const Days = (props) => <DaysView state="ready" now={NOW} month={new Date(2026, 11, 1)} days={buildDays(RECORDS, NOW)} onPrevious={noop} onBack={noop} onOpen={noop} onFix={noop} onRetry={noop} {...props} />;

function Hr(props) {
  const { t, language } = useT();
  const rows = [
    ['leave', { name: 'L1', leave_type: language === 'ar' ? 'إجازة سنوية' : 'Annual leave', from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, status: 'Open' }],
    ['expense', { name: 'E1', expense_type: language === 'ar' ? 'وقود' : 'Fuel', expense_date: '2026-12-10', amount: 320, status: 'Approved' }],
    ['loan', { name: 'N1', loan_amount: 5000, status: 'Rejected' }],
  ].map(([kind, item]) => describe(kind, item, t, language));
  return <HrView has={ALL} rows={rows} onOpen={noop} go={noop} onBack={noop} onRetry={noop} {...props} />;
}

function Leave({ step = 1, ...props }) {
  const { language } = useT();
  const types = language === 'ar' ? ['إجازة سنوية', 'إجازة مرضية', 'إجازة طارئة'] : ['Annual leave', 'Sick leave', 'Emergency leave'];
  return <LeaveView step={step} onStep={noop} types={types} kind={types[0]} onKind={noop} now={NOW} range={step > 1 ? [new Date(2026, 11, 21), new Date(2026, 11, 24)] : []} onRange={noop} reason="" onReason={noop} onFile={noop} onSubmit={noop} onBack={noop} onDone={noop} {...props} />;
}

const ASKED = {
  leave: (ar) => ({ name: 'L1', leave_type: ar ? 'إجازة سنوية' : 'Annual leave', from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, posting_date: '2026-12-14', reason: ar ? 'زيارة العائلة' : 'Visiting my family', file_url: '/files/ticket.jpg' }),
  expense: (ar) => ({ name: 'E1', expense_type: ar ? 'وقود' : 'Fuel', expense_date: '2026-12-10', amount: 320 }),
  loan: (ar) => ({ name: 'N1', loan_amount: 5000, repayment_amount: 500, loan_product: ar ? 'قرض شخصي' : 'Personal loan', posting_date: '2026-12-02' }),
};
function Asked({ kind = 'leave', status, ...props }) {
  const { t, language } = useT();
  const row = status && describe(kind, { ...ASKED[kind](language === 'ar'), status }, t, language);
  return <RequestView row={row} detail={row && describeDetail(row, t, language, 'https://tenant.invalid')} onRetry={noop} onOpenFile={noop} onBack={noop} {...props} />;
}

const MESSAGES = [
  ['leave', 0, '2026-12-15 10:12:00', 'Leave approved', 'Your leave from 21 to 24 December was approved.', 'تمت الموافقة على الإجازة', 'تمت الموافقة على إجازتك من 21 إلى 24 ديسمبر.'],
  ['attendance', 0, '2026-12-15 07:58:00', 'Checked in 07:58', 'Head office', 'تم تسجيل الحضور 07:58', 'المكتب الرئيسي'],
  ['announcement', 1, '2026-12-14 09:30:00', 'Office closed on 17 December', 'The office is closed for maintenance on Thursday.', 'المكتب مغلق يوم 17 ديسمبر', 'المكتب مغلق يوم الخميس للصيانة.'],
  ['salary', 1, '2026-12-13 16:00:00', 'Your salary was sent', '', 'تم إرسال راتبك', ''],
];
function Inbox({ empty, open, ...props }) {
  const { t, language } = useT();
  const list = empty ? [] : MESSAGES.map(([type, read, date, title, notification, arTitle, arText], i) => ({ name: `M${i}`, type, read, date, title: language === 'ar' ? arTitle : title, notification: language === 'ar' ? arText : notification }));
  const now = new Date(NOW);
  return <InboxView groups={groupNotifications(list, t, language, now)} opened={open ? describeNotification(list[0], t, language, now) : null} onRefresh={noop} onBack={noop} onOpen={noop} onClose={noop} onAction={noop} {...props} />;
}

function Me({ sync, leaving, ...props }) {
  const { language } = useT();
  return (
    <Frame person="bilal">
      <MeView place={language === 'ar' ? 'المكتب الرئيسي' : 'Head office'} employee="HR-EMP-00214" sync={{ waiting: 0, attention: 0, updated: '10:41', ...sync }} leaving={{ visible: false, waiting: 0, onStay: noop, onSignOut: noop, ...leaving }} onPickLanguage={noop} onSync={noop} onMore={noop} onSignOut={noop} onBack={noop} {...props} />
    </Frame>
  );
}

export default {
  // Home, from the fewest things to the most
  Y1: () => <Home has={{ attendance: true }} />,
  Y1a: () => <Home />,
  Y1b: () => <Home has={{ ...FIELD, leave: true, qr: true }} />,
  Y1c: () => <Home person="sara" has={OFFICE} />,
  Y1d: () => <Home person="khalid" has={ALL} {...IN} />,
  Y1e: () => <Home person="ahmed" has={{ stock: true }} state={undefined} />,
  // The day of a worker
  Y2: () => <Home state="sending" />,
  Y2a: () => <Home {...IN} />,
  Y2b: () => <Home {...IN} state="onBreak" onBreak breakSince={at('12:30:00')} clock="12:41" worked={272} />,
  Y2c: () => <Home {...IN} still={{ ask: 'out' }} />,
  Y2d: () => <Home state="finished" clock="17:02" checkedOutAt={at('17:02:00')} worked={544} />,
  Y2e: () => <Home {...IN} still={{ flood: { time: '07:53' } }} />,
  Y2f: () => <Home state="finished" clock="17:02" checkedOutAt={at('17:02:00')} still={{ flood: { out: true, time: '17:02' } }} />,
  // Stop and look
  Y3: () => <Home state="outside" outsideBy={312} />,
  Y3a: () => <Home state="offline" />,
  Y3b: () => <Home {...IN} state="offline" waiting autoOffline />,
  Y3c: () => <Home state="locationOff" />,
  Y3d: () => <Home state="locationDenied" has={OFFICE} />,
  Y3e: () => <Home state="unverified" shift={null} />,
  Y3f: () => <Home state="checking" />,
  Y4: () => <CameraView onTake={noop} onSwitch={noop} onBack={noop} />,
  Y4a: () => <CameraView step="photo" onSend={noop} onRetake={noop} />,
  Y4b: () => <CameraView step="permission" onAllow={noop} onBack={noop} />,
  Y5: () => <Days />,
  Y5a: () => <Days state="offline" loadingOlder />,
  Y5b: () => <Days state="error" days={[]} />,
  Y6: () => <Hr />,
  Y6a: () => <Hr has={OFFICE} />,
  Y6b: () => <Hr rows={[]} has={OFFICE} failed />,
  Y7: () => <Leave />,
  Y7a: () => <Leave step={2} />,
  Y7b: () => <Leave step={3} />,
  Y7c: () => <Leave step={3} remote policy="…" problem="offline" />,
  Y7d: () => <Leave step={3} sent={{ still: true }} />,
  Y8: () => <Asked status="Open" />,
  Y8a: () => <Asked status="Approved" />,
  Y8b: () => <Asked status="Rejected" />,
  Y8c: () => <Asked kind="expense" status="Paid" />,
  Y8d: () => <Asked kind="loan" status="Cancelled" />,
  Y8e: () => <Asked />,
  Y8f: () => <Asked failed />,
  Y9: () => <Inbox />,
  Y9a: () => <Inbox open />,
  Y9b: () => <Inbox empty />,
  Y9c: () => <Inbox error />,
  Y10: () => <Me />,
  Y10a: () => <Me sync={{ waiting: 2 }} />,
  Y10b: () => <Me sync={{ attention: 1 }} languageFailed />,
  Y10c: () => <Me leaving={{ visible: true, waiting: 2 }} />,
  Y10d: () => <Me leaving={{ visible: true, busy: true }} />,
};
