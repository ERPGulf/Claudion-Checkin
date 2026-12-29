/** 2.0 company QR scanner: the light works only while the camera does. */
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ScanScreen from '../v2/modules/auth/ScanScreen';

let mockLive = true;
let mockCamera;
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-camera', () => ({ CameraView: (props) => { mockCamera = props; return null; } }));
jest.mock('../hooks/useScannerPreview', () => () => mockLive);
jest.mock('../hooks/useQrScanner', () => () => ({ denied: false, scanned: false, handleBarCodeScanned: () => {} }));
jest.mock('../utils/mobileAuthCrypto', () => ({ isMobileAuthAvailable: () => true }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ canGoBack: () => true, goBack: () => {} }) }));

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const page = () => <SafeAreaProvider initialMetrics={METRICS}><ScanScreen /></SafeAreaProvider>;

test('the light shows once the camera runs, switches, and is off again after leaving', () => {
  const screen = render(page());
  expect(screen.queryByLabelText('Turn on the light')).toBeNull();
  act(() => mockCamera.onCameraReady());
  fireEvent.press(screen.getByLabelText('Turn on the light'));
  expect(mockCamera.enableTorch).toBe(true);
  fireEvent.press(screen.getByLabelText('Turn off the light'));
  expect(mockCamera.enableTorch).toBe(false);

  fireEvent.press(screen.getByLabelText('Turn on the light'));
  mockLive = false;
  screen.rerender(page());
  mockLive = true;
  screen.rerender(page());
  expect(mockCamera.enableTorch).toBe(false);
});
