/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { formatClock } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Banner, Button, Card, DetailCard, Icon, ModuleHeader, Screen, SectionHead, Txt } from '../../ui';
import { Code, EntryRows, place, signed } from './parts';

/** The Scan tab: H2 and K90 online, K13 offline. `entries` are today's, newest first. */
export default function ScanTabView({ stock, entries, offline, updated, onScan, onShelf, onRetry, onOpen, tabbed }) {
  const { t } = useT();
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('Scan')} subtitle={t('Stock · {{place}}', { place: place(stock) })} />}>
      {offline ? (
        <>
          <Banner tone="offline" title={t('You’re offline')} body={t('Counting needs a connection, so two people don’t overwrite each other.')} />
          <Button kind="secondary" icon="refresh" label={t('Try again')} onPress={onRetry} />
        </>
      ) : (
        <>
          <PressableScale onPress={onShelf} scaleTo={0.99} accessibilityLabel={`${t('Shelf')}, ${stock.shelf}`}>
            <DetailCard rows={[[t('Warehouse'), stock.warehouse.name], [t('Shelf'), <Code c="ink">{stock.shelf}</Code>]]} />
          </PressableScale>
          <Card teal style={{ alignItems: 'center', gap: SPACE.md, paddingHorizontal: SPACE.lg }}>
            <Icon name="barcode-outline" size={56} c="accentBright" />
            <Txt s="bodyS" c="onDark2" align="center">{t('Point the camera at an item barcode')}</Txt>
            <Button icon="scan-outline" label={t('Scan item')} onPress={onScan} style={{ alignSelf: 'stretch' }} />
          </Card>
          <Txt s="bodyS" c="ink3">{t('To change shelf, scan the shelf label.')}</Txt>
        </>
      )}
      <SectionHead title={t('Today’s entries')} count={entries.length} />
      <EntryRows
        entries={entries}
        onOpen={onOpen}
        meta={offline ? undefined : (entry) => t('{{shelf}} · counted {{qty}}, was {{was}}', { shelf: entry.shelf, qty: entry.qty, was: entry.was })}
        value={offline ? undefined : () => null}
        end={offline ? undefined : (entry, c) => <Txt s="bodyM" c={entry.qty >= entry.was ? 'ok' : 'alert'}>{signed(entry.qty - entry.was)}</Txt>}
      />
      {offline && updated ? <View><Txt s="bodyS" c="ink3">{t('Updated today, {{time}}', { time: formatClock(updated) })}</Txt></View> : null}
    </Screen>
  );
}
