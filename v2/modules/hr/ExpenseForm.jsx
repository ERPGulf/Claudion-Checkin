/* eslint-disable react/prop-types */
import React, { useEffect, useState } from 'react';
import useExpenseClaimForm from '../../../hooks/useExpenseClaimForm';
import useExpenseClaims from '../../../hooks/useExpenseClaims';
import { toDate } from '../../format';
import { useT } from '../../strings';
import { AttachSheet, DatePicker, useOutcome } from './formKit';
import { ExpenseFormView } from './ExpenseFormView';

export default function ExpenseForm({ navigation }) {
  const { t } = useT();
  const outcome = useOutcome({ sent: t('Expense claim sent'), failed: t('Your claim wasn’t sent'), go: (nav) => nav.popTo('HR', { screen: 'HR requests' }) });
  const { addClaim, isCreating, resetFormFlag } = useExpenseClaims(outcome);
  const form = useExpenseClaimForm({ onSubmit: addClaim, resetSignal: resetFormFlag });
  const [tried, setTried] = useState(false);
  useEffect(() => setTried(false), [resetFormFlag]);

  const errors = {
    date: form.dateMissing ? t('Choose the date.') : null,
    type: form.typeMissing ? t('Choose a type.') : null,
    amount: form.amountInvalid || Number(form.amount) <= 0 ? t('Enter an amount above zero.') : null,
  };
  const submit = () => {
    setTried(true);
    if (!Object.values(errors).some(Boolean)) form.handleSubmit();
  };
  return (
    <ExpenseFormView
      onBack={navigation.goBack}
      date={form.expenseDate}
      onDate={form.showDatePicker}
      type={form.expenseType}
      types={form.expenseTypes}
      typeOpen={form.isTypeSheetVisible}
      onOpenType={form.openTypeSheet}
      onCloseType={form.closeTypeSheet}
      onType={form.selectExpenseType}
      amount={form.amount}
      onAmount={form.setAmount}
      description={form.description}
      onDescription={form.setDescription}
      file={form.fileUrl}
      onFile={form.pickFile}
      onRemoveFile={form.handleRemoveAttachment}
      errors={tried ? errors : undefined}
      problem={outcome.problem}
      sending={isCreating}
      onSubmit={submit}
      sheets={(
        <>
          <DatePicker
            visible={form.showPicker}
            title={t('Date')}
            value={toDate(form.expenseDate)}
            onChange={form.handleDateChange}
            onDone={() => {
              // Done without turning the wheel accepts the day it shows.
              if (form.dateMissing) form.handleDateChange(null, new Date());
              form.closeDatePicker();
            }}
          />
          <AttachSheet visible={form.isBottomSheetVisible} onClose={form.closeBottomSheet} onCamera={form.handlePickCamera} onGallery={form.handlePickGallery} onDocument={form.handlePickDocument} />
        </>
      )}
    />
  );
}
