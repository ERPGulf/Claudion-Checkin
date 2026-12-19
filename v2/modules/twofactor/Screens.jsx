import React, { useState } from 'react';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { hapticsMessage } from '../../../utils/HapticsMessage';
import AccountView from './AccountView';
import { DevicesView, HistoryView, NewPhoneView } from './ListViews';
import { AddedView, ScanView, VerifyView } from './AddView';
import { ACCOUNTS, DEVICES, HISTORY, NEW_ACCOUNT } from './sample';
import { useSeconds } from './unlock';

/** Route `Add account`: scan, type the first code, done. Test builds go on with the sample account; nothing is scanned or stored. */
export function AddAccount() {
  const navigation = useNavigation();
  const focused = useIsFocused();
  const [step, setStep] = useState('scan');
  const seconds = useSeconds(step === 'verify' && focused);
  if (step === 'scan') return <ScanView onBack={navigation.goBack} onSample={() => setStep('verify')} />;
  if (step === 'verify') return <VerifyView account={NEW_ACCOUNT} left={((24 - 1 - seconds) % 30 + 30) % 30 + 1} onBack={() => setStep('scan')} onTyped={() => { setStep('done'); hapticsMessage('success'); }} />;
  return <AddedView onBack={navigation.goBack} onDone={() => navigation.navigate('Two-factor')} />;
}

export function TwoFactorAccount() {
  const navigation = useNavigation();
  const { params } = useRoute();
  return <AccountView account={ACCOUNTS.find((a) => a.id === params?.id) || ACCOUNTS[0]} onBack={navigation.goBack} />;
}

export function TrustedDevices() {
  const navigation = useNavigation();
  const [devices, setDevices] = useState(DEVICES);
  const [openId, setOpenId] = useState(null);
  // Sample data: removing is local; the real call is bound to this device on the server.
  return <DevicesView devices={devices} open={devices.find((d) => d.id === openId)} onOpen={setOpenId} onClose={() => setOpenId(null)} onRemove={(id) => { setDevices((list) => list.filter((d) => d.id !== id)); setOpenId(null); }} onBack={navigation.goBack} />;
}

export const SignInHistory = () => <HistoryView items={HISTORY} onBack={useNavigation().goBack} />;

export const NewPhone = () => <NewPhoneView onBack={useNavigation().goBack} />;
