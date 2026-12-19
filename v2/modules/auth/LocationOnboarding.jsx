import React, { useRef, useState } from 'react';
import { Linking, Modal, Platform } from 'react-native';
import useLocationExplainer from '../../../hooks/useLocationExplainer';
import useLocationOnboarding from '../../../hooks/useLocationOnboarding';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { useT } from '../../strings';
import { useTheme } from '../../theme';
import { Appear } from '../../ui';
import { useCompanyName } from './company';
import { LocationSettingsView, LocationWhyView } from './LocationViews';

const settingsSteps = (t, access) => [
  t('Open Settings'),
  Platform.OS === 'ios' ? t('Tap Location') : t('Tap Permissions, then Location'),
  Platform.OS === 'ios' ? t('Choose “Always”') : t('Choose “Allow all the time”'),
  access.precise ? null : t('Turn on Precise Location'),
].filter(Boolean);

/**
 * 2.0 version of components/AutoAttendanceOnboarding.jsx: same rules, same
 * request, plus the Settings page when the system will not ask again. iOS has no
 * "Not now": Apple rules out leaving this page without the system alert, which
 * has its own "Don't Allow".
 */
export default function LocationOnboarding() {
  useLocationOnboarding();
  const { t } = useT();
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const { visible, preview, signedIn, busy, steps, offline, onShow, onContinue, onDecline } = useLocationExplainer();
  const [blocked, setBlocked] = useState(null);
  const settings = !visible && !!blocked && signedIn;
  const company = useCompanyName(visible);
  const later = () => setBlocked(null);
  // The page last drawn while open, so the modal does not change page as it leaves.
  const shown = useRef(null);
  if (visible) shown.current = null;
  else if (settings) shown.current = blocked;

  return (
    <Modal
      testID="location-access-explainer"
      visible={visible || settings}
      animationType={reduceMotion ? 'fade' : 'slide'}
      backdropColor={c.canvas}
      statusBarTranslucent
      navigationBarTranslucent
      onShow={onShow}
      // Android's Back; iOS offers no gesture that reaches this.
      onRequestClose={() => { if (settings) later(); else if (!busy) onDecline(); }}
    >
      {shown.current ? (
        <Appear rise={4} style={{ flex: 1 }}>
          <LocationSettingsView steps={settingsSteps(t, shown.current)} onOpen={() => { later(); Linking.openSettings(); }} onLater={later} />
        </Appear>
      ) : (
        <LocationWhyView
          company={company}
          hints={steps.map((step) => step.hint)}
          offline={offline}
          busy={busy}
          onContinue={() => onContinue((access) => setBlocked(!preview && access && !access.granted && access.blocked ? access : null))}
          onSkip={Platform.OS === 'ios' ? undefined : onDecline}
        />
      )}
    </Modal>
  );
}
