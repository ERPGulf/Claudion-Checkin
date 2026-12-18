import React, { useCallback, useEffect, useState } from 'react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useNetInfo } from '@react-native-community/netinfo';
import HomeView from './HomeView';
import { ACCOUNTS, DEVICES, REQUEST } from './sample';
import { authenticateForCodes, useSeconds } from './unlock';

const LOCK_AFTER = 60;
const FIRST_LEFT = 18;
const PERIOD = 30;
const CODES = Object.fromEntries(ACCOUNTS.map((a) => [a.id, a.code]));

/** Root route `Two-factor`. Test builds only: accounts, codes and requests are sample data. */
export default function Space() {
  const navigation = useNavigation();
  const focused = useIsFocused();
  const { isConnected } = useNetInfo();
  const [unlocked, setUnlocked] = useState(false);
  const seconds = useSeconds(unlocked && focused);
  const lock = useCallback(() => setUnlocked(false), []);

  const lockIn = LOCK_AFTER - seconds;
  useEffect(() => { if (unlocked && lockIn <= 0) lock(); }, [unlocked, lockIn, lock]);
  useEffect(() => { if (!focused) lock(); }, [focused, lock]);

  const answer = (value) => navigation.navigate('Sign-in request', { id: REQUEST.id, answer: value });
  return (
    <HomeView
      accounts={ACCOUNTS}
      devices={DEVICES}
      request={REQUEST}
      codes={unlocked ? CODES : null}
      left={((FIRST_LEFT - 1 - seconds) % PERIOD + PERIOD) % PERIOD + 1}
      lockIn={Math.max(lockIn, 0)}
      offline={isConnected === false}
      onApprove={() => answer('approved')}
      onDeny={() => answer('denied')}
      onUnlock={async () => { if (await authenticateForCodes()) setUnlocked(true); }}
      onLock={lock}
      onAdd={() => navigation.navigate('Add account')}
      onAccount={(id) => navigation.navigate('Two-factor account', { id })}
      onManage={() => navigation.navigate('Trusted devices')}
    />
  );
}
