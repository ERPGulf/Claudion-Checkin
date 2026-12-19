/* eslint-disable react/prop-types */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Appear, Banner, Button, Empty, LoadError, Sheet, SkeletonList, Status, Toggle, Txt } from '../../ui';

/**
 * Punches saved on this phone and what happens to them. `items`:
 * [{ key, title, status: { label, tone }, text, note, onCheck, checking }].
 */
export default function SyncView({ visible, onClose, loading, error, onRetry, notice, items, canSend, sending, onSend, alerts }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('Punches on this phone')}
      footer={canSend || sending ? <Button kind="dark" label={sending ? t('Sending') : t('Send now')} loading={sending} onPress={onSend} /> : null}
    >
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.gutter, gap: SPACE.lg }}>
        {notice ? <Banner tone="info" title={notice} /> : null}
        {/* Fades in when the list replaces the skeleton or an error, after a retry. */}
        <Appear when={loading ? 'loading' : error ? 'error' : items.length ? 'items' : 'empty'} initial={false} rise={0}>
          {loading ? <SkeletonList rows={2} /> : error ? <LoadError title={t('Could not read saved punches')} body={t('Nothing is deleted. Try again in a moment.')} onRetry={onRetry} /> : items.length ? (
            <View>
              {items.map((item, i) => (
                <View key={item.key} style={{ gap: SPACE.xs, paddingVertical: SPACE.md, borderBottomWidth: i < items.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
                  <Txt s="bodyM">{item.title}</Txt>
                  {/* A punch whose state moves after "Send now" or a server check shows it moved. */}
                  <Appear when={item.status.label} initial={false} rise={4} style={{ gap: SPACE.xs }}>
                    <Status {...item.status} />
                    <Txt s="bodyS" c="ink2">{item.text}</Txt>
                    {item.note ? <Txt s="bodyS" c="ink3">{item.note}</Txt> : null}
                  </Appear>
                  {item.onCheck ? <Button size="M" kind="secondary" label={t('Check with the server')} onPress={item.onCheck} loading={item.checking} style={{ alignSelf: 'flex-start', marginTop: SPACE.xs }} /> : null}
                </View>
              ))}
            </View>
          ) : <Empty card={false} icon="cloud-done-outline" title={t('Nothing waiting to send')} body={t('Punches made without a connection show here until they are sent.')} />}
        </Appear>
        {alerts ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.lg }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt s="bodyM">{t('Offline sync alerts')}</Txt>
              <Txt s="bodyS" c="ink3">{alerts.supported ? t('Shows a message when punches wait for your administrator. Punches that need a correction are always shown.') : t('Your company’s server does not take punches made offline, so these alerts are off. Punches stay saved.')}</Txt>
            </View>
            <Toggle label={t('Offline sync alerts')} value={alerts.supported && alerts.on} disabled={!alerts.supported} onChange={alerts.onChange} />
          </View>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}
