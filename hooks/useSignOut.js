import { t } from "../localization";
import { useState } from "react";
import { Toast } from "react-native-toast-message/lib/src/Toast";
import { hapticsMessage } from "../utils/HapticsMessage";
import apiClient, { clearTokens, clearStore } from "../services/api/apiClient";
import { clearOfflineAttendance } from "../services/offline/AttendanceQueueService";
import { clearAuthCache } from "../services/api/authHelper";
import { invalidateAuthSession } from "../utils/authSessionGuard";
import { clearFcmRegistration } from "../services/notifications/fcm.service";

/** Ends the session on this device. Moved unchanged from screens/Profile.jsx. */
export default function useSignOut() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleLogout = async () => {
    // The confirmation dialog can be dismissed and reopened faster than the
    // teardown runs, and two overlapping logouts race each other's storage
    // writes for no benefit.
    if (isSigningOut) return;
    setIsSigningOut(true);
    invalidateAuthSession();

    try {
      hapticsMessage("success");

      // 1. Remove FCM registration to avoid cross-user push delivery.
      await clearFcmRegistration();

      // 1b. Drop the cached attendance rules for the same reason: they are the
      // previous employee's reporting locations and policy flags, and would
      // otherwise govern the next one's offline check-ins.
      //
      // Queued punches are deliberately KEPT. They are payroll data the employee
      // has already earned, and logging out is not a decision to discard it —
      // the drain is scoped to the authenticated employee, so nobody else's
      // token can upload them.
      await clearOfflineAttendance();

      // 2. Clear tokens from storage
      await clearTokens();

      // 3. Clear cached auth data
      clearAuthCache();

      // 4. Clear redux store
      clearStore();

      // 5. Remove axios authorization header
      delete apiClient.defaults.headers.common.Authorization;
    } catch (error) {
      hapticsMessage("error");
      Toast.show({
        type: "error",
        text1: t("Logout failed"),
        autoHide: true,
        visibilityTime: 3000,
      });
      // Only on failure. On success `clearStore()` has already swapped the
      // navigator, so this component is unmounted and setting state on it would
      // be a no-op at best.
      setIsSigningOut(false);
    }
  };

  return { isSigningOut, handleLogout };
}
