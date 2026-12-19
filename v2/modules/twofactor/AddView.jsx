/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Appear, Banner, Button, Card, Header, Icon, ListRow, Result, Row, Screen, Status, Stepper, Tile, Txt } from '../../ui';
import { CodeCard } from './parts';

const CORNER = 44;

function Corner({ top, start }) {
  const { c } = useTheme();
  const r = 16;
  return (
    <View style={{
      position: 'absolute', width: CORNER, height: CORNER, [top ? 'top' : 'bottom']: 0, [start ? 'start' : 'end']: 0, borderColor: c.accentBright,
      [top ? 'borderTopWidth' : 'borderBottomWidth']: 4, [start ? 'borderStartWidth' : 'borderEndWidth']: 4,
      [`border${top ? 'Top' : 'Bottom'}${start ? 'Start' : 'End'}Radius`]: r,
    }}
    />
  );
}

/** F7. The frame only: no camera in this build. Tapping it, or the photos button, goes on with sample data. */
export function ScanView({ onBack, onSample }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <Screen header={<Header title={t('Add an account')} subtitle={t('Step 1 of 3 · Scan')} onBack={onBack} />} footer={<Button kind="secondary" label={t('Choose from photos')} icon="images-outline" onPress={onSample} />}>
      <PressableScale onPress={onSample} accessibilityLabel={t('Scan the setup QR')} scaleTo={0.99} style={{ height: 392, borderRadius: RADIUS.hero, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 220, height: 220, alignItems: 'center', justifyContent: 'center' }}>
          <Corner top start /><Corner top /><Corner start /><Corner />
          <Icon name="qr-code" size={84} c="onDark2" style={{ opacity: 0.4 }} />
        </View>
      </PressableScale>
      <Txt s="bodyS" c="ink2">{t('In ERPNext, open your user settings and turn on two-factor. It shows a QR code.')}</Txt>
    </Screen>
  );
}

const STEPS = ['Scan', 'Verify', 'Done'];

/** F3. The first code, to type into ERPNext. Only ever reached from the scan, so its content arrives as the next step. */
export function VerifyView({ account, left, onBack, onTyped }) {
  const { t } = useT();
  return (
    <Screen header={<Header title={t('Add an account')} subtitle={t('Step 2 of 3 · Verify')} onBack={onBack}><Stepper steps={STEPS.map((s) => t(s))} current={1} /></Header>} footer={<Button label={t('I typed the code')} icon="checkmark" onPress={onTyped} />}>
      <Appear style={{ gap: SPACE.lg }}>
        <Card>
          <Row gap={SPACE.md}>
            <Tile icon="qr-code-outline" tone="brand" size={64} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt s="headline">{account.name}</Txt>
              <Txt s="bodyS" c="ink3">{account.meta}</Txt>
              <Status label={t('QR scanned')} tone="ok" />
            </View>
          </Row>
        </Card>
        <View style={{ gap: SPACE.sm }}>
          <Txt s="heading" accessibilityRole="header">{t('Type this code in ERPNext')}</Txt>
          <Txt s="bodyS" c="ink2">{t('ERPNext asks for a code to finish turning on two-factor. Type the one below before it changes.')}</Txt>
        </View>
        <CodeCard account={account} code={account.code} left={left} />
        <Banner title={t('No text message needed')} body={t('This phone makes the code. If an SMS asks you for a code, it did not come from Claudion.')} />
      </Appear>
    </Screen>
  );
}

/** F8. */
export function AddedView({ onBack, onDone }) {
  const { t } = useT();
  const on = <Status label={t('On')} tone="ok" />;
  return (
    <Screen header={<Header title={t('Add an account')} subtitle={t('Step 3 of 3 · Done')} onBack={onBack} />} footer={<Button label={t('Done')} icon="checkmark" onPress={onDone} />}>
      <Result icon="shield-checkmark-outline" tone="ok" title={t('Two-factor is on')} body={t('Approve sign-ins on this phone, or use a code when there’s no connection.')} />
      <Card flush>
        <ListRow icon="notifications-outline" tone="ok" title={t('Approvals')} meta={t('Sign-in requests come to this phone')} end={on} chevron={false} />
        <ListRow icon="key-outline" tone="ok" title={t('Codes')} meta={t('Work without a connection')} end={on} chevron={false} last />
      </Card>
    </Screen>
  );
}
