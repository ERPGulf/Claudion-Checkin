import { useSyncExternalStore } from 'react';

let ended = false;
const listeners = new Set();

const set = (value) => {
  ended = value;
  listeners.forEach((listener) => listener());
};

/** Call from the forced-logout handler only; a person who signs out knows it. */
export const markSessionEnded = () => set(true);
export const clearSessionEnded = () => set(false);

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useSessionEnded = () => useSyncExternalStore(subscribe, () => ended);
