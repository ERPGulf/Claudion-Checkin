/* eslint-disable react/prop-types */
import React, { useEffect } from 'react';
import { AccessibilityInfo, Linking, Platform } from 'react-native';
import { Image } from 'expo-image';
import { CameraView as DeviceCamera } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import useAttendanceCamera from '../../../hooks/useAttendanceCamera';
import { SAMPLE_DATA } from '../../flags';
import { useT } from '../../strings';
import CameraView from './CameraView';
import { COMPANY } from './sample';

const FILL = { flex: 1 };

/** Route `Attendance camera`. The punch and the upload live in the shared hook. `view` draws the page. */
export default function Camera({ view: Page = CameraView }) {
  const { t } = useT();
  const navigation = useNavigation();
  const { permission, requestPermission, cameraRef, facing, toggleCameraFacing, takePicture, photo, retake, checkin, isLoading, handleChecking } = useAttendanceCamera({ onDone: navigation.goBack });
  const out = !!checkin;

  useEffect(() => {
    if (isLoading && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t(out ? 'Sending your check-out' : 'Sending your check-in'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  const granted = permission?.granted;
  let feed = null;
  // The still fades in over the card once decoded, so the capture reads as taken.
  if (photo) feed = <Image source={{ uri: photo.uri }} cachePolicy="disk" contentFit="cover" transition={180} style={FILL} accessibilityLabel={t('Your photo')} />;
  else if (granted) feed = <DeviceCamera ref={cameraRef} facing={facing} style={FILL} />;

  return (
    <Page
      step={photo ? 'photo' : permission && !granted ? 'permission' : 'camera'}
      out={out}
      company={SAMPLE_DATA ? COMPANY : undefined}
      feed={feed}
      waiting={!permission}
      sending={isLoading}
      canAsk={permission?.canAskAgain}
      onTake={takePicture}
      onSwitch={granted ? toggleCameraFacing : undefined}
      onSend={() => (out ? handleChecking('OUT', 0) : handleChecking('IN', 1))}
      onRetake={retake}
      onAllow={requestPermission}
      onSettings={() => Linking.openSettings()}
      onBack={navigation.goBack}
    />
  );
}
