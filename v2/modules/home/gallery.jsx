import React from 'react';
import Frame, { PEOPLE } from '../../gallery/Frame';
import { useT } from '../../strings';
import { Card, ModuleHeader, Screen, Status } from '../../ui';
import HomeView from './HomeView';
import sampleCards from './sample';
import { attendanceCard, hrLine, openRequests, todayLine } from './summary';
import { SwitcherView } from './Switcher';

const noop = () => {};
const NOW = new Date(2026, 11, 15, 10, 41).getTime();
const SHIFT = { from: '08:00', to: '17:00' };
const ON_SHIFT = { checkin: true, checkinTime: new Date(2026, 11, 15, 8, 14).getTime(), now: NOW };

const useRequests = () => {
  const { t, language } = useT();
  return openRequests({
    leaves: [{ name: 'L1', leave_type: t('Annual leave'), from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, status: 'Open' }],
    expenses: [{ name: 'E1', expense_type: t('taxi'), amount: 86, expense_date: '2026-12-12', status: 'Approved' }],
  }, t, language);
};

function Office() {
  const { t, language } = useT();
  const requests = useRequests();
  return (
    <HomeView
      today={todayLine(NOW, SHIFT, t, language)}
      modules={PEOPLE.sara.modules}
      go={noop}
      cards={{
        attendance: attendanceCard({ place: t('Head office'), photo: true, now: NOW }, t, language),
        hr: { subtitle: hrLine(requests, t), rows: requests, notice: sampleCards(t).notice, canLeave: true, canExpense: true },
      }}
    />
  );
}

function Manager() {
  const { t, language } = useT();
  return (
    <HomeView
      today={todayLine(NOW, SHIFT, t, language)}
      modules={PEOPLE.khalid.modules}
      go={noop}
      cards={{
        ...sampleCards(t),
        attendance: attendanceCard({ ...ON_SHIFT, place: t('Head office') }, t, language),
        hr: { subtitle: hrLine(useRequests(), t, { compact: true }), rows: [], canLeave: true, canExpense: true },
      }}
    />
  );
}

function Switching() {
  const { t, language } = useT();
  const sample = sampleCards(t);
  return (
    <>
      <Screen header={<ModuleHeader title={t('Attendance')} subtitle={t('Tue 15 Dec · Head office')} />}>
        <Card teal style={{ minHeight: 320 }}><Status onTeal tone="ok" label={t('On shift')} /></Card>
      </Screen>
      <SwitcherView
        visible
        onClose={noop}
        onPick={noop}
        modules={PEOPLE.khalid.modules}
        current="attendance"
        meta={{ home: t('Today across your modules'), attendance: attendanceCard(ON_SHIFT, t, language).short, assistant: sample.assistant.short, implementor: sample.implementor.short, stock: sample.stock.short, hr: t('Leave {{range}} pending', { range: useRequests()[0].leave }), twofactor: sample.twofactor.short }}
      />
    </>
  );
}

/** H1 and H2 are the Attendance and Stock modules of a one-module person. */
export default {
  H3: <Frame person="sara"><Office /></Frame>,
  H4: <Frame><Manager /></Frame>,
  H5: <Frame><Switching /></Frame>,
};
