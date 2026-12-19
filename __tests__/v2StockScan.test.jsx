/**
 * The camera is aimed, not tapped, so a read code buzzes: success on a match,
 * error when nothing matches, and nothing while another screen covers the camera.
 */
import React from 'react';
import { act, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { hapticsMessage } from '../utils/HapticsMessage';
import { ScanItem } from '../v2/modules/stock/screens';

const mockNav = { navigate: jest.fn(), goBack: jest.fn(), isFocused: jest.fn(() => true) };
let mockScan;
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../utils/HapticsMessage', () => ({ hapticsMessage: jest.fn() }));
jest.mock('expo-camera', () => ({
  useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn(), jest.fn()],
  CameraView: ({ onBarcodeScanned }) => { mockScan = onBarcodeScanned; return null; },
}));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => mockNav, useRoute: () => ({ params: {} }) }));

const METRICS = { insets: { top: 0, bottom: 0, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const scan = (data) => act(() => { mockScan({ data }); });

beforeEach(() => { jest.clearAllMocks(); mockNav.isFocused.mockReturnValue(true); });

test('a matched barcode buzzes success, an unknown one buzzes error', () => {
  const view = render(<SafeAreaProvider initialMetrics={METRICS}><ScanItem /></SafeAreaProvider>);
  scan('6281007043502');
  expect(mockNav.navigate).toHaveBeenCalledWith('Count item', { code: 'STL-PIPE-2-6', fromScan: true });
  expect(hapticsMessage).toHaveBeenLastCalledWith('success');
  scan('0000000000000');
  expect(hapticsMessage).toHaveBeenLastCalledWith('error');
  expect(hapticsMessage).toHaveBeenCalledTimes(2);
  view.unmount();
});

test('a code read under another screen does not buzz', () => {
  const view = render(<SafeAreaProvider initialMetrics={METRICS}><ScanItem /></SafeAreaProvider>);
  mockNav.isFocused.mockReturnValue(false);
  scan('6281007043502');
  expect(hapticsMessage).not.toHaveBeenCalled();
  view.unmount();
});
