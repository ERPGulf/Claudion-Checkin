import { t, useTranslation } from '../localization';
// components/UpdateBanner.jsx
//
// App-wide OTA update banner. It checks expo-updates on mount and every time the
// app returns to the foreground, downloads any available update in the
// background, and — once the update is downloaded and ready — shows a tappable
// banner so the user can apply it from ANY screen without waiting for a cold
// relaunch. Mounted once at the app root (App.js), above the navigator.

import React from "react";
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import Text from '../localization/LocalizedText';
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "../constants";
import useAppUpdate from "../hooks/useAppUpdate";

export default function UpdateBanner() {
  const { language, direction, isRTL } = useTranslation();
  const insets = useSafeAreaInsets();
  const { ready, applying, apply } = useAppUpdate();

  // Only surface the banner once an update is downloaded and ready to apply.
  if (!ready) return null;

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        paddingTop: insets.top + 8,
        paddingBottom: 12,
        paddingHorizontal: 16,
        backgroundColor: COLORS.primary,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        zIndex: 9999,
        elevation: 9999,
      }}
    >
      <View style={{ flex: 1, paddingEnd: 12 }}>
        <Text style={{ color: COLORS.white, fontSize: 15, fontWeight: "700" }}>{t("Update available")}</Text>
        <Text style={{ color: COLORS.white, fontSize: 12, opacity: 0.9 }}>{t("A new version is ready to install.")}</Text>
      </View>

      <TouchableOpacity
        onPress={apply}
        disabled={applying}
        accessibilityRole="button"
        accessibilityState={{ disabled: applying, busy: applying }}
        accessibilityLabel={t("Update now")}
        style={{
          backgroundColor: COLORS.white,
          paddingVertical: 8,
          paddingHorizontal: 16,
          borderRadius: 8,
          minWidth: 96,
          minHeight: 44,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {applying ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : (
          <Text style={{ color: COLORS.primary, fontWeight: "700" }}>{t("Update now")}</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
