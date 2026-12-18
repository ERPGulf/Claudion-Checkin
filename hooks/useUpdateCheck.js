import { t } from "../localization";
import { useState } from "react";
import { Toast } from "react-native-toast-message/lib/src/Toast";
import * as Updates from "expo-updates";
import { describeRunningUpdate } from "../utils/otaUpdate";

/** Which JS is running, and the manual OTA check. Moved unchanged from screens/Profile.jsx. */
export default function useUpdateCheck() {
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState({ key: "Ready to check for an OTA update.", tone: "info" });
  // `||`, not `??`: a dev build reports the channel as "" rather than null, and
  // an empty string rendered an empty pill in the hero.
  const updateChannel = Updates.channel || "none";
  // Which JS this device is actually running. The native version above answers
  // which binary is installed, which an OTA does not change — so two devices can
  // both report 1.2.0 (12) and be weeks apart. See utils/otaUpdate.js.
  const runningUpdate = describeRunningUpdate({
    updateId: Updates.updateId,
    createdAt: Updates.createdAt,
    channel: Updates.channel,
    runtimeVersion: Updates.runtimeVersion,
    isEmbeddedLaunch: Updates.isEmbeddedLaunch,
    isEnabled: Updates.isEnabled,
  });

  const handleCheckForUpdates = async () => {
    if (__DEV__ || !Updates.isEnabled) {
      const message =
        "Install an EAS build to test OTA updates. Expo Go does not use your EAS update channel.";

      setUpdateStatus({ key: message, tone: "info" });
      Toast.show({
        type: "info",
        text1: t("OTA check unavailable"),
        text2: t(message),
        visibilityTime: 4000,
        autoHide: true,
      });
      return;
    }

    try {
      setIsCheckingUpdate(true);
      setUpdateStatus({ key: "Checking {{channel}} for a new update...", values: { channel: updateChannel }, tone: "info" });

      const update = await Updates.checkForUpdateAsync();

      if (!update.isAvailable) {
        setUpdateStatus({ key: "No OTA update available on {{channel}}.", values: { channel: updateChannel }, tone: "neutral" });
        Toast.show({
          type: "info",
          text1: t("No update available"),
          text2: t("Channel: {{channel}}", { channel: updateChannel }),
          visibilityTime: 3000,
          autoHide: true,
        });
        return;
      }

      setUpdateStatus({ key: "Update found. Downloading now...", tone: "success" });
      await Updates.fetchUpdateAsync();

      Toast.show({
        type: "success",
        text1: t("Update downloaded"),
        text2: t("The app will reload to apply it."),
        visibilityTime: 2500,
        autoHide: true,
      });

      setUpdateStatus({ key: "Update downloaded. Reloading app...", tone: "success" });
      await Updates.reloadAsync();
    } catch (error) {
      const message = "Unable to check for OTA updates.";

      setUpdateStatus({ key: message, tone: "error" });
      Toast.show({
        type: "error",
        text1: t("OTA check failed"),
        text2: t(message),
        visibilityTime: 4000,
        autoHide: true,
      });
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  return { isCheckingUpdate, updateStatus, updateChannel, runningUpdate, handleCheckForUpdates };
}
