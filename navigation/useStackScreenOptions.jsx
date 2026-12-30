/* eslint-disable react/prop-types */
import React from 'react';
import { Platform } from 'react-native';
import { getHeaderTitle, Header } from '@react-navigation/elements';
import useAppTheme from '../hooks/useAppTheme';
import { useTranslation } from '../localization';

const EDGE = { paddingHorizontal: 16 };

/**
 * The JS header, used on Android in Arabic instead of the native one.
 *
 * react-native-screens 4.26 measures the title's space from the LEFT edge of the
 * back button. In RTL that button is on the right, so the title is squeezed to
 * nothing and every screen loses its name. Remove once that is fixed upstream.
 */
const rtlHeader = ({ options, route, back }) => (
  <Header
    headerLeftContainerStyle={EDGE}
    headerRightContainerStyle={EDGE}
    {...options}
    back={back}
    title={getHeaderTitle(options, route.name)}
  />
);

/** Default options for every screen of both stack navigators. */
export default function useStackScreenOptions() {
  const { direction, t } = useTranslation();
  const { isDark } = useAppTheme();
  const isAndroid = Platform.OS === 'android';

  return ({ route }) => ({
    headerShown: false,
    header: isAndroid && direction === 'rtl' ? rtlHeader : undefined,
    title: t(route.name),
    contentStyle: { direction },
    // Once any screen sets this (the QR scanner does), react-native-screens
    // paints white icons on every screen that does not. Android only: on iOS the
    // option throws here, see QrScanModern.
    ...(isAndroid ? { statusBarStyle: isDark ? 'light' : 'dark' } : null),
  });
}
