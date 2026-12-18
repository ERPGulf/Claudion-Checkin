/* eslint-disable react/prop-types */
import React from 'react';
import { useT } from '../../strings';
import { Banner, TextField } from '../../ui';
import { FileSlot, FormScreen } from './parts';

/** E10. */
export function ComplaintFormView({ onBack, message, onMessage, file, onFile, onRemoveFile, error, problem, sending, onSubmit, sheets }) {
  const { t } = useT();
  return (
    <FormScreen title={t('Make a complaint')} subtitle={t('Only HR sees this')} onBack={onBack} problem={problem} problemTitle={t('Your complaint wasn’t sent')} action={t('Send complaint')} sending={sending} onSubmit={onSubmit} sheets={sheets}>
      <TextField label={t('What happened?')} hint={t('Say what happened, where and when.')} value={message} onChangeText={onMessage} multiline error={error} />
      <FileSlot label={t('Attachment')} file={file} onPick={onFile} onRemove={onRemoveFile} />
      <Banner title={t('You can’t see it later in the app')} body={t('HR replies to you directly. Keep a copy if you need one.')} />
    </FormScreen>
  );
}
