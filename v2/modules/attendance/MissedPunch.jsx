import React, { useState } from 'react';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useT } from '../../strings';
import MissedPunchView from './MissedPunchView';
import { APPROVER } from './sample';

/** Route `Missed punch`, sample-data builds only: the server has no such request (docs/claudion-2/api/attendance.md, 5). */
export default function MissedPunch() {
  const { t } = useT();
  const navigation = useNavigation();
  const { day } = useRoute().params || {};
  const [form, setForm] = useState({ date: day ? new Date(`${day}T00:00:00`) : new Date(), out: true, time: '17:00', reason: '' });
  return (
    <MissedPunchView
      form={form}
      approver={APPROVER}
      onType={() => navigation.replace('Attendance request')}
      onChange={(change) => setForm((last) => ({ ...last, ...change }))}
      onSend={() => { Toast.show({ type: 'info', text1: t('Preview only'), text2: t('Nothing was sent to your company.') }); navigation.goBack(); }}
      onBack={navigation.goBack}
    />
  );
}
