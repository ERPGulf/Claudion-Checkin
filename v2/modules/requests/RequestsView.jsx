/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, Button, Card, DetailCard, Header, ListRow, LoadError, ModuleHeader, Result, Row, Screen, SectionHead, Segment, Sheet, SkeletonList, Status, Steps, Txt, Reveal } from '../../ui';
import { useChanged } from './cards';
import { groupByMonth, isComplete, offeredTypes } from './requests';

const TABS = [['pending', 'Pending'], ['approved', 'Approved'], ['all', 'All']];

/** D1, D2, D7 and D8, with the type sheet of D4 on top. `items` come from `describeRequest`. */
export function RequestsView({ items, tab, onTab, loading, failed, onRetry, onNew, onOpen, choosing, onPick, onCloseTypes, refreshing, onRefresh, tabbed, onBack, now }) {
  const { t } = useT();
  const inTab = (key) => (key === 'all' ? items : items.filter((item) => item.state.key === key));
  const shown = inTab(tab);
  const counted = !loading && !failed && isComplete(items);
  const year = (now ?? new Date()).getFullYear();
  const total = tab === 'all' ? items.filter((item) => item.from?.getFullYear() === year).length : shown.length;
  const summary = { pending: 'Requests · {{n}} pending', approved: 'Requests · {{n}} approved', all: 'Requests · {{n}} this year' }[tab];
  const subtitle = counted && items.length ? t(summary, { n: total }) : t('Requests');
  const create = <Button icon="add" label={t('New request')} onPress={onNew} />;
  // Pending is part of All, so the top rows often match: the new list settles in to show the tap did something.
  const switched = useChanged(tab);
  const list = (
    <>
      {groupByMonth(shown, t, now).map((group) => (
        <React.Fragment key={group.key}>
          <SectionHead title={group.title} />
          <Card flush>
            {group.items.map((item, i) => (
              <ListRow key={item.id} icon={item.icon} tone={item.state.tone} title={item.title} meta={item.meta} end={<Status label={item.state.label} tone={item.state.tone} style={{ alignSelf: 'center' }} />} last={i === group.items.length - 1} onPress={() => onOpen(item)} />
            ))}
          </Card>
        </React.Fragment>
      ))}
      {shown.length ? null : <Card><Txt c="ink2">{tab === 'pending' ? t('Nothing is waiting for an answer.') : t('No approved requests yet.')}</Txt></Card>}
    </>
  );

  return (
    <>
      <Screen
        tabbed={tabbed}
        header={tabbed ? <ModuleHeader title={t('Attendance')} subtitle={subtitle} /> : <Header title={t('Attendance requests')} subtitle={subtitle} onBack={onBack} />}
        refreshing={refreshing}
        onRefresh={onRefresh}
      >
        {loading ? <SkeletonList rows={3} /> : failed ? <><LoadError onRetry={onRetry} />{create}</> : !items.length ? (
          <Result icon="document-text-outline" tone="brand" title={t('No requests yet')} body={t('Ask to work from home, or record a day on duty. You’ll see the answer here.')}>
            <View style={{ alignSelf: 'stretch', paddingTop: SPACE.sm }}>{create}</View>
          </Result>
        ) : (
          <Reveal style={{ gap: SPACE.lg }}>
            <Segment value={tab} onChange={onTab} options={TABS.map(([value, label]) => ({ value, label: t(label), count: counted ? inTab(value).length : undefined }))} />
            {switched ? <Appear key={tab} style={{ gap: SPACE.lg }}>{list}</Appear> : list}
            {create}
          </Reveal>
        )}
      </Screen>
      <TypeSheet visible={!!choosing} onClose={onCloseTypes} onPick={onPick} />
    </>
  );
}

/** D4. */
function TypeSheet({ visible, onClose, onPick }) {
  const { t } = useT();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('New attendance request')}>
      <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, gap: SPACE.sm }}>
        <Card flush>
          {offeredTypes.map((type, i) => (
            <ListRow key={type.value} icon={type.icon} tone="brand" title={t(type.title)} meta={t(type.hint)} last={i === offeredTypes.length - 1} onPress={() => onPick(type)} />
          ))}
        </Card>
        <Button kind="tertiary" label={t('Cancel')} onPress={onClose} />
      </View>
    </Sheet>
  );
}

/** D3. `rows` are [label, value]; `steps` only when the server (or sample data) has them. */
export function RequestDetailView({ item, subtitle, sent, rows, steps, loading, failed, onRetry, onBack }) {
  const { t } = useT();
  // Opened from the list, the request is already here and just shows; read after the skeleton, it fades in.
  const waited = useChanged(loading);
  const detail = item && (
    <>
      <Row gap={10} style={{ flexWrap: 'wrap' }}>
        <Status label={item.state.label} tone={item.state.tone} style={{ alignSelf: 'center' }} />
        {sent ? <Txt s="bodyS" c="ink3">{sent}</Txt> : null}
      </Row>
      <DetailCard rows={rows} />
      {steps ? <><SectionHead title={t('Progress')} /><Card><Steps items={steps} /></Card></> : null}
    </>
  );
  return (
    <Screen header={<Header title={item ? item.title : t('Attendance request')} subtitle={subtitle} onBack={onBack} />}>
      {loading ? <SkeletonList rows={2} /> : failed || !item ? <LoadError onRetry={onRetry} /> : waited ? <Reveal style={{ gap: SPACE.lg }}>{detail}</Reveal> : detail}
    </Screen>
  );
}
