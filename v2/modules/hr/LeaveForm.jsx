/* eslint-disable react/prop-types */
import React, { useEffect, useState } from 'react';
import useLeaveRequest, { NO_LEAVE_TYPE } from '../../../hooks/useLeaveRequest';
import { useT } from '../../strings';
import { AttachSheet, DatePicker, useOutcome } from './formKit';
import { LeaveFormView } from './LeaveFormView';

export default function LeaveForm({ navigation }) {
  const { t } = useT();
  const outcome = useOutcome({ sent: t('Leave request sent'), failed: t('Your request wasn’t sent'), go: (nav) => nav.popTo('HR', { screen: 'HR requests' }) });
  const form = useLeaveRequest(outcome);
  const [picked, setPicked] = useState(false);
  const [tried, setTried] = useState(false);

  // The hook starts with today in both dates. Nobody asked for today, so show
  // and send the dates only after one was picked.
  const change = (handler) => (event, date) => {
    if (event?.type !== 'dismissed' && date) setPicked(true);
    handler(event, date);
  };
  const done = (close) => () => { setPicked(true); close(); };
  useEffect(() => { if (form.typeMissing) setTried(false); }, [form.typeMissing]);

  const errors = {
    type: form.typeMissing ? t('Choose a leave type.') : null,
    dates: !picked ? t('Choose the dates.') : form.dateRangeInvalid ? t('The last day is before the first day.') : null,
    agreed: form.agreementMissing ? t('Read the policy first.') : null,
  };
  const submit = () => {
    setTried(true);
    if (!Object.values(errors).some(Boolean)) form.handleSubmit();
  };
  return (
    <LeaveFormView
      onBack={navigation.goBack}
      type={form.leaveType === NO_LEAVE_TYPE ? '' : form.leaveType}
      types={form.leaveTypes}
      typeOpen={form.isTypeSheetVisible}
      onOpenType={form.openTypeSheet}
      onCloseType={form.closeTypeSheet}
      onType={form.selectLeaveType}
      from={picked ? form.fromDate : null}
      to={picked ? form.toDate : null}
      onFrom={form.openFromPicker}
      onTo={form.openToPicker}
      remote={form.isRemote}
      agreed={form.agreed}
      onAgree={form.setAgreed}
      policy={form.remoteAgreementText}
      reason={form.reason}
      onReason={form.setReason}
      file={form.attachment}
      onFile={form.pickAttachment}
      onRemoveFile={form.removeAttachment}
      errors={tried ? errors : undefined}
      problem={outcome.problem}
      sending={form.loading}
      onSubmit={submit}
      sheets={(
        <>
          <DatePicker visible={form.showFromPicker} title={t('From')} value={form.fromDate} onChange={change(form.handleFromChange)} onDone={done(form.closeFromPicker)} />
          <DatePicker visible={form.showToPicker} title={t('To')} value={form.toDate} minimumDate={picked ? form.fromDate : undefined} onChange={change(form.handleToChange)} onDone={done(form.closeToPicker)} />
          <AttachSheet visible={form.isBottomSheetVisible} onClose={form.closeBottomSheet} onCamera={form.handlePickCamera} onGallery={form.handlePickGallery} onDocument={form.handlePickDocument} />
        </>
      )}
    />
  );
}
