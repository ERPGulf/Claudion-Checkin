/* eslint-disable react/prop-types */
import React from 'react';
import { useSelector } from 'react-redux';
import { selectEmployeeCode } from '../../../redux/Slices/UserSlice';
import { SAMPLE_DATA } from '../../flags';
import { useT } from '../../strings';
import { OverviewView } from './OverviewView';
import { useNewRequest } from './Requests';
import { sampleBalance } from './sample';
import useHrRequests from './useHrRequests';

export default function Overview({ navigation }) {
  const { t } = useT();
  const employeeCode = useSelector(selectEmployeeCode);
  const list = useHrRequests();
  const create = useNewRequest(navigation);
  return (
    <OverviewView
      {...list}
      onRetry={list.retry}
      onOpen={({ id }) => navigation.navigate('HR request detail', { id })}
      onAll={() => navigation.navigate('HR requests')}
      onNew={create.open}
      employeeCode={employeeCode}
      onQr={() => navigation.navigate('My QR Code')}
      balance={SAMPLE_DATA ? sampleBalance(t) : undefined}
      onBalance={() => navigation.navigate('Leave request')}
      payslip={SAMPLE_DATA ? t('November') : undefined}
      onPayslips={() => navigation.navigate('Payslips')}
      sheets={create.sheet}
    />
  );
}
