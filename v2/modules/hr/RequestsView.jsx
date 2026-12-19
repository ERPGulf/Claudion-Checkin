/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { useT } from '../../strings';
import { SIZE, SPACE } from '../../theme';
import { Button, Card, DetailCard, Empty, Header, ListRow, LoadError, ModuleHeader, Row, Screen, SectionHead, Segment, Sheet, SkeletonList, Status, Steps, Txt, Reveal } from '../../ui';
import { groupByMonth } from '../requests/requests';

const TABS = [['pending', 'Pending'], ['closed', 'Closed'], ['all', 'All']];

/** Rows of requests in one card, used here and on the overview. */
export function RequestCard({ rows, onOpen }) {
  return (
    <Card flush>
      {rows.map((row, i) => (
        <ListRow key={row.id} icon={row.icon} tone={row.state.tone} title={row.title} meta={row.meta} end={<Status label={row.state.label} tone={row.state.tone} style={{ alignSelf: 'center' }} />} last={i === rows.length - 1} onPress={() => onOpen(row)} />
      ))}
    </Card>
  );
}

/** E2: what to ask for. `types` are the ones this person may use. */
export function NewRequestSheet({ visible, types, onClose, onPick }) {
  const { t } = useT();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('New request')}>
      <View style={{ padding: SPACE.gutter, paddingTop: SPACE.sm }}>
        <Card flush>
          {types.map((type, i) => <ListRow key={type.route} icon={type.icon} tone={type.tone || 'brand'} title={t(type.title)} meta={t(type.hint)} last={i === types.length - 1} onPress={() => onPick(type)} />)}
        </Card>
      </View>
    </Sheet>
  );
}

/** E3. */
export function RequestsView({ rows, tab, onTab, loading, failed, complete = true, onRetry, refreshing, onRefresh, onOpen, onNew, tabbed, onBack, now, sheets }) {
  const { t } = useT();
  const inTab = (key) => (key === 'all' ? rows : rows.filter((row) => !!row.state.open === (key === 'pending')));
  const shown = inTab(tab);
  const counted = !loading && !failed && complete;
  const subtitle = counted && rows.length ? t('Requests · {{n}} pending', { n: inTab('pending').length }) : t('Requests');
  const create = onNew ? <Button label={t('New request')} icon="add" onPress={onNew} /> : null;
  return (
    <>
      <Screen tabbed={tabbed} header={tabbed ? <ModuleHeader title={t('HR self-service')} subtitle={subtitle} /> : <Header title={t('Requests')} onBack={onBack} />} refreshing={refreshing} onRefresh={onRefresh}>
        {loading ? <SkeletonList rows={4} /> : null}
        {!loading && rows.length ? (
          <Reveal style={{ gap: SPACE.lg }}>
            <Segment value={tab} onChange={onTab} options={TABS.map(([value, label]) => ({ value, label: t(label), count: counted ? inTab(value).length : undefined }))} />
            {groupByMonth(shown, t, now).map((group) => (
              <React.Fragment key={group.key}>
                <SectionHead title={group.title} />
                <RequestCard rows={group.items} onOpen={onOpen} />
              </React.Fragment>
            ))}
            {shown.length ? null : <Card><Txt c="ink2">{tab === 'pending' ? t('Nothing is waiting for an answer.') : t('No closed requests yet.')}</Txt></Card>}
          </Reveal>
        ) : null}
        {failed ? <LoadError title={rows.length ? t('Some requests didn’t load') : undefined} onRetry={onRetry} /> : null}
        {!loading && !failed && !rows.length ? <Reveal><Empty icon="document-text-outline" title={t('No requests yet')} body={t('Leave, expenses and loans you ask for are listed here with the answer.')} /></Reveal> : null}
        {create}
      </Screen>
      {sheets}
    </>
  );
}

/** E4. `steps` exist only in sample data: the server does not say who decides. */
export function RequestDetailView({ onBack, title, subtitle, state, sent, rows, fileLabel, file, onOpenFile, steps }) {
  const { t } = useT();
  const attachment = file?.url ? (
    <PressableScale onPress={onOpenFile} accessibilityRole="link" accessibilityLabel={t('Open {{name}}', { name: file.name })} style={{ minHeight: SIZE.touch, marginVertical: -11, justifyContent: 'center' }}>
      <Txt s="bodyM" c="accent">{file.name}</Txt>
    </PressableScale>
  ) : file?.name || t('None');
  return (
    <Screen header={<Header title={title} subtitle={subtitle} onBack={onBack} />}>
      <Row>
        <Status label={state.label} tone={state.tone} style={{ alignSelf: 'center' }} />
        {sent ? <Txt s="bodyS" c="ink3" style={{ flex: 1 }}>{sent}</Txt> : null}
      </Row>
      <DetailCard rows={[...rows, [fileLabel, attachment]]} />
      {steps ? (
        <>
          <SectionHead title={t('Progress')} />
          <Card><Steps items={steps} /></Card>
        </>
      ) : null}
    </Screen>
  );
}
