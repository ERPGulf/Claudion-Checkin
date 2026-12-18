import { useEffect, useState } from 'react';
import { useIsFocused, useNavigation } from '@react-navigation/native';

/**
 * How long to wait for the push animation before starting the camera, when the
 * navigator's `transitionEnd` never arrives — a screen that mounts already
 * focused, or a navigator that does not emit it. The event wins in the normal
 * case; this only exists so a missing event cannot leave the preview off forever.
 */
const TRANSITION_FALLBACK_MS = 400;

/**
 * Whether the scanner's <CameraView> should be mounted. Moved unchanged out of
 * screens/QrScanModern.jsx so the 1.x and 2.0 scanners start the camera alike.
 */
export default function useScannerPreview({ initializing, denied }) {
  const navigation = useNavigation();
  const isFocused = useIsFocused();

  /**
   * Not during the push. Opening a camera session is native work on the UI thread,
   * and mounting <CameraView> in the same beat as the navigation animation is what
   * made "Get Started" feel like it stuck — the animation and the session start
   * compete, and the animation loses. Waiting for `transitionEnd` moves that cost
   * to after the screen has landed, which costs the preview a couple of hundred
   * milliseconds and buys back a clean transition.
   *
   * Nothing visible waits on this: the mask, the frame, the hint and the action
   * sheet are all up during the push, so the preview fills in behind a window that
   * is already there instead of the screen changing shape.
   *
   * Latched, never reset: on a return from `login` the pop re-emits the event, but
   * if it ever did not, resetting would leave the scanner dead. `isFocused` is
   * what handles that trip.
   */
  const [transitionSettled, setTransitionSettled] = useState(false);

  useEffect(() => {
    const settle = () => setTransitionSettled(true);

    const unsubscribe = navigation.addListener("transitionEnd", settle);
    const timer = setTimeout(settle, TRANSITION_FALLBACK_MS);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [navigation]);

  /**
   * `isFocused` as well, so the session is torn down when `login` is pushed over
   * this screen after a good scan. The screen stays mounted underneath, and a
   * camera left decoding there is both a live camera nobody is looking at and a
   * decoder still firing `onBarcodeScanned` at the QR code that is presumably
   * still in frame.
   */
  return transitionSettled && isFocused && !initializing && !denied;
}
