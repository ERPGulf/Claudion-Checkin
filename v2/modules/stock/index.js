import { ChooseShelf, CorrectEntry, CountItem, EntriesTab, ItemsTab, ScanItem, ScanTab, StockItem, TypeBarcode } from './screens';

/** Sample data only for now: the navigator hides this module in a release. */
export const routes = [
  { name: 'Scan item', component: ScanItem },
  { name: 'Count item', component: CountItem },
  { name: 'Stock item', component: StockItem },
  { name: 'Correct entry', component: CorrectEntry },
  { name: 'Type barcode', component: TypeBarcode },
  { name: 'Choose shelf', component: ChooseShelf },
];
export const tabs = [
  { name: 'Stock scan', label: 'Scan', icon: 'scan-outline', component: ScanTab },
  { name: 'Stock items', label: 'Items', icon: 'cube-outline', component: ItemsTab },
  { name: 'Stock entries', label: 'Entries', icon: 'list-outline', component: EntriesTab },
];
