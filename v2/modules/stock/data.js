import { useSyncExternalStore } from 'react';

/**
 * Sample stock data in one place. Replace this file's body with the real source
 * (docs/claudion-2/api/stock.md) and keep the exports; the screens do not change.
 * The module exists only in sample-data builds, so nothing here reaches a release.
 */
const at = (daysAgo, hour, minute) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date;
};

const ITEMS = [
  { code: 'ELC-TRAY-300', name: 'Cable tray 300 mm', barcode: '6281007043311', unit: 'pieces', qty: 24, shelf: 'B-11' },
  { code: 'GYP-BRD-12', name: 'Gypsum board 12 mm', barcode: '6281007043328', unit: 'pieces', qty: 310, shelf: 'A-03' },
  { code: 'PVC-ELB-90-50', name: 'PVC elbow 90° · 50 mm', barcode: '6281007043335', unit: 'pieces', qty: 40, shelf: 'A-04' },
  { code: 'SAF-HLM-WHT', name: 'Safety helmet, white', barcode: '6281007043342', unit: 'pieces', qty: 75, shelf: 'A-05' },
  { code: 'STL-PIPE-2-6', name: 'Steel pipe 2″ × 6 m', barcode: '6281007043502', unit: 'pieces', qty: 118, shelf: 'A-04' },
];

const ENTRIES = [
  { id: 'e5', code: 'STL-PIPE-2-6', shelf: 'A-04', qty: 118, was: 116, at: at(0, 10, 42) },
  { id: 'e4', code: 'PVC-ELB-90-50', shelf: 'A-04', qty: 40, was: 46, at: at(0, 10, 38) },
  { id: 'e3', code: 'ELC-TRAY-300', shelf: 'B-11', qty: 24, was: 0, at: at(0, 10, 21) },
  { id: 'e2', code: 'STL-PIPE-2-6', shelf: 'A-04', qty: 116, was: 110, at: at(2, 9, 15) },
  { id: 'e1', code: 'SAF-HLM-WHT', shelf: 'A-05', qty: 75, was: 80, at: at(3, 14, 5) },
];

let state = {
  warehouse: { name: 'Main warehouse', place: 'Riyadh' },
  shelf: 'A-04',
  shelves: [{ name: 'A-03', items: 12 }, { name: 'A-04', items: 9, lastUsed: true }, { name: 'A-05', items: 0 }, { name: 'B-11', items: 21 }],
  items: ITEMS,
  entries: ENTRIES,
  updatedAt: at(0, 10, 42),
};
const listeners = new Set();
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((listener) => listener()); };

export const useStock = () => useSyncExternalStore(subscribe, () => state);

export const findItem = (code) => {
  const wanted = String(code || '').trim().toLowerCase();
  return wanted ? state.items.find((item) => item.barcode === wanted || item.code.toLowerCase() === wanted) : undefined;
};
export const findEntry = (id) => state.entries.find((entry) => entry.id === id);
export const lastCount = (code) => state.entries.find((entry) => entry.code === code);
export const setShelf = (shelf) => set({ shelf });

/** A count is the total on the shelf. Zero is a count. */
export function saveCount(code, qty) {
  const item = state.items.find((one) => one.code === code);
  const entry = { id: `e${Date.now()}`, code, shelf: state.shelf, qty, was: item?.qty ?? 0, at: new Date() };
  set({ entries: [entry, ...state.entries], items: state.items.map((one) => (one.code === code ? { ...one, qty } : one)), updatedAt: entry.at });
  return entry;
}

export function correctEntry(id, qty) {
  const entry = findEntry(id);
  if (!entry) return;
  const newest = lastCount(entry.code)?.id === id;
  set({
    entries: state.entries.map((one) => (one.id === id ? { ...one, qty } : one)),
    items: newest ? state.items.map((one) => (one.code === entry.code ? { ...one, qty } : one)) : state.items,
  });
}

export const sameDay = (a, b) => a.toDateString() === b.toDateString();
export const todays = (entries) => entries.filter((entry) => sameDay(entry.at, new Date()));
