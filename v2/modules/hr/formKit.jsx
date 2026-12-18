/* eslint-disable react/prop-types */
// What the form screens need from the phone. Apart from parts.jsx so the views
// render without native packages.
import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Toast from 'react-native-toast-message';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { isOnline } from '../../../services/offline/NetworkListener';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Button, Card, ListRow, Sheet } from '../../ui';

/**
 * What a form does when the hook reports the outcome. It can report after the
 * person left the screen: then it only shows a toast. Without `go` the screen
 * itself shows that the request was sent.
 */
export function useOutcome({ sent, failed, go }) {
  const navigation = useNavigation();
  const [problem, setProblem] = useState(null);
  return {
    problem,
    onSent: () => {
      const here = navigation.isFocused();
      setProblem(null);
      if (go || !here) Toast.show({ type: 'success', text1: sent });
      if (here) go?.(navigation);
    },
    onFailed: () => {
      setProblem(isOnline() ? 'refused' : 'offline');
      if (!navigation.isFocused()) Toast.show({ type: 'error', text1: failed });
    },
  };
}

/** Where the attachment comes from. */
export function AttachSheet({ visible, onClose, onCamera, onGallery, onDocument }) {
  const { t } = useT();
  const rows = [['camera-outline', t('Take photo'), onCamera], ['image-outline', t('Choose from photos'), onGallery], ['document-outline', t('Choose a file'), onDocument]];
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Add a photo or file')}>
      <View style={{ padding: SPACE.gutter, paddingTop: SPACE.sm }}>
        <Card flush>{rows.map(([icon, title, onPress], i) => <ListRow key={icon} icon={icon} tone="brand" title={title} onPress={onPress} last={i === rows.length - 1} />)}</Card>
      </View>
    </Sheet>
  );
}

/**
 * The system date picker. Android shows its own dialog. iOS shows a wheel that
 * reports every tick, so it stays in a sheet until Done.
 */
export function DatePicker({ visible, title, value, minimumDate, onChange, onDone }) {
  const { t, language } = useT();
  const { isDark } = useTheme();
  // The sheet keeps its content while it slides away, so the wheel keeps its last value.
  const last = useRef(value);
  if (visible) last.current = value;
  const picker = { value: last.current || new Date(), mode: 'date', minimumDate, onChange, locale: language };
  if (Platform.OS !== 'ios') return visible ? <DateTimePicker {...picker} display="default" /> : null;
  return (
    <Sheet visible={visible} onClose={onDone} title={title} footer={<Button kind="dark" label={t('Done')} onPress={onDone} />}>
      <DateTimePicker {...picker} display="spinner" themeVariant={isDark ? 'dark' : 'light'} />
    </Sheet>
  );
}
