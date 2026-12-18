/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Banner, Button, Card, DetailCard, Header, LinkButton, ListRow, Screen, SectionHead, Sheet, Status, Txt } from '../../ui';
import { DeviceTile, dayAndTime, deviceStatus, lastUsed } from './parts';
import { TODAY } from './sample';

/** F10. `open` is the device whose sheet is showing. */
export function DevicesView({ devices, open, onOpen, onClose, onRemove, onBack }) {
  const { t, language } = useT();
  return (
    <>
      <Screen header={<Header title={t('Trusted devices')} subtitle={t('{{count}} devices can skip the sign-in question', { count: devices.length })} onBack={onBack} />}>
        <Card flush>
          {devices.map((d, i) => (
            <ListRow key={d.id} leading={<DeviceTile device={d} />} title={d.name} meta={d.usage ? t(d.usage) : lastUsed(d.lastUsed, t, language)} end={deviceStatus(d, t)} chevron={d.status !== 'this'} onPress={d.status === 'this' ? undefined : () => onOpen(d.id)} last={i === devices.length - 1} />
          ))}
        </Card>
      </Screen>
      <Sheet
        visible={!!open}
        onClose={onClose}
        title={open?.name}
        footer={open ? (
          <>
            <Button kind="danger" label={t('Remove this device')} icon="trash-outline" onPress={() => onRemove(open.id)} />
            <LinkButton label={t('Keep it')} onPress={onClose} />
          </>
        ) : null}
      >
        {open ? (
          <View style={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.lg }}>
            <DetailCard rows={[[t('Last used'), dayAndTime(open.lastUsed, language)], [t('Place'), open.place], [t('Trusted since'), formatDay(open.trusted, language, { weekday: true })]]} />
          </View>
        ) : null}
      </Sheet>
    </>
  );
}

const RESULTS = { approved: ['Approved', 'ok'], denied: ['Denied', 'alert'], code: ['Code', 'neutral'] };

/** F11. */
export function HistoryView({ items, onBack }) {
  const { t, language } = useT();
  const when = (item) => {
    if (item.at.slice(0, 10) === TODAY) return formatClock(item.at);
    return item.time ? dayAndTime(item.at, language) : formatDay(item.at, language);
  };
  const row = (item, last) => (
    <ListRow key={item.id} icon={item.icon} tone={RESULTS[item.result][1]} title={item.device} meta={`${item.place} · ${when(item)}`} end={<Status label={t(RESULTS[item.result][0])} tone={RESULTS[item.result][1]} />} chevron={false} last={last} />
  );
  const today = items.filter((i) => i.at.slice(0, 10) === TODAY);
  const earlier = items.filter((i) => i.at.slice(0, 10) !== TODAY);
  return (
    <Screen header={<Header title={t('Sign-in history')} subtitle={t('Last 30 days')} onBack={onBack} />}>
      {today.length ? <View style={{ gap: SPACE.md }}><SectionHead title={t('Today')} /><Card flush>{today.map((i, n) => row(i, n === today.length - 1))}</Card></View> : null}
      {earlier.length ? <View style={{ gap: SPACE.md }}><SectionHead title={t('Earlier')} /><Card flush>{earlier.map((i, n) => row(i, n === earlier.length - 1))}</Card></View> : null}
      <Txt s="bodyS" c="ink2">{t('Don’t recognise one? Change your password in ERPNext and tell your admin.')}</Txt>
    </Screen>
  );
}

const NEW_PHONE_STEPS = ['Ask your admin to reset your two-factor', 'Open ERPNext on a computer and sign in', 'Scan the new QR code within 60 minutes'];

/** F12. Information only. */
export function NewPhoneView({ onBack }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <Screen header={<Header title={t('Lost or new phone')} onBack={onBack}><Txt c="ink2">{t('Your company’s admin moves two-factor to a new phone. It takes a few minutes.')}</Txt></Header>}>
      <View style={{ borderRadius: 16, backgroundColor: c.sunken, paddingHorizontal: SPACE.md }}>
        {NEW_PHONE_STEPS.map((step, i) => (
          <View key={step} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 56, borderBottomWidth: i === 2 ? 0 : 1, borderBottomColor: c.line }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}><Txt s="badge" c="accent" ltr>{i + 1}</Txt></View>
            <Txt s="bodyM" style={{ flex: 1 }}>{t(step)}</Txt>
          </View>
        ))}
      </View>
      <Banner tone="warn" title={t('Lost your phone?')} body={t('Tell your admin straight away, so nobody can approve a sign-in with it.')} />
    </Screen>
  );
}
