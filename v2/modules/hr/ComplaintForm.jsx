/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import useComplaint from '../../../hooks/useComplaint';
import { useT } from '../../strings';
import { AttachSheet, useOutcome } from './formKit';
import { ComplaintFormView } from './ComplaintFormView';

export default function ComplaintForm({ navigation }) {
  const { t } = useT();
  const outcome = useOutcome({ sent: t('Complaint sent'), failed: t('Your complaint wasn’t sent'), go: (nav) => nav.popTo('HR', { screen: 'HR overview' }) });
  const form = useComplaint(outcome);
  const [tried, setTried] = useState(false);
  return (
    <ComplaintFormView
      onBack={navigation.goBack}
      message={form.message}
      onMessage={form.setMessage}
      file={form.file}
      onFile={form.pickFile}
      onRemoveFile={form.removeFile}
      error={tried && !form.hasMessage ? t('Say what happened first.') : null}
      problem={outcome.problem}
      sending={form.loading}
      onSubmit={() => { setTried(true); if (form.hasMessage) form.submitComplaint(); }}
      sheets={<AttachSheet visible={form.isBottomSheetVisible} onClose={form.closeBottomSheet} onCamera={form.handlePickCamera} onGallery={form.handlePickGallery} onDocument={form.handlePickDocument} />}
    />
  );
}
