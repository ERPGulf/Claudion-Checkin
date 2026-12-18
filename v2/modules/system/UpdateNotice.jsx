import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import useAppUpdate from '../../../hooks/useAppUpdate';
import { UpdateReadyView } from './views';

/** Same checks and download as components/UpdateBanner.jsx. Hidden, it returns with the next visit to the app. */
export default function UpdateNotice() {
  const { ready, applying, apply } = useAppUpdate();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') setHidden(false); });
    return () => subscription.remove();
  }, []);
  if (!ready || hidden) return null;
  return <UpdateReadyView applying={applying} onRestart={apply} onHide={() => setHidden(true)} />;
}
