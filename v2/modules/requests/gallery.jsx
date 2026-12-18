/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { View } from 'react-native';
import { formatMinutes } from '../../format';
import Frame from '../../gallery/Frame';
import { useT } from '../../strings';
import { ToastBody } from '../../ui';
import { sampleTime } from '../attendance/sample';
import TodayView from '../attendance/TodayView';
import { AutoScreenView } from './AutoScreenView';
import { AutoView, QueueView, activeText } from './cards';
import { FormView, findErrors } from './FormView';
import LockScreen from './LockScreen';
import { PunchView } from './PunchView';
import { TYPES, describeRequest, longDay } from './requests';
import { RequestDetailView, RequestsView } from './RequestsView';
import { sampleProgress, sampleRequests, sentRequest, unconfirmedPunch, waitingPunch } from './sample';

const noop = () => {};
const TABS = [
  { name: 'Attendance today', label: 'Today', icon: 'time-outline' },
  { name: 'Attendance history', label: 'History', icon: 'calendar-outline' },
  { name: 'Attendance requests', label: 'Requests', icon: 'document-text-outline' },
];
const TODAY = new Date(2026, 11, 15);

function List({ tab: first = 'pending', empty, sent, choosing }) {
  const { t, language } = useT();
  const [tab, setTab] = useState(first);
  const records = empty ? [] : sent ? [sentRequest, ...sampleRequests(t)] : sampleRequests(t);
  const toast = sent && describeRequest(sentRequest, t, language);
  return (
    <Frame person="sara" tabs={TABS} active="Attendance requests">
      <RequestsView tabbed items={records.map((item) => describeRequest(item, t, language))} tab={tab} onTab={setTab} now={TODAY} choosing={choosing} onNew={noop} onOpen={noop} onPick={noop} onCloseTypes={noop} />
      {toast ? <View style={{ position: 'absolute', start: 0, end: 0, bottom: 12 }}><ToastBody type="success" text1={t('Request sent')} text2={`${toast.title} · ${toast.when}`} /></View> : null}
    </Frame>
  );
}

function Detail() {
  const { t, language } = useT();
  const item = describeRequest(sampleRequests(t)[0], t, language);
  const { approver, sent, steps } = sampleProgress(t);
  return (
    <Frame person="sara">
      <RequestDetailView
        item={item} onBack={noop} sent={sent} steps={steps}
        subtitle={t('Check-out at {{time}} on {{day}}', { time: '17:00', day: item.when })}
        rows={[[t('Punch'), t('Check-out at {{time}}', { time: '17:00' })], [t('Day'), longDay(item.from, language)], [t('Reason'), t('My phone battery ran out before I left the office.')], [t('Approver'), approver]]}
      />
    </Frame>
  );
}

const at = (day, h, m = 0) => new Date(2026, 11, day, h, m);
function Form({ type, from, to, reason = '', file, tried }) {
  const { t, language } = useT();
  const shared = { type: TYPES[type], from: at(from, 8), start: at(from, 8), needsReason: true, reason: reason && t(reason) };
  const errors = tried ? findErrors(t, language, { ...shared, rangeInvalid: to < from }) : undefined;
  return <Frame person="sara"><FormView {...shared} to={at(to, 8)} end={at(to, 17)} errors={errors} file={file && { name: 'Visit-confirmation.pdf', meta: t('{{size}} KB', { size: 240 }) }} onFrom={noop} onTo={noop} onStart={noop} onEnd={noop} onReason={noop} onAttach={noop} onRemoveFile={noop} onSend={noop} onBack={noop} /></Frame>;
}

const PLACES = { ar: 'موقع الياسمين' };
const useSite = () => PLACES[useT().language] || 'Al Yasmin site';
const clockAt = (clock) => sampleTime(`${clock}:00`);

/** Today of the attendance module, with the cards of this module on it. `status`: [label, tone, line] of the 07:02 punch. */
function Today({ clock, state = 'onShift', card, queue, status, toast, ...props }) {
  const { t } = useT();
  const site = useSite();
  const checkedIn = !!status;
  const row = status && { ...status[3], address: site };
  return (
    <Frame person="bilal" tabs={TABS} active="Attendance today">
      <TodayView
        state={state} now={sampleTime(clock)} offset={null} zone="AST" place={site} auto shift={{ start: clockAt('07:00'), end: clockAt('15:00') }}
        checkedIn={checkedIn} since={checkedIn ? clockAt('07:02') : undefined} worked={checkedIn ? Math.floor((sampleTime(clock) - clockAt('07:02')) / 60000) : undefined}
        punches={checkedIn ? [{ id: 1, at: clockAt('07:02'), kind: 'in', meta: t(status[2], { site }), status: { label: t(status[0]), tone: status[1] } }] : []} punchesState="ready"
        onPunch={noop} onRecheck={noop}
        queued={!!queue}
        queueCard={queue ? <QueueView rows={[row]} online={state !== 'offline'} onPress={noop} /> : null}
        autoCard={!queue && card ? <AutoView {...card} body={card.text && activeText(t, { ...card.text, site })} /> : null}
        {...props}
      />
      {toast ? <View style={{ position: 'absolute', start: 0, end: 0, bottom: 12 }}><ToastBody type="success" text1={t('All punches sent')} text2={t('Your {{time}} check-in was sent at {{now}}.', { time: '07:02', now: toast })} /></View> : null}
    </Frame>
  );
}

function Lock() {
  const { t, language } = useT();
  const site = useSite();
  return (
    <LockScreen
      day={longDay(TODAY, language)} clock="15:04"
      items={[
        { icon: 'log-out-outline', title: t('Checked out automatically'), time: '15:03', body: t('You left {{site}} at {{time}} · {{worked}} today.', { site, time: '15:03', worked: formatMinutes(481, t) }) },
        { icon: 'log-in-outline', title: t('Checked in automatically'), time: '07:02', body: t('{{site}} at {{time}}. Tap to see today.', { site, time: '07:02' }) },
        { icon: 'cloud-offline-outline', title: t('Check-in saved on this phone'), time: t('Mon'), body: t('You were offline at {{time}}. Claudion sends it when you’re back online.', { time: '07:01' }) },
      ]}
    />
  );
}

function Unconfirmed() {
  return <Frame person="bilal"><PunchView row={{ ...unconfirmedPunch, address: useSite() }} onRetry={noop} onCorrect={noop} onBack={noop} /></Frame>;
}

const ON = { onPress: noop, text: { transition: 'ENTER', checkedInAt: clockAt('07:02') } };
const SENT = ['Sent', 'ok', 'Automatic · {{site}}'];

/** Design code -> element, with fixed data. Used by the preview tool and tests. */
export default {
  C1: <Today clock="10:14:36" status={SENT} card={ON} />,
  C2: <Today clock="06:38:12" state="outside" outsideBy={1200} location={{ state: 'outside' }} card={{ onPress: noop, text: { transition: 'EXIT' } }} />,
  C3: <Lock />,
  C4: <Frame person="bilal"><AutoScreenView android optimised notifications onAction={noop} onSettings={noop} onBack={noop} /></Frame>,
  C5: <Today clock="06:56:48" state="checkIn" location={{ state: 'verified', at: clockAt('06:56'), accuracy: 8 }} card={{ state: 'permission', onAllow: noop }} />,
  C6: <Today clock="10:14:36" state="offline" queue status={['Waiting to send', 'warn', 'Automatic · saved on this phone', waitingPunch]} />,
  C7: <Today clock="10:15:05" status={SENT} card={ON} toast="10:15" />,
  C8: <Today clock="10:14:36" queue status={['Needs attention', 'alert', 'Couldn’t confirm · tap to open', unconfirmedPunch]} />,
  C9: <Unconfirmed />,
  D1: <List />,
  D2: <List tab="all" />,
  D3: <Detail />,
  D4: <List choosing />,
  D5: <Form type={0} from={3} to={3} reason="Waiting for the internet technician at home." />,
  D6: <Form type={1} from={10} to={9} file tried />,
  D7: <List sent />,
  D8: <List empty />,
};
