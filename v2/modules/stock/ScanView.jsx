/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Button, Header, Icon, LinkButton, Result, Screen, Sheet, ToastBody, Txt } from '../../ui';
import { Code } from './parts';

const CORNER = { position: 'absolute', width: 44, height: 44, borderWidth: 4, borderRadius: 12 };

/** Brackets and barcode mark. The live camera, when there is one, fills the box behind them. */
export function Viewfinder({ camera, children }) {
  const { c } = useTheme();
  const edge = { borderColor: c.action };
  return (
    <View style={{ flex: 1, minHeight: 220, maxHeight: 420, borderRadius: 28, backgroundColor: c.brand, alignItems: 'center', justifyContent: 'center' }}>
      {camera}
      <View pointerEvents="none" style={{ width: '80%', height: 168, maxHeight: '70%', alignItems: 'center', justifyContent: 'center' }}>
        <View style={[CORNER, edge, { top: 0, start: 0, borderEndWidth: 0, borderBottomWidth: 0 }]} />
        <View style={[CORNER, edge, { top: 0, end: 0, borderStartWidth: 0, borderBottomWidth: 0 }]} />
        <View style={[CORNER, edge, { bottom: 0, start: 0, borderEndWidth: 0, borderTopWidth: 0 }]} />
        <View style={[CORNER, edge, { bottom: 0, end: 0, borderStartWidth: 0, borderTopWidth: 0 }]} />
        {camera ? null : <View style={{ opacity: 0.4 }}><Icon name="barcode-outline" size={84} c="onDark" /></View>}
      </View>
      {children}
    </View>
  );
}

/** K1, K3, K5 and K12. `camera` is the live view; the gallery passes none. */
export default function ScanView({ title, subtitle, camera, denied, saved, notFound, shelfMode, onBack, onType, onSettings, onScanAgain, onEdit, onCloseSheet }) {
  const { t } = useT();
  const type = <Button kind="secondary" icon={shelfMode ? 'file-tray-outline' : 'create-outline'} label={shelfMode ? t('Pick a shelf') : t('Type the barcode')} onPress={onType} />;
  return (
    <>
      <Screen
        scroll={false}
        header={<Header title={title} subtitle={subtitle} onBack={onBack} />}
        footer={denied ? (
          <>
            <Button icon="open-outline" label={t('Open Settings')} onPress={onSettings} />
            <LinkButton label={t('Type the barcode')} onPress={onType} />
          </>
        ) : type}
      >
        {denied ? (
          <View style={{ paddingHorizontal: SPACE.gutter }}><Result icon="camera-outline" tone="warn" title={t('Allow the camera to scan')} body={t('Claudion uses it only to read barcodes and shelf labels. You can also type the number.')} /></View>
        ) : (
          <View style={{ flex: 1, paddingHorizontal: SPACE.gutter, paddingBottom: 40, gap: SPACE.lg }}>
            <Viewfinder camera={camera} />
            {saved ? (
              <View style={{ marginHorizontal: -SPACE.gutter, marginTop: 'auto' }}>
                <ToastBody type="success" text1={t('Count saved')} text2={t('{{item}} · {{qty}} {{unit}}', saved)} onPress={onEdit} props={{ action: t('Edit'), onAction: onEdit }} />
              </View>
            ) : <Txt s="bodyS" c="ink3">{t('Hold the phone about 15 cm away. It scans by itself.')}</Txt>}
          </View>
        )}
      </Screen>
      <Sheet visible={!!notFound} onClose={onCloseSheet} title={shelfMode ? t('No shelf has this label') : t('No item has this barcode')}>
        <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.lg, gap: SPACE.lg }}>
          <Code c="ink">{notFound}</Code>
          <Txt c="ink2">{shelfMode ? t('Scan it again, or pick the shelf from the list.') : t('Scan it again, or type the number. If it’s new stock, ask your office to add it in ERPNext.')}</Txt>
          <View style={{ gap: SPACE.md }}>
            <Button icon="scan-outline" label={t('Scan again')} onPress={onScanAgain} />
            {type}
          </View>
        </View>
      </Sheet>
    </>
  );
}
