/* eslint-disable react/prop-types */
import React from 'react';
import { expenseTypeIcon } from '../../../utils/expenseClaims';
import { useT } from '../../strings';
import { SelectField, TextField } from '../../ui';
import { ChoiceSheet, FileSlot, FormScreen, Pair } from './parts';
import { fieldDay, toAmount } from './words';

/** E8 and E21. */
export function ExpenseFormView({ onBack, date, onDate, type, types, typeOpen, onOpenType, onCloseType, onType, amount, onAmount, description, onDescription, file, onFile, onRemoveFile, errors = {}, problem, sending, onSubmit, sheets }) {
  const { t, language } = useT();
  return (
    <FormScreen
      title={t('Claim an expense')}
      onBack={onBack}
      problem={problem}
      problemTitle={t('Your claim wasn’t sent')}
      action={t('Send claim')}
      sending={sending}
      onSubmit={onSubmit}
      sheets={(
        <>
          <ChoiceSheet visible={typeOpen} onClose={onCloseType} title={t('Type')} value={type} options={types.map((value) => ({ value, label: value, icon: expenseTypeIcon(value) }))} onSelect={onType} emptyTitle={t('Your company has no expense types yet')} />
          {sheets}
        </>
      )}
    >
      <Pair>
        <SelectField label={t('Date')} value={fieldDay(date, language)} placeholder={t('Choose')} icon="calendar-outline" onPress={onDate} error={errors.date} />
        <SelectField label={t('Type')} value={type} placeholder={t('Choose')} onPress={onOpenType} error={errors.type} />
      </Pair>
      <TextField label={t('Amount')} hint={t('In your company’s currency')} value={amount} onChangeText={(text) => onAmount(toAmount(text))} keyboardType="decimal-pad" error={errors.amount} />
      <TextField label={t('Description')} hint={t('Optional')} value={description} onChangeText={onDescription} />
      <FileSlot label={t('Receipt')} file={file} onPick={onFile} onRemove={onRemoveFile} />
    </FormScreen>
  );
}
