/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { loanProductIcon } from '../../../utils/loanApplication';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Banner, SelectField, TextField } from '../../ui';
import { ChoiceSheet, FileSlot, FormScreen, Pair } from './parts';
import { toAmount } from './words';

/** E9. */
export function LoanFormView({ onBack, product, products, productOpen, onOpenProduct, onCloseProduct, onProduct, amount, onAmount, monthly, onMonthly, reason, onReason, file1, file2, onFile1, onFile2, onRemoveFile1, onRemoveFile2, errors = {}, problem, sending, onSubmit, sheets }) {
  const { t } = useT();
  return (
    <FormScreen
      title={t('Ask for a loan')}
      onBack={onBack}
      problem={problem}
      problemTitle={t('Your request wasn’t sent')}
      action={t('Send request')}
      sending={sending}
      onSubmit={onSubmit}
      sheets={(
        <>
          <ChoiceSheet visible={productOpen} onClose={onCloseProduct} title={t('Loan product')} value={product} options={products.map((value) => ({ value, label: value, icon: loanProductIcon(value) }))} onSelect={onProduct} emptyTitle={t('Your company has no loans to ask for yet')} />
          {sheets}
        </>
      )}
    >
      <SelectField label={t('Loan product')} value={product} placeholder={t('Choose a loan')} onPress={onOpenProduct} error={errors.product} />
      <Pair>
        <TextField label={t('Amount')} value={amount} onChangeText={(text) => onAmount(toAmount(text))} keyboardType="decimal-pad" error={errors.amount} />
        <TextField label={t('Pay back each month')} value={monthly} onChangeText={(text) => onMonthly(toAmount(text))} keyboardType="decimal-pad" error={errors.monthly} />
      </Pair>
      <Banner title={t('Fixed amount each month')} body={t('Paid back from your salary until the loan is finished.')} />
      <TextField label={t('Reason')} value={reason} onChangeText={onReason} error={errors.reason} />
      <View style={{ gap: SPACE.sm }}>
        <FileSlot label={t('Attachments')} need file={file1} onPick={onFile1} onRemove={onRemoveFile1} error={errors.file} />
        {file1 || file2 ? <FileSlot title={t('Add another file')} file={file2} onPick={onFile2} onRemove={onRemoveFile2} /> : null}
      </View>
    </FormScreen>
  );
}
