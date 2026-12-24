/* eslint-disable react/prop-types */
import React, { useMemo } from 'react';
import { Provider, useStore } from 'react-redux';
import { selectFeatureSettings } from '../../redux/Slices/FeatureSettingsSlice';
import { asRole, getRole, subscribe } from '../../settings/testRole';

/**
 * Development builds only. The screens inside read the store as the chosen role
 * would see it (settings/testRole.js); everything outside, and every action, uses the real store.
 */
export default function TestRole({ children }) {
  const store = useStore();
  const view = useMemo(() => {
    let state;
    let role;
    let seen;
    return {
      ...store,
      getState() {
        if (state !== store.getState() || role !== getRole()) {
          state = store.getState();
          role = getRole();
          const settings = selectFeatureSettings(state);
          seen = role && settings ? { ...state, featureSettings: { ...state.featureSettings, settings: asRole(settings) } } : state;
        }
        return seen;
      },
      subscribe(listener) {
        const stops = [store.subscribe(listener), subscribe(listener)];
        return () => stops.forEach((stop) => stop());
      },
    };
  }, [store]);
  return <Provider store={view}>{children}</Provider>;
}
