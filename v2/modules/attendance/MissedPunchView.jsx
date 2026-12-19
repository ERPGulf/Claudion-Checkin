/* eslint-disable react/prop-types */
import React from 'react';
import { SPACE } from '../../theme';
import { useT } from '../../strings';
import { formatDay } from '../../format';
import { Banner, Button, Chip, Chips, Field, Header, Row, Screen, SelectField, TextField, tick } from '../../ui';

const TYPES = ['Missed punch', 'Work from home', 'On duty'];

/** A6. `form`: { date, out, time, reason }. */
export default function MissedPunchView({ form, approver, onType, onChange, onSend, onBack }) {
  const { t, language } = useT();
  return (
    <Screen
      header={<Header title={t('New request')} subtitle={t('Attendance')} onBack={onBack} />}
      footer={<Button icon="send-outline" label={t('Send request')} disabled={!form.reason.trim()} onPress={onSend} />}
    >
      <Field label={t('Type')}>
        <Chips>{TYPES.map((type, i) => <Chip key={type} label={t(type)} on={!i} onPress={() => i && onType(type)} />)}</Chips>
      </Field>
      <TextField label={t('Date')} value={formatDay(form.date, language, { weekday: true, year: true })} editable={false} />
      <Row gap={SPACE.md} style={{ alignItems: 'flex-start' }}>
        <SelectField label={t('Punch')} value={form.out ? t('Check out') : t('Check in')} onPress={() => { tick(); onChange({ out: !form.out }); }} style={{ flex: 1 }} />
        <TextField label={t('Time')} value={form.time} onChangeText={(time) => onChange({ time })} keyboardType="numbers-and-punctuation" maxLength={5} style={{ flex: 1 }} />
      </Row>
      <TextField label={t('Reason')} hint={t('Your manager sees this.')} value={form.reason} onChangeText={(reason) => onChange({ reason })} />
      <Banner title={t('What happens next')} body={t('{{name}} approves it. You’ll get a notification, and {{day}} updates in History.', { name: approver, day: formatDay(form.date, language, { weekday: true }) })} />
    </Screen>
  );
}
