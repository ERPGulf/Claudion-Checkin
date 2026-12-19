import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import NetInfo, { useNetInfo } from '@react-native-community/netinfo';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation, useRoute } from '@react-navigation/native';
import { hapticsMessage } from '../../../utils/HapticsMessage';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import CountView from './CountView';
import { correctEntry, findEntry, findItem, lastCount, saveCount, setShelf, todays, useStock } from './data';
import { EntriesView, ItemView, ItemsView } from './ListViews';
import { where, withItems } from './parts';
import ScanTabView from './ScanTabView';
import ScanView from './ScanView';
import { ShelfView, TypeView } from './ShelfViews';

// What a warehouse prints: retail, case and shelf labels.
const BARCODES = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'code93', 'itf14', 'codabar', 'qr', 'datamatrix'];

const useOffline = () => useNetInfo().isConnected === false;

export function ScanTab(props) {
  const navigation = useNavigation();
  const stock = useStock();
  const offline = useOffline();
  return (
    <ScanTabView
      {...props}
      stock={stock}
      entries={withItems(stock, todays(stock.entries))}
      offline={offline}
      updated={stock.updatedAt}
      onScan={() => navigation.navigate('Scan item')}
      onShelf={() => navigation.navigate('Choose shelf')}
      onRetry={() => NetInfo.refresh()}
      onOpen={(entry) => navigation.navigate('Correct entry', { id: entry.id })}
    />
  );
}

export function ItemsTab(props) {
  const navigation = useNavigation();
  const [query, setQuery] = useState('');
  return <ItemsView {...props} stock={useStock()} query={query} onQuery={setQuery} onOpen={(item) => navigation.navigate('Stock item', { code: item.code })} />;
}

export function EntriesTab(props) {
  const navigation = useNavigation();
  const stock = useStock();
  const [tab, setTab] = useState('today');
  const entries = withItems(stock, stock.entries);
  return <EntriesView {...props} entries={entries} today={todays(entries)} tab={tab} onTab={setTab} onOpen={(entry) => navigation.navigate('Correct entry', { id: entry.id })} onScan={() => navigation.navigate('Scan item')} />;
}

/** K1, K3, K5, K12: the camera. `mode: 'shelf'` reads a shelf label instead of an item. */
export function ScanItem() {
  const { t } = useT();
  const navigation = useNavigation();
  const { params } = useRoute();
  const stock = useStock();
  const shelfMode = params?.mode === 'shelf';
  const [permission, request, refresh] = useCameraPermissions();
  const [notFound, setNotFound] = useState(null);
  const [savedId, setSavedId] = useState(params?.savedId);
  const asked = useRef(false);
  const busy = useRef(false);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain && !asked.current) { asked.current = true; request(); }
  }, [permission, request]);
  // Back from Settings with the camera allowed.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);
  useEffect(() => { setSavedId(params?.savedId); }, [params?.savedId]);
  useEffect(() => {
    if (!savedId) return undefined;
    const timer = setTimeout(() => setSavedId(undefined), 6000);
    return () => clearTimeout(timer);
  }, [savedId]);

  const onCode = useCallback(({ data }) => {
    if (busy.current || !data) return;
    busy.current = true;
    // The phone is aimed, not tapped: a buzz tells the person the camera read a code, and whether it matched.
    // Only while this screen shows: the camera can keep reading under the count screen.
    const buzz = (type) => { if (navigation.isFocused()) hapticsMessage(type); };
    if (shelfMode) {
      const shelf = stock.shelves.find((one) => one.name.toLowerCase() === String(data).trim().toLowerCase());
      if (shelf) { buzz('success'); setShelf(shelf.name); navigation.goBack(); return; }
    } else {
      const item = findItem(data);
      if (item) { buzz('success'); navigation.navigate('Count item', { code: item.code, fromScan: true }); busy.current = false; return; }
    }
    buzz('error');
    setNotFound(String(data));
  }, [navigation, shelfMode, stock.shelves]);
  const again = () => { busy.current = false; setNotFound(null); };

  const entry = savedId && findEntry(savedId);
  const item = entry && stock.items.find((one) => one.code === entry.code);
  const denied = !!permission && !permission.granted && !permission.canAskAgain;
  const camera = permission?.granted ? (
    <CameraView style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderRadius: 28 }} facing="back" barcodeScannerSettings={{ barcodeTypes: BARCODES }} onBarcodeScanned={notFound ? undefined : onCode} />
  ) : undefined;

  return (
    <ScanView
      title={shelfMode ? t('Scan the shelf label') : t('Scan an item')}
      subtitle={where(stock, t)}
      camera={camera}
      denied={denied}
      saved={item ? { item: item.name, qty: entry.qty, unit: item.unit } : undefined}
      notFound={notFound}
      shelfMode={shelfMode}
      onBack={navigation.goBack}
      onType={() => (shelfMode ? navigation.goBack() : navigation.navigate('Type barcode'))}
      onSettings={() => Linking.openSettings()}
      onScanAgain={again}
      onCloseSheet={again}
      onEdit={() => navigation.navigate('Correct entry', { id: savedId })}
    />
  );
}

export function CountItem() {
  const { t } = useT();
  const navigation = useNavigation();
  const { params } = useRoute();
  const stock = useStock();
  const offline = useOffline();
  const item = stock.items.find((one) => one.code === params?.code);
  const last = item && lastCount(item.code);
  const [qty, setQty] = useState(last ? String(last.qty) : '');
  if (!item) return null;
  const save = () => {
    const entry = saveCount(item.code, Number(qty));
    hapticsMessage('success');
    if (params.fromScan) navigation.popTo('Scan item', { savedId: entry.id });
    else navigation.goBack();
  };
  return <CountView item={item} subtitle={where(stock, t)} qty={qty} onQty={setQty} last={last} offline={offline} onSave={save} onBack={navigation.goBack} />;
}

export function CorrectEntry() {
  const { t, language } = useT();
  const navigation = useNavigation();
  const { params } = useRoute();
  const stock = useStock();
  const offline = useOffline();
  const entry = findEntry(params?.id);
  const item = entry && stock.items.find((one) => one.code === entry.code);
  const [qty, setQty] = useState(entry ? String(entry.qty) : '');
  if (!entry || !item) return null;
  const today = entry.at.toDateString() === new Date().toDateString();
  const when = today ? t('today, {{time}}', { time: formatClock(entry.at) }) : `${formatDay(entry.at, language, { weekday: true })}, ${formatClock(entry.at)}`;
  return (
    <CountView
      correcting
      item={item}
      subtitle={t('{{shelf}} · {{when}}', { shelf: entry.shelf, when })}
      qty={qty}
      onQty={setQty}
      last={entry}
      offline={offline}
      onSave={() => { correctEntry(entry.id, Number(qty)); hapticsMessage('success'); navigation.goBack(); }}
      onBack={navigation.goBack}
    />
  );
}

export function StockItem() {
  const navigation = useNavigation();
  const { params } = useRoute();
  const stock = useStock();
  const item = stock.items.find((one) => one.code === params?.code);
  if (!item) return null;
  const entries = withItems(stock, stock.entries.filter((entry) => entry.code === item.code));
  return <ItemView item={item} shelf={item.shelf} warehouse={stock.warehouse.name} entries={entries} onCount={() => navigation.navigate('Count item', { code: item.code })} onOpenEntry={(entry) => navigation.navigate('Correct entry', { id: entry.id })} onBack={navigation.goBack} />;
}

export function TypeBarcode() {
  const { t } = useT();
  const navigation = useNavigation();
  const stock = useStock();
  const [code, setCode] = useState('');
  const [error, setError] = useState();
  const find = () => {
    const item = findItem(code);
    if (!item) { setError(t('No item has this barcode. Check the number and try again.')); return; }
    navigation.navigate('Count item', { code: item.code, fromScan: true });
  };
  return <TypeView subtitle={where(stock, t)} code={code} onCode={(text) => { setCode(text); setError(undefined); }} error={error} onFind={find} onBack={navigation.goBack} />;
}

export function ChooseShelf() {
  const navigation = useNavigation();
  const [query, setQuery] = useState('');
  return <ShelfView stock={useStock()} query={query} onQuery={setQuery} onPick={(shelf) => { setShelf(shelf.name); navigation.goBack(); }} onScan={() => navigation.navigate('Scan item', { mode: 'shelf' })} onBack={navigation.goBack} />;
}
