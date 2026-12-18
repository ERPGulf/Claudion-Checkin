/* eslint-disable react/prop-types */
import React, { useMemo, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import useRequestHistory from '../../../hooks/useRequestHistory';
import { getAttendanceRequests } from '../../../services/api/attendance.service';
import { SAMPLE_DATA } from '../../flags';
import { useT } from '../../strings';
import { clockText, describeRequest, longDay } from './requests';
import { RequestDetailView, RequestsView } from './RequestsView';
import { sampleProgress } from './sample';

// The same query as hooks/useAttendanceRequest, so a request sent from the form shows here.
const useRequests = () => useRequestHistory({ queryKey: 'attendanceRequests', fetcher: getAttendanceRequests, sortBy: 'from_date' });

/** The Requests tab. Route `New attendance request` is the same list with the types open. */
export default function Requests({ tabbed }) {
  const { t, language } = useT();
  const navigation = useNavigation();
  const { name } = useRoute();
  const { items, isLoading, isError, refetch } = useRequests();
  const [tab, setTab] = useState('pending');
  const [choosing, setChoosing] = useState(name === 'New attendance request');
  const [pulling, setPulling] = useState(false);
  const described = useMemo(() => items.map((item) => describeRequest(item, t, language)), [items, t, language]);

  return (
    <RequestsView
      tabbed={tabbed}
      onBack={navigation.goBack}
      items={described}
      tab={tab}
      onTab={setTab}
      loading={isLoading}
      failed={isError}
      onRetry={refetch}
      refreshing={pulling}
      onRefresh={() => { setPulling(true); refetch().finally(() => setPulling(false)); }}
      onNew={() => setChoosing(true)}
      onOpen={(item) => navigation.navigate('Attendance request detail', { name: item.id })}
      choosing={choosing}
      onCloseTypes={() => setChoosing(false)}
      onPick={(type) => { setChoosing(false); navigation.navigate(type.route || 'Attendance request', { type: type.value }); }}
    />
  );
}

/** Route `Attendance request detail`, param `name`: the server's document name. */
export function RequestDetail() {
  const { t, language } = useT();
  const navigation = useNavigation();
  const { name } = useRoute().params || {};
  const { items, isLoading, isError, refetch } = useRequests();
  const record = items.find((item) => item.name === name);
  const item = record && describeRequest(record, t, language);
  const times = record && [clockText(record.from_time), clockText(record.to_time)].filter(Boolean).join(' – ');
  const more = SAMPLE_DATA && item?.state.key === 'pending' ? sampleProgress(t) : null;

  return (
    <RequestDetailView
      item={item}
      subtitle={item?.meta}
      sent={more?.sent}
      steps={more?.steps}
      loading={isLoading}
      failed={isError}
      onRetry={refetch}
      onBack={navigation.goBack}
      rows={item ? [
        item.days > 1 ? [t('Days'), item.when] : [t('Day'), longDay(item.from, language)],
        times && [t('Time'), times],
        record.explanation && [t('Reason'), record.explanation],
        record.file_url && [t('Attachment'), decodeURIComponent(String(record.file_url).split('/').pop())],
        more && [t('Approver'), more.approver],
        [t('Reference'), record.name],
      ] : []}
    />
  );
}
