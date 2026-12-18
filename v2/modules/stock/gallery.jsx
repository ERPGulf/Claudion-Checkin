/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import Frame from '../../gallery/Frame';
import { useT } from '../../strings';
import CountView from './CountView';
import { todays, useStock } from './data';
import { EntriesView, ItemView, ItemsView } from './ListViews';
import { where, withItems } from './parts';
import ScanTabView from './ScanTabView';
import ScanView from './ScanView';
import { ShelfView, TypeView } from './ShelfViews';

const noop = () => {};
const TABS = [
  { name: 'Stock scan', label: 'Scan', icon: 'scan-outline' },
  { name: 'Stock items', label: 'Items', icon: 'cube-outline' },
  { name: 'Stock entries', label: 'Entries', icon: 'list-outline' },
];
const item = (stock, code) => stock.items.find((one) => one.code === code);

const Page = ({ children, tab }) => <Frame person="ahmed" tabs={tab ? TABS : undefined} active={tab}>{children}</Frame>;

function Scan({ saved, notFound, denied }) {
  const { t } = useT();
  const stock = useStock();
  const pipe = item(stock, 'STL-PIPE-2-6');
  return (
    <Page>
      <ScanView
        title={t('Scan an item')} subtitle={where(stock, t)} denied={denied} notFound={notFound}
        saved={saved ? { item: pipe.name, qty: pipe.qty, unit: pipe.unit } : undefined}
        onBack={noop} onType={noop} onSettings={noop} onScanAgain={noop} onEdit={noop} onCloseSheet={noop}
      />
    </Page>
  );
}

function Count({ code, qty, last, correcting }) {
  const { t } = useT();
  const stock = useStock();
  const [value, setValue] = useState(String(qty));
  return (
    <Page>
      <CountView
        item={item(stock, code)} correcting={correcting} qty={value} onQty={setValue} last={last}
        subtitle={correcting ? t('{{shelf}} · {{when}}', { shelf: 'A-04', when: t('today, {{time}}', { time: '10:38' }) }) : where(stock, t)}
        onSave={noop} onBack={noop}
      />
    </Page>
  );
}

function Type() {
  const { t } = useT();
  const stock = useStock();
  const [code, setCode] = useState('6281007043502');
  return <Page><TypeView subtitle={where(stock, t)} code={code} onCode={setCode} onFind={noop} onBack={noop} /></Page>;
}

function Shelves() {
  const [query, setQuery] = useState('');
  return <Page><ShelfView stock={useStock()} query={query} onQuery={setQuery} onPick={noop} onScan={noop} onBack={noop} /></Page>;
}

function Items() {
  const [query, setQuery] = useState('');
  return <Page tab="Stock items"><ItemsView tabbed stock={useStock()} query={query} onQuery={setQuery} onOpen={noop} /></Page>;
}

function Detail() {
  const stock = useStock();
  const pipe = item(stock, 'STL-PIPE-2-6');
  const entries = withItems(stock, stock.entries.filter((entry) => entry.code === pipe.code)).slice(0, 2);
  return <Page><ItemView item={pipe} shelf="A-04" warehouse={stock.warehouse.name} entries={entries} onCount={noop} onOpenEntry={noop} onBack={noop} /></Page>;
}

function Entries() {
  const stock = useStock();
  const [tab, setTab] = useState('today');
  const entries = withItems(stock, stock.entries);
  return <Page tab="Stock entries"><EntriesView tabbed entries={entries} today={todays(entries)} tab={tab} onTab={setTab} onOpen={noop} onScan={noop} /></Page>;
}

function ScanTab({ offline }) {
  const stock = useStock();
  return <Page tab="Stock scan"><ScanTabView tabbed stock={stock} entries={withItems(stock, todays(stock.entries))} offline={offline} updated={stock.updatedAt} onScan={noop} onShelf={noop} onRetry={noop} onOpen={noop} /></Page>;
}

export default {
  K1: Scan,
  K2: () => <Count code="STL-PIPE-2-6" qty={118} last={{ qty: 116, at: new Date(new Date().setDate(new Date().getDate() - 2)) }} />,
  K3: () => <Scan saved />,
  K4: () => <Count code="PVC-ELB-90-50" qty={0} last={{ qty: 46, at: new Date() }} />,
  K5: () => <Scan notFound="6281007043519" />,
  K6: Type,
  K7: Shelves,
  K8: Items,
  K9: Detail,
  K10: Entries,
  K11: () => <Count correcting code="PVC-ELB-90-50" qty={42} last={{ qty: 40, at: new Date() }} />,
  K12: () => <Scan denied />,
  K13: () => <ScanTab offline />,
  K90: ScanTab,
};
