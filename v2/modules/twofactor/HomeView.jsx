/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, Banner, Icon, Button, Card, LinkButton, ListRow, ModuleHeader, Result, Screen, SectionHead, Status, Txt } from '../../ui';
import { ApprovalCard, CodeCard, DeviceTile, codeRow, deviceStatus, lastUsed } from './parts';

function Devices({ devices, onManage }) {
  const { t, language } = useT();
  return (
    <View style={{ gap: SPACE.md }}>
      <SectionHead title={t('Trusted devices')} count={devices.length} action={t('Manage')} onAction={onManage} />
      <Card flush>
        {devices.map((d, i) => (
          <ListRow key={d.id} leading={<DeviceTile device={d} />} title={d.name} meta={d.usage ? t(d.usage) : lastUsed(d.lastUsed, t, language)} end={deviceStatus(d, t, true)} last={i === devices.length - 1} chevron={false} />
        ))}
      </Card>
    </View>
  );
}

/**
 * Main screen of the module. `codes` is null while locked: the code text is never
 * passed in then. `left` is the seconds left of the current code, `lockIn` of the unlock.
 */
export default function HomeView({ accounts, request, devices, codes, left, lockIn, offline, busy, onApprove, onDeny, onUnlock, onLock, onAdd, onAccount, onManage }) {
  const { t } = useT();
  const unlocked = !!codes;
  const subtitle = !accounts.length ? t('Off') : offline ? t('On · {{count}} accounts', { count: accounts.length }) : t('On · {{accounts}} accounts · {{devices}} devices', { accounts: accounts.length, devices: devices.length });

  if (!accounts.length) {
    return (
      <Screen header={<ModuleHeader title={t('Two-factor')} subtitle={subtitle} />}>
        <Result icon="shield-checkmark-outline" tone="brand" title={t('Protect your sign-in')} body={t('Add your ERPNext account to approve sign-ins on this phone. It takes about a minute.')}>
          <Button label={t('Add an account')} icon="qr-code-outline" onPress={onAdd} style={{ alignSelf: 'stretch' }} />
        </Result>
      </Screen>
    );
  }

  const [first, ...rest] = accounts;
  return (
    <Screen header={<ModuleHeader title={t('Two-factor')} subtitle={subtitle} />} gap={SPACE.xl}>
      {offline ? <Banner tone="offline" title={t('You’re offline')} body={t('Approvals can’t reach this phone. Use a code instead.')} /> : null}
      {request && !offline ? (
        <View style={{ gap: SPACE.md }}>
          <SectionHead title={t('Needs you')} count={1} />
          <ApprovalCard request={request} busy={busy} onApprove={onApprove} onDeny={onDeny} note={` · ${t('just now')}`} />
        </View>
      ) : null}
      {/* Unlocking shows the codes, which ease in; locking hides them at once. */}
      {unlocked && !offline ? (
        <Appear rise={4} style={{ marginBottom: -SPACE.md }}>
          <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
            <Icon name="eye-outline" size={20} c="ok" />
            <View style={{ flex: 1 }}><Txt s="bodyS" c="ink2">{t('Unlocked with Face ID · locks again in {{count}} s', { count: lockIn })}</Txt></View>
            <LinkButton label={t('Lock now')} onPress={onLock} />
          </View>
        </Appear>
      ) : null}
      <View style={{ gap: SPACE.md }}>
        <SectionHead title={t('Codes')} count={accounts.length} action={offline ? undefined : t('Add')} onAction={onAdd} />
        {unlocked ? (
          <Appear rise={4} style={{ gap: SPACE.md }}>
            <CodeCard account={first} code={codes[first.id]} left={left} onPress={() => onAccount(first.id)} />
            <Card flush>
              {rest.map((a, i) => <ListRow key={a.id} {...codeRow(a, { code: codes[a.id], onPress: () => onAccount(a.id), last: i === rest.length - 1 })} />)}
            </Card>
            <Txt s="bodyS" c="ink2">{offline ? t('Codes are made on this phone, so they work without a connection.') : t('Tap a code to copy it. New codes every 30 s, also without internet.')}</Txt>
          </Appear>
        ) : (
          <>
            <Banner tone="offline" icon="lock-closed-outline" title={t('Codes are locked')} body={t('Unlock with Face ID to see them. Codes work offline.')} />
            <Card flush>
              {accounts.map((a, i) => <ListRow key={a.id} {...codeRow(a, { last: i === accounts.length - 1 })} />)}
            </Card>
            <Button kind="secondary" label={t('Unlock with Face ID')} icon="scan-outline" onPress={onUnlock} />
          </>
        )}
      </View>
      {offline ? null : <Devices devices={devices} onManage={onManage} />}
    </Screen>
  );
}
