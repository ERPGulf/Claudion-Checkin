import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { CameraView } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import useQrScanner from '../../../hooks/useQrScanner';
import useScannerPreview from '../../../hooks/useScannerPreview';
import { isMobileAuthAvailable } from '../../../utils/mobileAuthCrypto';
import ScanView from './ScanView';

export default function ScanScreen() {
  const navigation = useNavigation();
  const { requestPermission, initializing, denied, scanned, handleBarCodeScanned, scanAgain, pickImage } = useQrScanner();
  const live = useScannerPreview({ initializing, denied });
  const [ready, setReady] = useState(false);

  // The camera stops while another screen is on top; cover it again until then.
  useEffect(() => { if (!live) setReady(false); }, [live]);

  return (
    <ScanView
      camera={live ? <CameraView barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={handleBarCodeScanned} onCameraReady={() => setReady(true)} style={StyleSheet.absoluteFill} type="back" /> : null}
      warming={!ready}
      denied={denied}
      rejected={scanned}
      onAllow={requestPermission}
      onAgain={scanAgain}
      onPhotos={pickImage}
      onCompany={isMobileAuthAvailable() ? () => navigation.popTo('welcome') : undefined}
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
    />
  );
}
