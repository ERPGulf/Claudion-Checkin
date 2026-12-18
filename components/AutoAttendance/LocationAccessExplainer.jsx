import { t, useTranslation } from '../../localization';
/* eslint-disable react/prop-types */
import React from 'react';
import { Modal, Platform, ScrollView, View } from 'react-native';
import Text from '../../localization/LocalizedText';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ICON, RADIUS, SPACING, TYPO } from '../../constants';
import useAppTheme from '../../hooks/useAppTheme';
import useReducedMotion from '../../hooks/useReducedMotion';
import useLocationExplainer from '../../hooks/useLocationExplainer';
import { GEOTAGGING } from '../../redux/Slices/AutoAttendanceSlice';
import ActionButton from '../common/ActionButton';

// Warnings-only (1) is reachable only from the Profile preview: the backend
// defines no warning behaviour for it, so employees are never shown it.
const COPY = {
  [GEOTAGGING.ALL_ACTIONS]: {
    title: 'Make attendance easier',
    description: 'Your employer has turned on automatic attendance. This app uses your location to record your attendance at your assigned workplace, even when the app is closed or not in use.',
    benefits: [
      {
        key: 'arrive',
        icon: 'enter-outline',
        title: 'Checked in as you arrive',
        description: 'At your assigned workplace, without opening the app.',
      },
      {
        key: 'leave',
        icon: 'exit-outline',
        title: 'Checked out as you leave',
        description: 'Recorded as you leave your assigned workplace.',
      },
    ],
    footnote: 'Without it, you check in and out yourself. Battery saving can delay automatic attendance. You can change access at any time in Settings.',
  },
  [GEOTAGGING.WARNINGS_ONLY]: {
    title: 'Enable location-based attendance',
    description: "Location access helps the app remind you about attendance and warn you when you're near or outside your assigned workplace. It never checks you in or out.",
    benefits: [
      {
        key: 'guidance',
        icon: 'navigate-outline',
        title: 'Attendance guidance',
        description: "See whether you're at your assigned workplace.",
      },
      {
        key: 'warnings',
        icon: 'notifications-outline',
        title: 'Warnings and reminders',
        description: "When you're near or outside your workplace.",
      },
      {
        key: 'manual',
        icon: 'hand-left-outline',
        title: 'You stay in control',
        description: 'You check in and out yourself, as usual.',
      },
    ],
    footnote: 'Attendance is never recorded automatically. You can change access at any time in Settings.',
  },
};

// Only while automatic punches can queue for this account: the employer's
// switch is on and the server is not known to lack the endpoint.
const OFFLINE_BENEFIT = {
  key: 'offline',
  icon: 'cloud-offline-outline',
  title: "Kept when you're offline",
  description: "Sent once you're back online.",
};

function Row({ icon, title, description, hint }) {
  const { language, direction, isRTL } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <View
      accessible
      accessibilityLabel={t(hint ? "{{title}}. {{description}} {{hint}}" : "{{title}}. {{description}}", { title: t(title), description: t(description), hint: hint ? t(hint) : "" })}
      style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: SPACING.lg }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: RADIUS.sm,
          borderWidth: 1,
          borderColor: colors.accentBorder,
          backgroundColor: colors.accentSurface,
          alignItems: 'center',
          justifyContent: 'center',
          marginEnd: SPACING.md,
        }}
      >
        <Ionicons name={icon} size={ICON.sm} color={colors.accentText} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ ...TYPO.headline, color: colors.textPrimary }}>{t(title)}</Text>
        <Text
          style={{
            ...TYPO.subhead,
            fontWeight: '400',
            color: colors.textSecondary,
            marginTop: 2,
          }}
        >
          {t(description)}
        </Text>
        {hint ? (
          <Text style={{ ...TYPO.subhead, color: colors.textPrimary, marginTop: SPACING.xs }}>
            {t(hint)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/**
 * The explanation shown before any system location prompt: Google Play's
 * prominent disclosure for background location, and the pre-alert screen
 * Apple's guidelines describe. Registered with utils/autoAttendance, so sign-in
 * onboarding and the screen's "Grant location access" share it.
 *
 * Full screen because Continue leads through up to two system prompts (and, on
 * Android 11+, a settings page), and it stays up behind them so each appears
 * over the step that describes it. On iOS, Continue is the only way on: Apple
 * rules out leaving a pre-alert screen without seeing the system alert, which
 * has its own "Don't Allow". Android adds Not now, and Back means the same —
 * Google Play does not let navigating away count as consent.
 */
export default function LocationAccessExplainer() {
  const { language, direction, isRTL } = useTranslation();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { visible, busy, mode, steps, offline, onShow, onContinue, onDecline } = useLocationExplainer();

  // Mounted above the ErrorBoundary: an unknown mode must not take the app down.
  const copy = COPY[mode] ?? COPY[GEOTAGGING.ALL_ACTIONS];
  const benefits = mode === GEOTAGGING.ALL_ACTIONS && offline
    ? [...copy.benefits, OFFLINE_BENEFIT]
    : copy.benefits;

  return (
    <Modal
      testID="location-access-explainer"
      visible={visible}
      animationType={reduceMotion ? 'fade' : 'slide'}
      statusBarTranslucent
      navigationBarTranslucent
      onShow={onShow}
      // Android's Back; iOS offers no gesture that reaches this.
      onRequestClose={() => {
        if (!busy) onDecline();
      }}
    >
      <View
        style={{
          flex: 1,
          direction,
          backgroundColor: colors.surfaceSecondary,
          paddingTop: insets.top,
          paddingStart: insets.left,
          paddingEnd: insets.right,
        }}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: SPACING.lg,
            paddingTop: SPACING.xl,
            paddingBottom: SPACING.xl,
          }}
        >
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: 56,
              height: 56,
              borderRadius: RADIUS.lg,
              borderWidth: 1,
              borderColor: colors.accentBorder,
              backgroundColor: colors.accentSurface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="location-outline" size={ICON.xl} color={colors.accentText} />
          </View>
          <Text
            accessibilityRole="header"
            style={{ ...TYPO.title2, color: colors.textPrimary, marginTop: SPACING.lg }}
          >
            {t(copy.title)}
          </Text>
          <Text style={{ ...TYPO.body, color: colors.textSecondary, marginTop: SPACING.sm }}>
            {t(copy.description)}
          </Text>

          {benefits.map(({ key, ...benefit }) => <Row key={key} {...benefit} />)}

          {steps.length ? (
            <Text
              accessibilityRole="header"
              style={{ ...TYPO.title3, color: colors.textPrimary, marginTop: SPACING.xxl }}
            >{t("You'll be asked for")}</Text>
          ) : null}
          {steps.map(({ key, ...step }) => <Row key={key} {...step} />)}

          <Text style={{ ...TYPO.caption, color: colors.textMuted, marginTop: SPACING.xl }}>
            {t(copy.footnote)}
          </Text>
        </ScrollView>

        <View
          style={{
            paddingHorizontal: SPACING.lg,
            paddingTop: SPACING.md,
            paddingBottom: Math.max(insets.bottom, SPACING.lg),
          }}
        >
          <ActionButton
            label={t("Continue")}
            variant="filled"
            size="lg"
            loading={busy}
            disabled={busy}
            onPress={() => onContinue()}
          />
          {Platform.OS === 'ios' ? null : (
            <ActionButton
              label={t("Not now")}
              variant="outline"
              size="lg"
              disabled={busy}
              onPress={onDecline}
              style={{ marginTop: SPACING.sm }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}
