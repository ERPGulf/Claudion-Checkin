import { t, useTranslation } from '../localization';
import { View, TouchableOpacity, ActivityIndicator, Linking } from 'react-native';
import Text from '../localization/LocalizedText';
import { SafeAreaView } from "react-native-safe-area-context";
import { Image } from "expo-image";
import React from "react";
import { CameraView } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { RADIUS, SPACING, TYPO } from "../constants";
import useAppTheme from "../hooks/useAppTheme";
import useModernScreenHeader from "../hooks/useModernScreenHeader";
import useAttendanceCamera from "../hooks/useAttendanceCamera";
import ActionButton from "../components/common/ActionButton";

function AttendanceCamera() {
  // Re-renders the screen when the language changes.
  useTranslation();
  const { colors } = useAppTheme();
  // The themed stack header — the one back button on this screen.
  useModernScreenHeader(t("Attendance Camera"));
  const {
    permission, requestPermission, cameraRef, facing, toggleCameraFacing,
    takePicture, photo, retake, checkin, isLoading, handleChecking,
  } = useAttendanceCamera();

  const page = { flex: 1, backgroundColor: colors.surfaceSecondary };

  if (!permission)
    return (
      <SafeAreaView
        style={[page, { alignItems: "center", justifyContent: "center" }]}
        edges={["bottom", "left", "right"]}
      >
        <ActivityIndicator size="large" color={colors.textMuted} />
        <Text
          style={{
            ...TYPO.subhead,
            color: colors.textMuted,
            marginTop: SPACING.sm,
          }}
        >{t("Loading camera...")}</Text>
      </SafeAreaView>
    );

  if (!permission.granted)
    return (
      <SafeAreaView
        style={[page, { justifyContent: "center", padding: SPACING.lg }]}
        edges={["bottom", "left", "right"]}
      >
        <Text
          style={{
            ...TYPO.body,
            color: colors.textPrimary,
            textAlign: "center",
            marginBottom: SPACING.lg,
          }}
        >{t("We need your permission to show the camera")}</Text>
        {/* Once the OS stops asking, the request resolves silently — only
            Settings can grant it then. */}
        {permission.canAskAgain ? (
          <ActionButton
            icon="camera-outline"
            label={t("Allow camera")}
            onPress={requestPermission}
          />
        ) : (
          <ActionButton
            icon="settings-outline"
            label={t("Open Settings")}
            onPress={() => Linking.openSettings()}
          />
        )}
      </SafeAreaView>
    );

  if (photo)
    return (
      <SafeAreaView style={page} edges={["bottom", "left", "right"]}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: SPACING.md,
            paddingTop: SPACING.sm,
            paddingBottom: SPACING.lg,
            borderBottomWidth: 1,
            borderBottomColor: colors.dividerSubtle,
          }}
        >
          <TouchableOpacity
            style={{ position: "absolute", start: SPACING.md }}
            onPress={retake}
            disabled={isLoading}
            accessibilityRole="button"
            accessibilityState={{ disabled: isLoading }}
          >
            <Text
              style={{
                ...TYPO.body,
                color: isLoading ? colors.textMuted : colors.errorText,
              }}
            >{t("Retake")}</Text>
          </TouchableOpacity>
          <Text style={{ ...TYPO.title3, color: colors.textPrimary }}>{t("Preview")}</Text>
        </View>

        <View style={{ flex: 1, paddingHorizontal: SPACING.md }}>
          <Image
            cachePolicy="disk"
            contentFit="cover"
            style={{
              width: "100%",
              height: "100%",
              flex: 1,
              borderRadius: RADIUS.md,
              marginVertical: SPACING.md,
            }}
            source={{ uri: photo.uri }}
          />
          <ActionButton
            size="lg"
            icon={checkin ? "log-out-outline" : "log-in-outline"}
            label={checkin ? t("Check out") : t("Check in")}
            loading={isLoading}
            onPress={() =>
              checkin ? handleChecking("OUT", 0) : handleChecking("IN", 1)
            }
            style={{ marginBottom: SPACING.md }}
          />
        </View>
      </SafeAreaView>
    );

  return (
    <View style={{ flex: 1 }}>
      <CameraView facing={facing} ref={cameraRef} style={{ flex: 1 }} />

      <View
        style={{
          position: "absolute",
          bottom: 40,
          left: 0,
          right: 0,
          zIndex: 1,
        }}
        className="flex-row items-center justify-center w-full px-3"
      >
        {/* White over the live feed in both themes — this chrome sits on the
            camera image, not on an app surface. */}
        <TouchableOpacity
          onPress={takePicture}
          accessibilityRole="button"
          accessibilityLabel={t("Take photo")}
          style={{ width: 80, height: 80 }}
          className="bg-white justify-center items-center rounded-full"
        >
          <Ionicons name="camera" size={40} color="black" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={toggleCameraFacing}
          accessibilityRole="button"
          accessibilityLabel={t("Switch camera")}
          style={{ width: 80, height: 80, position: "absolute", start: 16 }}
          className="justify-center items-center rounded-full"
        >
          <Ionicons name="refresh" size={44} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default AttendanceCamera;
