/* eslint-disable react/prop-types */
import React from 'react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSample } from '../../navigation/modules';
import { useT } from '../../strings';
import { useShell } from '../../ui';
import Today from '../attendance/Today';
import sampleCards from '../home/sample';
import useHrRequests from '../hr/useHrRequests';
import HomeView from './HomeView';
import useHas, { LEADS } from './useHas';

/** Home's page: what Today found out, and what else this person has. */
function Board({ onRefresh, ...today }) {
  const { t } = useT();
  const navigation = useNavigation();
  const requests = useHrRequests();
  const waiting = requests.rows.filter(({ state }) => state.open).length;
  const wait = waiting ? { text: t('{{count}} waiting', { count: waiting }), corner: 'wait' } : undefined;
  const sample = useSample() ? sampleCards(t) : {};
  const late = (what) => what && { text: what.title, corner: 'late' };
  return (
    <HomeView
      {...today}
      has={useHas()}
      person={useShell()}
      focused={useIsFocused()}
      notes={{ hr: wait, asked: wait, work: late(sample.implementor?.overdue), twofactor: late(sample.twofactor?.request) }}
      go={(plate) => navigation.navigate(LEADS[plate])}
      onRefresh={() => { onRefresh?.(); requests.onRefresh(); }}
    />
  );
}

/** Home of the simple design, and route `Attendance action`. Without attendance there is no Today behind it. */
export default function Home() {
  return useHas().attendance ? <Today view={Board} /> : <Board />;
}
