/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { countLeaveDays, leaveTypeIcon } from '../../../utils/leaveRequest';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, Banner, Button, CheckRow, SelectField, Sheet, TextField, Txt } from '../../ui';
import { ChoiceSheet, FileSlot, FormScreen, Pair } from './parts';
import { calendarDays, fieldDay, longDay, leaveTypeLabel } from './words';

// leaveTypeIcon knows English names only, and annual leave shows a calendar, as in HR's request list.
const ICONS = [[/annual|سنوي/i, 'calendar-clear-outline'], [/عارض/, 'cafe-outline'], [/مرض/, 'medkit-outline'], [/بدون راتب/, 'wallet-outline']];
const typeIcon = (type) => ICONS.find(([pattern]) => pattern.test(type))?.[1] || leaveTypeIcon(type);

/** E5, E6, E7. `from` and `to` stay empty until the person picks a date. */
export function LeaveFormView({ onBack, type, types, typeOpen, onOpenType, onCloseType, onType, from, to, onFrom, onTo, remote, agreed, onAgree, policy, reason, onReason, file, onFile, onRemoveFile, errors = {}, problem, sending, onSubmit, sheets }) {
  const { t, language } = useT();
  const [reading, setReading] = useState(false);
  const days = from && to ? countLeaveDays(from, to) : null;
  return (
    <FormScreen
      title={t('Request leave')}
      onBack={onBack}
      problem={problem}
      problemTitle={t('Your request wasn’t sent')}
      action={t('Send request')}
      sending={sending}
      onSubmit={onSubmit}
      sheets={(
        <>
          <ChoiceSheet visible={typeOpen} onClose={onCloseType} title={t('Leave type')} value={type} options={types.map((value) => ({ value, label: leaveTypeLabel(value, t), icon: typeIcon(value) }))} onSelect={onType} emptyTitle={t('Your company has no leave types for you yet')} />
          <Sheet visible={reading} onClose={() => setReading(false)} title={t('Remote work policy')} footer={<Button kind="dark" label={t('I’ve read it and I agree')} onPress={() => { onAgree(true); setReading(false); }} />}>
            <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: SPACE.gutter, paddingTop: 0 }}><Txt c="ink2">{policy}</Txt></ScrollView>
          </Sheet>
          {sheets}
        </>
      )}
    >
      <SelectField label={t('Leave type')} value={leaveTypeLabel(type, t)} placeholder={t('Choose a type')} onPress={onOpenType} error={errors.type} />
      <Pair>
        <SelectField label={t('From')} value={fieldDay(from, language)} placeholder={t('Choose')} icon="calendar-outline" onPress={onFrom} error={errors.dates} />
        <SelectField label={t('To')} value={fieldDay(to, language)} placeholder={t('Choose')} icon="calendar-outline" onPress={onTo} />
      </Pair>
      {days ? <Banner title={calendarDays(days, t)} body={days === 1 ? longDay(from, language, { weekday: true }) : t('Weekends inside the dates are counted.')} /> : null}
      {remote ? (
        // Arrives with the choice of Remote, which is what asks for it.
        <Appear style={{ gap: SPACE.lg }}>
          <CheckRow label={t('I’ve read the remote work policy')} hint={t('Needed for remote days. Tap to read it.')} value={agreed} onChange={(next) => (next ? setReading(true) : onAgree(false))} />
          {errors.agreed ? <Banner tone="alert" body={errors.agreed} /> : null}
        </Appear>
      ) : null}
      <TextField label={t('Reason')} hint={t('Optional. Your manager sees this note.')} value={reason} onChangeText={onReason} />
      <FileSlot label={t('Attachment')} file={file} onPick={onFile} onRemove={onRemoveFile} />
    </FormScreen>
  );
}
