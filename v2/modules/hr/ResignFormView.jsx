/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Button, DetailCard, Dialog, Header, Result, Screen, SelectField, TextField, Txt } from '../../ui';
import { FileSlot, FormScreen } from './parts';
import { longDay } from './words';

/**
 * E11, and E12 when `asking`. `lastDay` is the design's wording, "Last working
 * day". The server stores the date we send as the resignation date, and has
 * another field for the last working day that the app cannot fill yet
 * (docs/claudion-2/api/hr.md). Until it can, the page asks for what is stored.
 */
export function ResignFormView({ lastDay, onBack, date, onDate, reason, onReason, file1, file2, onFile1, onFile2, onRemoveFile1, onRemoveFile2, errors = {}, problem, sending, onSubmit, asking, onCancel, onConfirm, sheets }) {
  const { t, language } = useT();
  return (
    <FormScreen
      title={t('Resign')}
      subtitle={t('Your manager and HR are told')}
      onBack={onBack}
      problem={problem}
      problemTitle={t('Your resignation wasn’t sent')}
      action={t('Continue')}
      icon="arrow-forward"
      sending={sending}
      onSubmit={onSubmit}
      sheets={(
        <>
          <Dialog
            visible={asking}
            icon="exit-outline"
            tone="alert"
            title={t('Send your resignation?')}
            body={t(lastDay ? 'Your last working day will be {{date}}. You can’t withdraw it from the app.' : 'Your resignation will be dated {{date}}. You can’t withdraw it from the app.', { date: longDay(date, language, { year: true }) })}
            cancel={{ label: t('Not now'), onPress: onCancel }}
            confirm={{ label: t('Send'), kind: 'danger', onPress: onConfirm }}
          />
          {sheets}
        </>
      )}
    >
      <SelectField label={lastDay ? t('Last working day') : t('Resignation date')} value={formatDay(date, language, { weekday: true, year: true })} placeholder={t('Choose')} icon="calendar-outline" onPress={onDate} error={errors.date} />
      <TextField label={t('Reason')} value={reason} onChangeText={onReason} multiline error={errors.reason} />
      <View style={{ gap: SPACE.sm }}>
        <FileSlot label={t('Attachments')} file={file1} onPick={onFile1} onRemove={onRemoveFile1} />
        {file1 || file2 ? <FileSlot title={t('Add another file')} file={file2} onPick={onFile2} onRemove={onRemoveFile2} /> : null}
      </View>
    </FormScreen>
  );
}

/** E13. */
export function ResignSentView({ lastDay, reference, date, sentAt, onDone }) {
  const { t, language } = useT();
  return (
    <Screen header={<Header title={t('Resign')} onBack={onDone} />} footer={<Button label={t('Done')} icon="checkmark" onPress={onDone} />}>
      <Result title={t('Resignation sent')} body={t('HR will contact you about the next steps.')} />
      <DetailCard
        rows={[
          [t('Reference'), <Txt key="reference" s="monoM" ltr>{reference}</Txt>],
          [lastDay ? t('Last day') : t('Resignation date'), longDay(date, language, { weekday: true, year: true })],
          [t('Sent'), t('{{day}}, {{time}}', { day: formatDay(sentAt, language, { weekday: true }), time: formatClock(sentAt) })],
        ]}
      />
    </Screen>
  );
}
