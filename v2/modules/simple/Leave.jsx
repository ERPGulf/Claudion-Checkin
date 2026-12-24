/* eslint-disable react/prop-types */
import React, { useRef, useState } from 'react';
import useLeaveRequest, { NO_LEAVE_TYPE } from '../../../hooks/useLeaveRequest';
import { useT } from '../../strings';
import { AttachSheet, useOutcome } from '../hr/formKit';
import LeaveView from './LeaveView';

const SET = { type: 'set' };

/** Route `Leave request` of the simple design. The form, its checks and the sending are those of hooks/useLeaveRequest. */
export default function Leave({ navigation }) {
  const { t } = useT();
  const button = useRef(undefined);
  const [step, setStep] = useState(1);
  // The hook empties itself once it has sent; the page keeps what was asked until it closes.
  const [asked, setAsked] = useState({ kind: '', range: [] });
  const [sent, setSent] = useState(null);
  const outcome = useOutcome({ sent: t('Leave request sent'), failed: t('Your request wasn’t sent') });
  const form = useLeaveRequest({ ...outcome, onSent: () => { outcome.onSent(); if (navigation.isFocused()) setSent({ from: button.current }); } });
  return (
    <LeaveView
      step={step}
      onStep={setStep}
      types={form.leaveTypes}
      kind={asked.kind}
      onKind={(kind) => { setAsked((last) => ({ ...last, kind })); form.selectLeaveType(kind || NO_LEAVE_TYPE); }}
      range={asked.range}
      onRange={(range) => { setAsked((last) => ({ ...last, range })); form.handleFromChange(SET, range[0]); form.handleToChange(SET, range[1]); }}
      remote={form.isRemote}
      policy={form.remoteAgreementText}
      agreed={form.agreed}
      onAgree={form.setAgreed}
      reason={form.reason}
      onReason={form.setReason}
      file={form.attachment}
      onFile={form.pickAttachment}
      onRemoveFile={form.removeAttachment}
      problem={outcome.problem}
      sending={form.loading || !!sent}
      onSubmit={(from) => { button.current = from; form.handleSubmit(); }}
      sent={sent}
      onDone={() => navigation.popTo('HR')}
      onBack={navigation.goBack}
      sheets={<AttachSheet visible={form.isBottomSheetVisible} onClose={form.closeBottomSheet} onCamera={form.handlePickCamera} onGallery={form.handlePickGallery} onDocument={form.handlePickDocument} />}
    />
  );
}
