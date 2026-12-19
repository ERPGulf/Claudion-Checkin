import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import useAppUpdate from '../../../hooks/useAppUpdate';
import { Appear } from '../../ui';
import { UpdateReadyView } from './views';

/**
 * Same checks and download as components/UpdateBanner.jsx. Hidden, it returns with the next visit to the app.
 * It arrives when a download finishes, so it rises in from below, as the offline notice beside it does.
 */
export default function UpdateNotice() {
  const { ready, applying, apply } = useAppUpdate();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') setHidden(false); });
    return () => subscription.remove();
  }, []);
  if (!ready || hidden) return null;
  return <Appear rise={8}><UpdateReadyView applying={applying} onRestart={apply} onHide={() => setHidden(true)} /></Appear>;
}
