import React, { useState } from 'react';
import { View } from 'react-native';
import { Banner, Button, Card, CardHead, Chip, Chips, DetailCard, Header, HomeHeader, ListRow, ModuleHeader, OtpField, Priority, Punch, Quantity, Screen, SectionHead, Segment, SelectField, SkeletonList, Status, Stepper, Steps, TextField, Toggle, CheckRow, AttachField, SearchField } from '../../ui';
import Frame, { PEOPLE } from '../../gallery/Frame';
import { toastConfig } from '../../ui/feedback';
import { useT } from '../../strings';
import HomeView from '../home/HomeView';
import { attendanceCard, todayLine } from '../home/summary';
import { LoadingView, ModuleOffView, OfflineCard, ProblemView, SessionEndedView, UpdateNeededView, UpdateReadyView } from './views';

const noop = () => {};
function Kit() {
  const [on, setOn] = useState(true);
  return (
    <Frame>
      <Screen header={<Header title="Component kit" subtitle="Every shared part" onBack={noop} />} footer={<Button label="Send request" icon="send-outline" onPress={noop} />}>
        <Punch state="in" title="Check in" subtitle="Photo needed · Head office" onPress={noop} />
        <Punch state="blocked" title="Too far from the site" subtitle="140 m away" onPress={noop} />
        <Card><Chips><Status label="Pending" tone="warn" /><Status label="Approved" tone="ok" /><Status label="Waiting to send" /><Priority level="urgent" /></Chips></Card>
        <Segment value="a" onChange={noop} options={[{ value: 'a', label: 'Open', count: 12 }, { value: 'b', label: 'Done' }]} />
        <SearchField placeholder="Search tasks" value="" onChangeText={noop} />
        <TextField label="Work email" placeholder="Enter your work email" hint="We will send a code" />
        <TextField label="Password" secure value="secret123" error="Check your password" />
        <SelectField label="Leave type" value="Annual leave" />
        <Chips><Chip label="Open" count={3} on /><Chip label="Cancelled" count={9} /><Chip label="Any time" dropdown /></Chips>
        <OtpField value="482" onChange={noop} />
        <Stepper steps={['Scan', 'Verify', 'Done']} current={1} />
        <Quantity value="118" unit="Nos" onChange={noop} />
        <AttachField label="Attachment" />
        <CheckRow label="I have read the notice" hint="Required" value={on} onChange={setOn} />
        <Banner tone="warn" title="Location is off" body="Automatic attendance may stop or delay." />
        <SectionHead title="Today" count={3} action="See all" onAction={noop} />
        <Card flush><ListRow icon="log-in-outline" title="Check in" meta="Automatic" end={<Status label="Sent" tone="ok" />} /><ListRow title="Face ID" end={<Toggle value={on} onChange={setOn} />} last /></Card>
        <DetailCard rows={[['Dates', '21–24 Dec'], ['Reason', 'Family visit']]} />
        <Card><Steps items={[{ icon: 'checkmark', tone: 'ok', title: 'Request sent', meta: 'By you', time: '13 Dec' }, { icon: 'person-outline', tone: 'warn', title: 'With Khalid Nasser' }]} /></Card>
        {toastConfig.success({ text1: 'Checked in at 07:58', text2: 'Al Yasmin site', props: { action: 'Undo' } })}
        <SkeletonList rows={2} />
      </Screen>
    </Frame>
  );
}

const TABS = [
  { name: 'Attendance today', label: 'Today', icon: 'time-outline' },
  { name: 'Attendance history', label: 'History', icon: 'calendar-outline' },
  { name: 'Requests', label: 'Requests', icon: 'document-text-outline' },
];
const NOW = new Date(2026, 11, 15, 10, 41).getTime();
const SHIFT = { from: '08:00', to: '17:00' };

function HomeBehind() {
  const { t, language } = useT();
  return (
    <HomeView
      today={todayLine(NOW, SHIFT, t, language)}
      modules={PEOPLE.sara.modules}
      go={noop}
      cards={{
        attendance: attendanceCard({ checkin: true, checkinTime: new Date(2026, 11, 15, 7, 58).getTime(), place: t('Head office'), now: NOW }, t, language),
        hr: { subtitle: t('{{count}} requests in progress', { count: 2 }), rows: [], canLeave: true, canExpense: true },
      }}
    />
  );
}

function Loading() {
  const { t, language } = useT();
  return <LoadingView today={todayLine(NOW, SHIFT, t, language)} />;
}

function Offline() {
  const { t, language } = useT();
  const [attendance, hr] = PEOPLE.sara.modules;
  return (
    <Screen header={<HomeHeader today={todayLine(NOW, SHIFT, t, language)} />}>
      <OfflineCard updated="10:12" />
      <Card style={{ gap: 14 }}>
        <CardHead icon={attendance.icon} title={t(attendance.name)} subtitle={`${t('Since {{time}}', { time: '07:58' })} · ${t('Head office')}`} onPress={noop} />
        <Punch state="offline" title={t('Check out')} subtitle={t('Needs a connection')} />
      </Card>
      <Card><CardHead icon={hr.icon} title={t(hr.name)} subtitle={t('{{count}} requests in progress', { count: 2 })} onPress={noop} /></Card>
    </Screen>
  );
}

function Problem() {
  const { t } = useT();
  return (
    <ProblemView
      header={<ModuleHeader title={t('Attendance')} subtitle={t('Tue 15 Dec · Head office')} />}
      body={t('We couldn’t load today’s attendance. Punches already saved on this phone are safe.')}
      onRetry={noop}
      onHelp={noop}
    />
  );
}

export default {
  X1: <Frame person="sara"><Loading /></Frame>,
  X2: <Frame person="sara"><Offline /></Frame>,
  X3: <Frame person="sara"><HomeBehind /><View style={{ position: 'absolute', start: 20, end: 20, bottom: 48 }}><UpdateReadyView onRestart={noop} onHide={noop} /></View></Frame>,
  X4: <UpdateNeededView company="Rimal Facilities Co." onUpdate={noop} />,
  X5: <Frame person="sara"><ModuleOffView name="Stock" onBack={noop} onHome={noop} /></Frame>,
  X6: <Frame person="sara" tabs={TABS} active="Attendance today"><Problem /></Frame>,
  X7: <Frame person="sara"><HomeBehind /><SessionEndedView visible onSignIn={noop} /></Frame>,
  X99: Kit,
};
