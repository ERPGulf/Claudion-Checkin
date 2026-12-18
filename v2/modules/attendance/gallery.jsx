/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import Frame from '../../gallery/Frame';
import { useT } from '../../strings';
import { ToastBody } from '../../ui';
import { AutoView } from '../requests/cards';
import CameraView from './CameraView';
import DayView from './DayView';
import HistoryView from './HistoryView';
import LocationIntro from './LocationIntro';
import LocationSheet from './LocationSheet';
import MissedPunchView from './MissedPunchView';
import TodayView from './TodayView';
import { buildDays, dayStatus, punchStatus, weekBars } from './day';
import { APPROVER, COMPANY, PLACE, SHIFT, WORK_DAYS, sampleTime as at } from './sample';

const noop = () => {};
const TABS = [
  { name: 'Attendance today', label: 'Today', icon: 'time-outline' },
  { name: 'Attendance history', label: 'History', icon: 'calendar-outline' },
  { name: 'Requests', label: 'Requests', icon: 'document-text-outline' },
];
/** Names that come from the server stay as they are; the pictures show them translated. */
const PLACES = { ar: 'المكتب الرئيسي' };
const usePlace = () => PLACES[useT().language] || PLACE;
const COMPANIES = { ar: 'شركة رمال للمرافق.' };
const Camera = (props) => <CameraView company={COMPANIES[useT().language] || COMPANY} onBack={noop} onTake={noop} {...props} />;

const PUNCHES = (t, place, times) => times.map(([clock, kind]) => ({
  id: clock, at: at(`${clock}:00`), kind, status: punchStatus(null, t),
  meta: kind === 'back' ? place : `${kind === 'break' ? t('Started') : t('Photo')} · ${place}`,
}));
const DAY = [['07:58', 'in'], ['12:30', 'break'], ['13:00', 'back']];

function Today({ clock, times = [], toast, ...props }) {
  const { t } = useT();
  const place = usePlace();
  return (
    <Frame person="sara" tabs={TABS} active="Attendance today">
      <TodayView
        now={at(clock)} offset={null} zone="AST" place={place} photoNeeded shift={{ start: at(`${SHIFT.start}:00`), end: at(`${SHIFT.end}:00`) }}
        punches={PUNCHES(t, place, times)} punchesState="ready" onPunch={noop} onBreakPress={noop} onAgain={noop} onRecheck={noop} onLocation={noop} onMaps={noop} onConfirm={noop} onCancel={noop}
        {...props}
      />
      {toast ? <View style={{ position: 'absolute', start: 0, end: 0, bottom: 14 }}><ToastBody type="success" text1={t('Checked in at {{time}}', { time: toast })} text2={`${place} · ${t('sent')}`} /></View> : null}
    </Frame>
  );
}

const verified = (clock) => ({ state: 'verified', at: at(clock), accuracy: 6 });
const ON_SHIFT = { state: 'onShift', checkedIn: true, clock: '14:26:07', since: at('07:58:00'), worked: 388, location: verified('14:25:00'), breakButton: { allowed: true }, times: DAY };

/** Check-in and check-out per day of December 2026, as the server sends them. */
const RECORDS = [[10, '07:55', '17:01'], [13, '08:18', '17:02'], [14, '07:58', '17:04'], [15, '07:58']]
  .flatMap(([day, ...times]) => times.map((time, i) => ({ name: `${day}-${i}`, log_type: i ? 'OUT' : 'IN', time: `2026-12-${day} ${time}:00`, device_id: 'MobileAPP' })));
const NOW = at('14:26:07');
const DAYS = buildDays(RECORDS, NOW);

function History({ state = 'ready', ...props }) {
  const { t } = useT();
  const place = usePlace();
  return (
    <Frame person="sara" tabs={TABS} active="Attendance history">
      <HistoryView
        tabbed state={state} place={place} dayPlace={place} now={NOW} hours={SHIFT} month={new Date(2026, 11, 1)} onPrevious={noop} onNext={noop} onOpen={noop} onRetry={noop}
        week={{ minutes: 1474, target: 2700, dayTarget: 540, bars: weekBars(DAYS, NOW, { hours: SHIFT, workDays: WORK_DAYS }) }}
        stats={[{ label: t('Days worked'), value: 11 }, { label: t('Late'), value: 1, unit: t('days (unit)', { count: 1 }) }, { label: t('Overtime'), value: '0:42', unit: t('h') }]}
        days={DAYS} count={11} updated={{ when: 'yesterday', time: '17:10' }} saved={{ week: DAYS.slice(1, 3), earlier: [] }}
        {...props}
      />
    </Frame>
  );
}

function Day() {
  const { t } = useT();
  const place = usePlace();
  const day = DAYS[1];
  return (
    <DayView
      date={day.date} day={day} status={dayStatus(day, SHIFT, t)} place={place} breakMinutes={30} verified={4} onCorrect={noop} onBack={noop}
      punches={PUNCHES(t, place, [...DAY, ['17:04', 'out']])}
    />
  );
}

const APPROVERS = { ar: 'خالد ناصر' };
const REASONS = { ar: 'قابلت عميلًا ونسيت تسجيل الانصراف.' };
function Missed() {
  const { language } = useT();
  return <MissedPunchView form={{ date: at('00:00:00', 14), out: true, time: '17:04', reason: REASONS[language] || 'Met a client and forgot to check out.' }} approver={APPROVERS[language] || APPROVER} onType={noop} onChange={noop} onSend={noop} onBack={noop} />;
}

const SITES = { ar: 'موقع الياسمين' };
function Access() {
  const { t, language } = useT();
  const site = SITES[language] || 'Al Yasmin site';
  return (
    <Frame person="bilal" tabs={TABS} active="Attendance today">
      <TodayView title={t('Today')} now={at('06:55:00')} offset={null} zone="AST" place={site} state="checkIn" auto punches={[]} punchesState="ready" autoCard={<AutoView state="permission" onAllow={noop} />} onPunch={noop} />
      <LocationSheet visible site={site} onClose={noop} />
    </Frame>
  );
}

/** H1: one module, automatic attendance, no connection. */
function Offline() {
  const { t, language } = useT();
  const site = SITES[language] || 'Al Yasmin site';
  return (
    <Frame person="bilal" tabs={TABS} active="Attendance today">
      <TodayView
        title={t('Today')} now={at('10:15:32')} offset={null} zone="AST" place={site} state="offline" auto autoOffline updatedAt={at('10:12:00')} waiting checkedIn since={at('07:02:00')} worked={193}
        shift={{ start: at('07:00:00'), end: at('15:00:00') }} punches={[{ id: 1, at: at('07:02:00'), kind: 'in', meta: `${t('Automatic')} · ${site}`, status: punchStatus('pending', t) }]} punchesState="ready" onPunch={noop}
      />
    </Frame>
  );
}

const D9 = <History state="loading" />;
const D10 = <History state="error" />;
const D11 = <History state="offline" />;

export default {
  A1: <Today {...ON_SHIFT} />,
  A2: <Today state="outside" clock="07:55:12" outsideBy={312} location={{ state: 'outside' }} />,
  A3: <Today state="onBreak" checkedIn onBreak clock="12:48:20" since={at('07:58:00')} breakSince={at('12:30:00')} worked={272} times={DAY.slice(0, 2)} />,
  A4: <History />,
  A5: <Day />,
  A6: <Missed />,
  A7: <Access />,
  B1: <Today state="checkIn" clock="07:52:41" location={verified('07:52:00')} />,
  B2: <Today state="checking" clock="07:52:41" location={{ state: 'checking', accuracy: 24 }} />,
  B3: <Camera />,
  B4: <Today state="sending" clock="07:53:06" location={verified('07:52:00')} />,
  B5: <Today state="onShift" checkedIn clock="07:53:09" since={at('07:53:00')} worked={0} location={verified('07:52:00')} breakButton={{ allowed: true }} times={[['07:53', 'in']]} toast="07:53" />,
  B6: <Today {...ON_SHIFT} confirmEarly />,
  B7: <Today state="finished" clock="17:04:33" checkedInAt={at('07:58:00')} checkedOutAt={at('17:02:00')} worked={544} times={[...DAY, ['17:02', 'out']]} />,
  B8: <Today state="locationOff" clock="07:52:41" />,
  B9: <Today state="locationDenied" clock="07:52:41" />,
  B10: <Today state="offline" clock="07:52:41" />,
  B11: <LocationIntro onContinue={noop} onNotNow={noop} />,
  // The preview looks for D codes in the requests module, so they also answer to A91–A93. A90 is H1.
  A90: <Offline />,
  D9, D10, D11, A91: D9, A92: D10, A93: D11,
};
