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
  const [torch, setTorch] = useState(false);

  // The camera stops while another screen is on top; cover it again until then, with the light off.
  useEffect(() => { if (!live) { setReady(false); setTorch(false); } }, [live]);

  return (
    <ScanView
      camera={live ? <CameraView barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={handleBarCodeScanned} onCameraReady={() => setReady(true)} enableTorch={torch} style={StyleSheet.absoluteFill} type="back" /> : null}
      warming={!ready}
      torch={torch}
      onTorch={ready ? () => setTorch(!torch) : undefined}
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
