/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { formatClock, formatDay, formatRange } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { AttachField, Banner, Button, Chip, Chips, Field, Header, Icon, Screen, SelectField, TextField } from '../../ui';
import { countDays, offeredTypes } from './requests';

const Pair = ({ children }) => <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>{children}</View>;

/** What is still wrong with the answers. Same rules as hooks/useAttendanceRequest. */
export function findErrors(t, language, { type, needsReason, reason, from, start, rangeInvalid, timesInvalid }) {
  return {
    type: type ? null : t('Choose a type.'),
    to: rangeInvalid ? t('Choose a date on or after {{day}}', { day: formatDay(from, language) }) : null,
    end: timesInvalid ? t('Choose a time after {{time}}', { time: formatClock(start) }) : null,
    reason: needsReason && !reason?.trim() ? t('Add a reason so your manager can decide.') : null,
  };
}

/**
 * D5 and D6. `chooseType` shows the types when the form was opened without one.
 * `needsReason` is off while the server has no field for the note.
 */
export function FormView({
  type, chooseType, onType, from, to, start, end, onFrom, onTo, onStart, onEnd, needsReason, reason, onReason,
  file, onAttach, onRemoveFile, errors = {}, failed, sending, onSend, onBack, children,
}) {
  const { t, language } = useT();
  const day = (value) => formatDay(value, language, { weekday: true });
  // Arabic weekday names are too long for half a row.
  const fieldDay = (value) => formatDay(value, language, { weekday: language !== 'ar' });
  const wrong = Object.values(errors).filter(Boolean).length;
  const days = countDays(from, to);
  return (
    <>
      <Screen
        header={<Header title={type && !chooseType ? t(type.title) : t('New request')} subtitle={t('Attendance request')} onBack={onBack} />}
        footer={<Button icon="send-outline" label={t('Send request')} loading={sending} onPress={onSend} />}
      >
        {wrong ? <Banner tone="alert" title={t('Check {{count}} fields', { count: wrong })} body={t('Your answers are kept. Fix these, then send again.', { count: wrong })} />
          : failed ? <Banner tone="alert" title={t('Your request wasn’t sent')} body={t('Your answers are kept. Check your connection, then send it again.')} /> : null}
        {chooseType ? (
          <Field label={t('Type')} error={errors.type}>
            <Chips>{offeredTypes.filter((option) => !option.sample).map((option) => <Chip key={option.value} label={t(option.title)} on={option.value === type?.value} onPress={() => onType(option)} />)}</Chips>
          </Field>
        ) : null}
        <Pair>
          <SelectField style={{ flex: 1 }} label={t('From')} value={fieldDay(from)} icon="calendar-outline" onPress={onFrom} />
          <SelectField style={{ flex: 1 }} label={t('To')} value={fieldDay(to)} icon={errors.to ? 'alert-circle-outline' : 'calendar-outline'} error={errors.to} onPress={onTo} />
        </Pair>
        <Pair>
          <SelectField style={{ flex: 1 }} label={t('Start')} value={formatClock(start)} icon="time-outline" onPress={onStart} />
          <SelectField style={{ flex: 1 }} label={t('End')} value={formatClock(end)} icon={errors.end ? 'alert-circle-outline' : 'time-outline'} error={errors.end} onPress={onEnd} />
        </Pair>
        {needsReason ? (
          <TextField
            label={t('Reason')}
            value={reason}
            onChangeText={onReason}
            placeholder={type?.value === 'On Duty' ? t('Where did you work, and for whom?') : undefined}
            hint={t('Your manager sees this note.')}
            error={errors.reason}
            end={errors.reason ? <View style={{ alignSelf: 'center' }}><Icon name="alert-circle-outline" size={20} c="alert" /></View> : null}
          />
        ) : null}
        <AttachField label={t('Attachment')} file={file} onPress={onAttach} onRemove={onRemoveFile} />
        {wrong || days < 1 ? null : (
          <Banner title={t('{{count}} days', { count: days })} body={t('{{days}}. You can ask for today or an earlier day.', { days: days > 1 ? formatRange(from, to, language) : day(from) })} />
        )}
      </Screen>
      {children}
    </>
  );
}
