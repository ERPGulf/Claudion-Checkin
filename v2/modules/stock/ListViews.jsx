/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, Button, Card, DetailCard, Empty, Header, ListRow, ModuleHeader, Screen, SearchField, SectionHead, Segment, Stat, Txt } from '../../ui';
import { Code, EntryRows, place, signed } from './parts';

/** K8. */
export function ItemsView({ stock, query, onQuery, onOpen, tabbed }) {
  const { t } = useT();
  const wanted = query.trim().toLowerCase();
  const shown = stock.items.filter((item) => `${item.name} ${item.code} ${item.barcode}`.toLowerCase().includes(wanted));
  const empty = <Empty icon="search-outline" title={t('No item matches')} body={t('Try the name, the code or the number under the barcode.')} />;
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('Items')} subtitle={t('Stock · {{place}}', { place: place(stock) })} />}>
      <SearchField placeholder={t('Search items or codes')} value={query} onChangeText={onQuery} />
      {shown.length ? (
        <Card flush>
          {shown.map((item, i) => (
            <ListRow key={item.code} icon="cube-outline" title={item.name} meta={<Txt s="bodyS" c="ink3" ltr>{item.code}</Txt>} value={item.qty} last={i === shown.length - 1} onPress={() => onOpen(item)} />
          ))}
        </Card>
      ) : <Appear rise={4} accessibilityLiveRegion="polite">{empty}</Appear>}
    </Screen>
  );
}

/** K9. `entries` are this item's counts, newest first. */
export function ItemView({ item, shelf, entries, onCount, onOpenEntry, onBack, warehouse }) {
  const { t, language } = useT();
  const latest = entries[0];
  return (
    <Screen header={<Header title={item.name} subtitle={item.code} onBack={onBack} />} footer={<Button icon="create-outline" label={t('Count again')} onPress={onCount} />}>
      <View style={{ flexDirection: 'row', gap: SPACE.lg }}>
        <Stat label={t('Counted')} value={item.qty} unit={item.unit} />
        {latest ? <Stat label={t('Last change')} value={signed(latest.qty - latest.was)} /> : null}
      </View>
      <DetailCard rows={[[t('Warehouse'), warehouse], [t('Shelf'), shelf], [t('Barcode'), <Code c="ink">{item.barcode}</Code>], [t('Unit'), t('Piece')]]} />
      <SectionHead title={t('Counts')} />
      <Card flush>
        {entries.map((entry, i) => (
          <ListRow
            key={entry.id}
            icon="create-outline"
            title={`${entry.qty} ${item.unit}`}
            meta={t('{{when}} · by you', { when: entry.at.toDateString() === new Date().toDateString() ? t('Today, {{time}}', { time: formatClock(entry.at) }) : formatDay(entry.at, language, { weekday: true }) })}
            last={i === entries.length - 1}
            chevron={false}
            onPress={() => onOpenEntry(entry)}
          />
        ))}
      </Card>
    </Screen>
  );
}

/** K10. `entries` carry their item. */
export function EntriesView({ entries, today, tab, onTab, onOpen, onScan, tabbed }) {
  const { t } = useT();
  const shown = tab === 'today' ? today : entries;
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('Entries')} subtitle={t('Stock · {{n}} today', { n: today.length })} />}>
      <Segment value={tab} onChange={onTab} options={[{ value: 'today', label: t('Today'), count: today.length }, { value: 'all', label: t('All'), count: entries.length }]} />
      {shown.length ? <EntryRows entries={shown} onOpen={onOpen} /> : <Empty icon="list-outline" title={t('Nothing counted yet')} body={t('Counts you save appear here.')} />}
      <Button icon="scan-outline" label={t('Scan an item')} onPress={onScan} />
    </Screen>
  );
}
