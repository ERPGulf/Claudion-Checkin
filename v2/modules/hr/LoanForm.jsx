/* eslint-disable react/prop-types */
import React, { useEffect, useState } from 'react';
import useLoanApplication from '../../../hooks/useLoanApplication';
import { useT } from '../../strings';
import { SelectField } from '../../ui';
import { AttachSheet, useOutcome } from './formKit';
import { LoanFormView } from './LoanFormView';

export default function LoanForm({ navigation }) {
  const { t } = useT();
  const outcome = useOutcome({ sent: t('Loan request sent'), failed: t('Your request wasn’t sent'), go: (nav) => nav.popTo('HR', { screen: 'HR requests' }) });
  const form = useLoanApplication(outcome);
  const [tried, setTried] = useState(false);

  // The server needs a repayment method and accepts one: a fixed monthly amount.
  // The page says so in words. Add a SelectField when a second method exists.
  const { repaymentMethod, repaymentMethods, selectRepaymentMethod } = form;
  useEffect(() => { if (!repaymentMethod) selectRepaymentMethod(repaymentMethods[0]); }, [repaymentMethod, repaymentMethods, selectRepaymentMethod]);

  const positive = t('Enter an amount above zero.');
  const errors = {
    product: form.productMissing ? t('Choose a loan.') : null,
    amount: form.amountMissing || form.amountInvalid ? positive : null,
    monthly: form.repaymentAmountMissing || form.repaymentAmountInvalid ? positive : null,
    reason: form.reasonMissing ? t('Say what the loan is for.') : null,
    file: form.file1Missing ? t('Add a file. HR needs it for a loan.') : null,
  };
  const submit = () => {
    setTried(true);
    if (!Object.values(errors).some(Boolean)) form.handleSubmit();
  };
  return (
    <LoanFormView
      onBack={navigation.goBack}
      product={form.productName}
      products={form.loanProducts.map((item) => item?.product_name).filter(Boolean)}
      productOpen={form.isProductSheetVisible}
      onOpenProduct={form.openProductSheet}
      onCloseProduct={form.closeProductSheet}
      onProduct={form.selectProduct}
      amount={form.amount}
      onAmount={form.setAmount}
      monthly={form.repaymentAmount}
      onMonthly={form.setRepaymentAmount}
      reason={form.reason}
      onReason={form.setReason}
      file1={form.file1}
      file2={form.file2}
      onFile1={form.pickFile1}
      onFile2={form.pickFile2}
      onRemoveFile1={form.removeFile1}
      onRemoveFile2={form.removeFile2}
      errors={tried ? errors : undefined}
      problem={outcome.problem}
      sending={form.isPending}
      onSubmit={submit}
      sheets={<AttachSheet visible={form.isBottomSheetVisible} onClose={form.closeBottomSheet} onCamera={form.handlePickCamera} onGallery={form.handlePickGallery} onDocument={form.handlePickDocument} />}
    />
  );
}
