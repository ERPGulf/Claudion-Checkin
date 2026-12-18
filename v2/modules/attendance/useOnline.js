import { useEffect, useState } from 'react';
import { addNetworkChangeListener, fetchShouldAttemptRequest, isOnline } from '../../../services/offline/NetworkListener';

/** Whether a request is worth trying: the transport, not the reachability guess. */
export default function useOnline() {
  const [online, setOnline] = useState(isOnline);
  useEffect(() => {
    fetchShouldAttemptRequest().then(setOnline);
    return addNetworkChangeListener(setOnline);
  }, []);
  return [online, setOnline];
}
