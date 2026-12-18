/* eslint-disable react/prop-types */
import React, { useCallback, useMemo, useState } from 'react';
import { StackActions } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { navigateSafely, navigationRef } from '../../navigation/rootNavigation';
import { getInitials } from '../../utils/textDirection';
import Switcher from '../modules/home/Switcher';
import { ShellContext } from '../ui/shell';
import { useModules } from './modules';

const goHome = () => {
  if (navigationRef.isReady()) navigationRef.dispatch(StackActions.popTo('homeTab'));
};

export default function ShellProvider({ children }) {
  const modules = useModules();
  const name = useSelector((state) => state.user?.fullname) || '';
  const unread = useSelector((state) => Number(state.notification?.unreadCount) || 0);
  const [open, setOpen] = useState(false);

  const pick = useCallback((key) => {
    setOpen(false);
    goHome();
    const target = modules.find((module) => module.key === key);
    if (target) navigateSafely(target.route);
  }, [modules]);

  const value = useMemo(() => ({
    modules,
    name,
    initials: getInitials(name),
    unread,
    goHome,
    openSwitcher: () => setOpen(true),
    openNotifications: () => navigateSafely('Notifications'),
    openProfile: () => navigateSafely('Profile'),
  }), [modules, name, unread]);

  return (
    <ShellContext.Provider value={value}>
      {children}
      <Switcher visible={open} onClose={() => setOpen(false)} modules={modules} onPick={pick} />
    </ShellContext.Provider>
  );
}
