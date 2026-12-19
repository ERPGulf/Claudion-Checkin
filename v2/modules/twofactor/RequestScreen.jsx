import React, { useEffect, useState } from 'react';
import { useIsFocused, useNavigation, useRoute } from '@react-navigation/native';
import { hapticsMessage } from '../../../utils/HapticsMessage';
import RequestView from './RequestView';
import { REQUEST } from './sample';
import { useSeconds } from './unlock';

/** Route `Sign-in request`, opened with `{ id }` (and `answer` from the card that already showed the facts). */
export default function RequestScreen() {
  const navigation = useNavigation();
  const { params } = useRoute();
  const focused = useIsFocused();
  const [answer, setAnswer] = useState(params?.answer);
  const seconds = useSeconds(!answer && focused);
  const left = Math.max(REQUEST.expiresIn - seconds, 0);
  const status = answer || (left === 0 ? 'expired' : 'waiting');
  // One buzz for the outcome, whether it was answered here or on the card in the space.
  useEffect(() => { if (answer) hapticsMessage(answer === 'approved' ? 'success' : 'warning'); }, [answer]);
  // Sample data: the real answer goes to the server, bound to this device.
  return <RequestView request={REQUEST} status={status} left={left} onApprove={() => !answer && setAnswer('approved')} onDeny={() => !answer && setAnswer('denied')} onBack={navigation.goBack} onDone={navigation.goBack} />;
}
