import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as Updates from "expo-updates";

/**
 * Checks for an OTA update, downloads it in the background and applies it when
 * asked. Moved unchanged out of components/UpdateBanner.jsx so the 1.x banner
 * and the 2.0 notice share it. `ready` is true once an update is downloaded.
 */
export default function useAppUpdate() {
  const { isUpdatePending, isDownloading } =
    Updates.useUpdates();
  const [applying, setApplying] = useState(false);
  const updateState = useRef({ isUpdatePending, isDownloading });
  updateState.current = { isUpdatePending, isDownloading };

  // OTA is disabled in Expo Go / dev builds — never check or fetch there.
  const canUpdate = !__DEV__ && Updates.isEnabled;

  // Check on mount and whenever the app comes back to the foreground, so an
  // update published while the app is open is picked up without a relaunch.
  useEffect(() => {
    if (!canUpdate) return undefined;
    let cancelled = false;
    let checking = false;

    const check = async () => {
      if (cancelled || checking || AppState.currentState !== 'active' ||
          updateState.current.isUpdatePending || updateState.current.isDownloading) return;
      checking = true;
      try {
        const update = await Updates.checkForUpdateAsync();
        if (!cancelled && AppState.currentState === 'active' && update.isAvailable &&
            !updateState.current.isUpdatePending && !updateState.current.isDownloading) {
          await Updates.fetchUpdateAsync();
        }
      } catch {
        // A failed check/download waits for a later foreground event. Retrying
        // from isDownloading changes would loop during an update-server outage.
      } finally {
        checking = false;
      }
    };

    check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [canUpdate]);

  const onApply = useCallback(async () => {
    setApplying(true);
    try {
      await Updates.reloadAsync();
    } catch {
      // Reload failed — let the user try again.
      setApplying(false);
    }
  }, []);

  return { ready: isUpdatePending, applying, apply: onApply };
}
