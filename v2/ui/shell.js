import { createContext, useContext } from 'react';

/**
 * What module headers need to know about the signed-in person. Supplied by
 * `v2/navigation/ShellProvider`; the preview and tests supply a fixed value.
 */
export const ShellContext = createContext({
  modules: [],
  name: '',
  initials: '',
  unread: 0,
  goHome: () => {},
  openSwitcher: () => {},
  openNotifications: () => {},
  openProfile: () => {},
});

export const useShell = () => useContext(ShellContext);
