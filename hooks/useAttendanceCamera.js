import { useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCameraPermissions } from "expo-camera";
import { useDispatch, useSelector, useStore } from "react-redux";
import { Toast } from "react-native-toast-message/lib/src/Toast";
import { useNavigation } from "@react-navigation/native";
import { format } from "date-fns";
import { translateMessage, t } from "../localization";
import {
  selectCheckin,
  setCheckin,
  setCheckout,
} from "../redux/Slices/AttendanceSlice";
import { selectIsWfh, setFileid } from "../redux/Slices/UserSlice";
import { hapticsMessage } from "../utils/HapticsMessage";
import {
  putUserFile,
  userCheckIn,
  userFileUpload,
  userStatusPut,
} from "../services/api";
import {
  SESSION_STATUS,
  SESSION_ORIGIN,
  publishCurrentSession,
  TRANSITION_RESULT,
} from "../utils/attendanceSessionState";
import { createManualAttendanceContext, performManualAttendanceTransition, assertManualAttendanceCurrent } from "../services/offline/ManualAttendanceService";
import { resolveNearestOffice } from "../services/offline/offlineAttendanceGate";
import { selectFeatureSettings } from "../redux/Slices/FeatureSettingsSlice";
import { ATTENDANCE_FEATURES, isFeatureEnabled } from "../utils/featureSettings";
import { getAuthSessionGeneration, isAuthSessionSuspended } from "../utils/authSessionGuard";
import { describeHttpFailure } from "../utils/httpDiagnostics";

/**
 * The photo step of a punch: camera permission, the picture, the punch and the
 * upload. Used by the 1.x and 2.0 camera screens. It shows its own toasts;
 * `onDone` runs when the punch is settled and the screen can close.
 */
export default function useAttendanceCamera({ onDone } = {}) {
  const navigation = useNavigation();
  const close = onDone || (() => navigation.navigate("Attendance action"));
  const dispatch = useDispatch();
  const store = useStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState("front");
  const [photo, setPhoto] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const checkin = useSelector(selectCheckin);
  const { employeeCode } = useSelector((state) => state.user.userDetails);
  const isWFH = useSelector(selectIsWfh);
  const cameraRef = useRef();
  const screenGeneration = useRef(getAuthSessionGeneration()).current;
  const assertPhotoAvailable = () => {
    if (screenGeneration !== getAuthSessionGeneration() || isAuthSessionSuspended()) {
      throw new Error(t("The account changed. Please try again."));
    }
    if (!isFeatureEnabled(selectFeatureSettings(store.getState()), ATTENDANCE_FEATURES.PHOTO_UPLOAD)) {
      throw new Error(t("Your administrator has turned photo attendance off for your account."));
    }
  };

  const toggleCameraFacing = () => {
    setFacing((current) => (current === "back" ? "front" : "back"));
  };

  const takePicture = async () => {
    try {
      assertPhotoAvailable();
      if (!cameraRef.current) {
        return;
      }

      const newPhoto = await cameraRef.current.takePictureAsync({
        quality: 0.6,
        skipProcessing: true,
        base64: false,
      });

      assertPhotoAvailable();
      setPhoto(newPhoto);
    } catch (error) {
      Toast.show({ type: "error", text1: t("Photo capture failed") });
    }
  };

  // ✅ CHECK-IN / CHECK-OUT HANDLER
  const handleChecking = async (type, custom_in) => {
    const failedTitle = type === "IN" ? t("Check-in failed") : t("Check-out failed");

    try {
      assertPhotoAvailable();
      setIsLoading(true);
      const context = await createManualAttendanceContext(employeeCode);
      let statusError = null;

      // 📍 GET OFFICE LOCATION FIRST
      // Read restrict_location
      const restrictLocation = (
        await AsyncStorage.getItem("restrict_location")
      )?.trim();

      const unrestrictedCheckout = (
        await AsyncStorage.getItem("unrestricted_checkout_location")
      )?.trim();

      const shouldSkipLocationRestriction =
        type === "OUT" && unrestrictedCheckout === "1";

      // 📍 Only resolve the location if restriction is enabled.
      // `resolveNearestOffice` falls back to the cached configuration when
      // offline; the previous `getOfficeLocation` threw, and the throw surfaced
      // as "Check-in failed" before the offline queue was ever reached.
      let locationData = null;
      if (!shouldSkipLocationRestriction && restrictLocation === "1") {
        locationData = await resolveNearestOffice(employeeCode, { syncScope: context.scope });
        await assertManualAttendanceCurrent(context);

        // If not within radius, block
        if (locationData && !locationData.withinRadius) {
          hapticsMessage("error");
          Toast.show({
            type: "error",
            text1: t("Location Error"),
            text2: t("You are {{distance}}m away. Allowed: {{radius}}m", { distance: locationData.distance, radius: locationData.radius }),
          });
          return;
        }
      }

      const timestamp = format(new Date(), "yyyy-MM-dd HH:mm:ss");

      const dataField = {
        employeeCode,
        type,
        timestamp,
        location: locationData?.locationName, // <--- send location string
        distance: locationData?.distance || 0,
        radius: locationData?.radius || 0,
      };

      // Same session state machine the geofence drives, so a photo check-in is
      // an ordinary open session that an office EXIT can close automatically.
      //
      // Online only — a manual punch is never queued, so either the server
      // records it and names the document this photo attaches to, or nothing
      // happened and the catch below says so.
      const outcome = await performManualAttendanceTransition({
        type, employeeCode, context,
        online: async ({ scope, occurredAt }) => {
          assertPhotoAvailable();
          const result = await userCheckIn({ ...dataField, syncScope: scope, occurredAt });
          if (result?.allowed) {
            try { await userStatusPut(employeeCode, custom_in, { syncScope: scope }); }
            catch (error) { statusError = error; }
            await assertManualAttendanceCurrent(context);
          }
          return result;
        },
      });
      await assertManualAttendanceCurrent(outcome);

      if (outcome.status === TRANSITION_RESULT.SKIPPED) {
        // Already in the target state (e.g. an automatic check-out landed while
        // the camera was open). Nothing was sent; re-sync and go back.
        const session = await publishCurrentSession({
          assertCurrent: () => assertManualAttendanceCurrent(outcome),
          publish: current => {
            if (current.status === SESSION_STATUS.CHECKED_IN) dispatch(setCheckin({
              checkinTime: current.startedAt, location: store.getState().attendance.location, sessionOrigin: current.origin,
            }));
            else dispatch(setCheckout({ checkoutTime: current.endedAt }));
          },
        });

        Toast.show({
          type: "info",
          text1:
            session.status === SESSION_STATUS.CHECKED_IN
              ? t("Already checked in")
              : t("Already checked out"),
          text2:
            session.closedBy === SESSION_ORIGIN.AUTO
              ? t("You were checked out automatically when you left the office.")
              : undefined,
        });
        close();
        return;
      }

      // `outcome.response.message` is the curated refusal (out of radius, the
      // manual-offline notice…) — the one failure text meant for the employee.
      if (outcome.status === TRANSITION_RESULT.FAILED) {
        hapticsMessage("error");
        Toast.show({
          type: "error",
          text1: failedTitle,
          text2: translateMessage(outcome.response?.message),
        });
        return;
      }

      const { session } = outcome;
      const docname = outcome.response?.name;

      // The server accepted the request but answered without naming the record,
      // so there is nothing for the photo to attach to.
      if (!docname) {
        throw new Error(t("Check-in failed: Missing Checkin ID"));
      }

      // Redux update. The attendance log now exists on the server, so the
      // session is committed before the photo work: if the upload fails the
      // user is still checked in/out, both here and for the geofence.
      await publishCurrentSession({
        assertCurrent: () => assertManualAttendanceCurrent(outcome),
        publish: current => {
          if (current.status === SESSION_STATUS.CHECKED_IN) dispatch(setCheckin({
            checkinTime: current.startedAt,
            location: current.startedAt === session.startedAt && current.committedAt === session.committedAt ? {
              locationName: locationData?.locationName || "Office",
              latitude: locationData?.latitude,
              longitude: locationData?.longitude,
              radius: locationData?.radius,
            } : store.getState().attendance.location,
            sessionOrigin: current.origin,
          }));
          else dispatch(setCheckout({ checkoutTime: current.endedAt }));
        },
      });

      try {
        if (statusError) throw statusError;
        // Upload photo
        await uploadPicture(docname, outcome);
        await assertManualAttendanceCurrent(outcome);
      } catch (uploadError) {
        await assertManualAttendanceCurrent(outcome);
        console.log("AttendanceCamera photo upload failed:", describeHttpFailure(uploadError));
        hapticsMessage("warning");
        Toast.show({
          type: "error",
          text1:
            type === "IN"
              ? t("Checked in — photo not saved")
              : t("Checked out — photo not saved"),
          text2: t("Your attendance was recorded without the photo."),
        });
        close();
        return;
      }

      hapticsMessage("success");
      Toast.show({
        type: "success",
        text1: type === "IN" ? t("Checked in") : t("Checked out"),
      });

      close();
    } catch (error) {
      // Upload/native errors can include private paths or server payloads.
      console.log("AttendanceCamera.handleChecking error:", describeHttpFailure(error));
      hapticsMessage("error");
      Toast.show({
        type: "error",
        text1: failedTitle,
        text2: t("Please try again."),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ UPLOAD PHOTO FUNCTION
  // Throws on failure; the caller owns the one toast for the outcome.
  const uploadPicture = async (docname, { scope }) => {
    if (!photo?.uri) throw new Error(t("No photo available for upload"));

    const file = {
      uri: photo.uri,
      name: `${docname}_${Date.now()}.jpg`,
      type: "image/jpeg",
    };

    // 1️⃣ Upload photo to ERP
    const uploadResponse = await userFileUpload(file, docname, { syncScope: scope });
    await assertManualAttendanceCurrent({ scope });

    // The API returns: { message: ["/files/yourfile.png"] }
    const uploadedFileUrl = uploadResponse?.message?.[0];
    if (!uploadedFileUrl) throw new Error(t("Upload failed: No file URL received"));

    // 2️⃣ Update custom_image field in Employee Checkin doctype
    const updateFormData = new FormData();
    updateFormData.append("custom_image", uploadedFileUrl);
    await putUserFile(updateFormData, docname, { syncScope: scope });
  };

  return {
    permission, requestPermission,
    cameraRef, facing, toggleCameraFacing, takePicture,
    photo, retake: () => setPhoto(null),
    checkin, isLoading, handleChecking,
  };
}
