/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { Linking } from 'react-native';
import { useSelector } from 'react-redux';
import { selectFeatureSettings } from '../../../redux/Slices/FeatureSettingsSlice';
import { isRouteEnabled } from '../../../utils/featureSettings';
import { SAMPLE_DATA } from '../../flags';
import { useT } from '../../strings';
import { Empty, Header, LoadError, Screen, SkeletonList } from '../../ui';
import { describeDetail, findRequest, NEW_REQUESTS } from './requests';
import { NewRequestSheet, RequestDetailView, RequestsView } from './RequestsView';
import { sampleSteps } from './sample';
import useHrRequests, { useBaseUrl } from './useHrRequests';

/** The "New request" sheet (E2). `open` is null when nothing can be asked for. */
export function useNewRequest(navigation, asking = false) {
  const settings = useSelector(selectFeatureSettings);
  const [visible, setVisible] = useState(asking);
  const types = NEW_REQUESTS.filter(({ route }) => isRouteEnabled(settings, route));
  return {
    open: types.length ? () => setVisible(true) : null,
    sheet: (
      <NewRequestSheet
        visible={visible && types.length > 0}
        types={types}
        onClose={() => { setVisible(false); if (asking) navigation.goBack(); }}
        onPick={({ route }) => { setVisible(false); navigation[asking ? 'replace' : 'navigate'](route); }}
      />
    ),
  };
}

export default function Requests({ navigation, tabbed, asking }) {
  const list = useHrRequests();
  const create = useNewRequest(navigation, asking);
  const [tab, setTab] = useState('all');
  return <RequestsView {...list} onRetry={list.retry} tab={tab} onTab={setTab} tabbed={tabbed} onBack={navigation.goBack} onNew={create.open} onOpen={({ id }) => navigation.navigate('HR request detail', { id })} sheets={create.sheet} />;
}

/** The sheet on its own route, for other screens. The list is behind it. */
export const NewRequest = (props) => <Requests {...props} asking />;

/** Opened with { id }: a row id, or "leave:", "expense:" or "loan:" and the record name. `view`: the simple design's page. */
export function RequestDetail({ navigation, route, view: View }) {
  const { t, language } = useT();
  const { rows, loading, failed, retry } = useHrRequests();
  const baseUrl = useBaseUrl();
  const row = findRequest(rows, route.params?.id);
  const detail = row && describeDetail(row, t, language, baseUrl);
  const onOpenFile = () => Linking.openURL(detail.file.url).catch(() => {});
  if (View) return <View row={row} detail={detail} loading={loading} failed={failed} onRetry={retry} onOpenFile={onOpenFile} onBack={navigation.goBack} />;
  if (!row) {
    return (
      <Screen header={<Header title={t('Request')} onBack={navigation.goBack} />}>
        {loading ? <SkeletonList rows={3} /> : failed ? <LoadError onRetry={retry} /> : <Empty icon="document-text-outline" title={t('This request isn’t in your list')} body={t('It may be too old, or HR removed it.')} />}
      </Screen>
    );
  }
  return <RequestDetailView {...detail} onBack={navigation.goBack} onOpenFile={onOpenFile} steps={SAMPLE_DATA ? sampleSteps(t) : undefined} />;
}
