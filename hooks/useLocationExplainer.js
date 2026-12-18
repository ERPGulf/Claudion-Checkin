import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useFeatureEnabled } from './useFeatureSettings';
import { selectIsLoggedIn } from '../redux/Slices/AuthSlice';
import {
  GEOTAGGING,
  selectAutoAttendanceConfigured,
  selectAutoAttendanceScope,
} from '../redux/Slices/AutoAttendanceSlice';
import { isOfflineSyncUnsupported } from '../services/offline/offlineCapability';
import {
  describeLocationAccessSteps,
  setLocationAccessExplainer,
} from '../utils/autoAttendance';
import { ATTENDANCE_FEATURES } from '../utils/featureSettings';

// iOS cannot present a modal over another one (a screen's sheet, an alert): the
// presentation fails silently, and the permission flow would wait on it forever.
const SHOW_TIMEOUT_MS = 3000;

/**
 * The explanation utils/autoAttendance asks for before any system location
 * prompt: who it is for, when it opens and closes, and what Continue runs.
 * Moved unchanged out of components/AutoAttendance/LocationAccessExplainer.jsx
 * so the 1.x and 2.0 pages share it. `onContinue(onResult)` also hands the
 * resulting access to the page, just before the request settles.
 */
export default function useLocationExplainer() {
  const offlineEnabled = useFeatureEnabled(ATTENDANCE_FEATURES.OFFLINE_ATTENDANCE);
  // The account an explanation may be shown for: signed in, with automatic
  // attendance configured by the employer.
  const scope = useSelector((state) => (
    selectIsLoggedIn(state) && selectAutoAttendanceConfigured(state)
      ? selectAutoAttendanceScope(state)
      : null
  ));
  const [request, setRequest] = useState(null);
  // Kept after the request settles, so the modal's exit animation has content.
  const [content, setContent] = useState({ mode: GEOTAGGING.ALL_ACTIONS, steps: [] });
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const latest = useRef({ scope, request });

  useEffect(() => {
    latest.current = { scope, request };
  });

  useEffect(() => {
    const explain = (access, proceed, { mode = GEOTAGGING.ALL_ACTIONS, preview = false } = {}) =>
      new Promise((resolve, reject) => {
        const open = latest.current.request;
        // A preview never takes over an explanation waiting for an answer; a
        // real one replaces a preview.
        if (open && (preview || !open.preview)) {
          resolve(null);
          return;
        }
        open?.resolve(null);
        const steps = describeLocationAccessSteps(access);
        setContent({
          mode,
          steps: mode === GEOTAGGING.ALL_ACTIONS ? steps : steps.filter((step) => step.key !== 'background'),
        });
        // A replaced preview leaves the modal up, so it is not shown again.
        if (!open) setShown(false);
        setRequest({ scope: latest.current.scope, proceed, resolve, reject, preview });
      });
    const unregister = setLocationAccessExplainer(explain);
    return () => {
      unregister();
      const pending = latest.current.request;
      if (pending) pending.cancelled = true;
      pending?.resolve(null);
    };
  }, []);

  const settle = useCallback((answer) => {
    request?.resolve(answer);
    setRequest(null);
  }, [request]);

  // Closed unanswered when the account or the employer's configuration changes
  // under it (a preview has neither), or when it could not be shown. Not while
  // the system prompts it started are up: the flow ends when they do.
  useEffect(() => {
    if (!request) return undefined;
    if (!request.preview && (!scope || request.scope !== scope)) {
      // Remember cancellation even if the same account becomes eligible again
      // before its existing foreground permission dialog returns.
      request.cancelled = true;
      if (busy) return undefined;
      settle(null);
      return undefined;
    }
    if (busy) return undefined;
    if (shown) return undefined;
    const timer = setTimeout(() => settle(null), SHOW_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [request, busy, scope, shown, settle]);

  const onContinue = (onResult) => {
    const current = request;
    setBusy(true);
    current.proceed({ isCurrent: () => current.preview ||
      (!current.cancelled && !!current.scope && latest.current.scope === current.scope) })
      .then((access) => {
        // Before the answer, so the caller can keep its modal up for a next page.
        onResult?.(access);
        current.resolve(access);
      }, current.reject)
      .finally(() => {
        setBusy(false);
        setRequest(null);
      });
  };

  return {
    visible: !!request,
    preview: !!request?.preview,
    signedIn: !!scope,
    busy,
    ...content,
    // Only while automatic punches can queue for this account: the employer's
    // switch is on and the server is not known to lack the endpoint.
    offline: offlineEnabled && !isOfflineSyncUnsupported(),
    onShow: () => setShown(true),
    onContinue,
    onDecline: () => settle(false),
  };
}
