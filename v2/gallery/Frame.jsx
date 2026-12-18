/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { MODULES } from '../navigation/modules';
import { ShellContext } from '../ui/shell';
import { ModuleTabs } from '../ui';

const noop = () => {};

/** People used in the designs. `modules` decides whether Home and the switcher show. */
export const PEOPLE = {
  khalid: { name: 'Khalid Nasser', initials: 'KN', modules: MODULES },
  sara: { name: 'Sara Al-Amri', initials: 'SA', modules: MODULES.filter(({ key }) => ['attendance', 'hr'].includes(key)) },
  bilal: { name: 'Bilal Sheikh', initials: 'BS', modules: MODULES.slice(0, 1) },
  ahmed: { name: 'Ahmed Khan', initials: 'AK', modules: MODULES.filter(({ key }) => key === 'stock') },
};

/** Wraps a gallery element with the shell values and, for tab screens, the tab bar. */
export default function Frame({ person = 'khalid', unread = 1, tabs, active, children }) {
  return (
    <ShellContext.Provider value={{ ...PEOPLE[person], unread, goHome: noop, openSwitcher: noop, openNotifications: noop, openProfile: noop }}>
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>{children}</View>
        {tabs ? <ModuleTabs tabs={tabs} active={active} onPress={noop} /> : null}
      </View>
    </ShellContext.Provider>
  );
}
