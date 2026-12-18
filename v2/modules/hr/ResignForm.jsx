/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import useResignation from '../../../hooks/useResignation';
import { earliestResignationDate } from '../../../utils/resignation';
import { useT } from '../../strings';
import { AttachSheet, DatePicker, useOutcome } from './formKit';
import { ResignFormView, ResignSentView } from './ResignFormView';

export default function ResignForm({ navigation }) {
  const { t } = useT();
  const [sentAt, setSentAt] = useState(null);
  const [picked, setPicked] = useState(false);
  const [tried, setTried] = useState(false);
  const [asking, setAsking] = useState(false);
  const outcome = useOutcome({ sent: t('Resignation sent'), failed: t('Your resignation wasn’t sent') });
  const form = useResignation({ ...outcome, onSent: () => { setSentAt(new Date()); outcome.onSent(); } });

  if (form.submitted && sentAt) return <ResignSentView reference={form.submitted.name} date={form.submitted.resignation_date} sentAt={sentAt} onDone={() => navigation.popTo('HR', { screen: 'HR overview' })} />;

  // The hook starts with today. The date of a resignation must be chosen, never assumed.
  const errors = {
    date: picked ? null : t('Choose the date of your resignation.'),
    reason: form.reason.trim() ? null : t('Say why you’re leaving.'),
  };
  return (
    <ResignFormView
      onBack={navigation.goBack}
      date={picked ? form.resignationDate : null}
      onDate={form.openDatePicker}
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
      sending={form.loading}
      onSubmit={() => { setTried(true); if (!errors.date && !errors.reason) setAsking(true); }}
      asking={asking}
      onCancel={() => setAsking(false)}
      onConfirm={() => { setAsking(false); form.send(); }}
      sheets={(
        <>
          <DatePicker visible={form.showDatePicker} title={t('Resignation date')} value={form.resignationDate} minimumDate={earliestResignationDate()} onChange={(event, date) => { if (event?.type !== 'dismissed' && date) setPicked(true); form.handleDateChange(event, date); }} onDone={() => { setPicked(true); form.closeDatePicker(); }} />
          <AttachSheet visible={form.isBottomSheetVisible} onClose={form.closeBottomSheet} onCamera={form.handlePickCamera} onGallery={form.handlePickGallery} onDocument={form.handlePickDocument} />
        </>
      )}
    />
  );
}
