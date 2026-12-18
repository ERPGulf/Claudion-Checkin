/* eslint-disable react/prop-types */
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSelector } from 'react-redux';
import { selectFeatureSettings } from '../../redux/Slices/FeatureSettingsSlice';
import { isRouteEnabled } from '../../utils/featureSettings';
import { useT } from '../strings';
import { ModuleTabs } from '../ui';

const Tabs = createBottomTabNavigator();

/**
 * A module's own tab navigator. A tab with the same name as a root route obeys
 * that route's server switch (or the switch of the route named in `guard`), and
 * `navigate(name)` inside the module selects the tab. Tab screens receive `tabbed`, so one component can serve both places.
 */
export default function createSpace(definitions) {
  const tabs = definitions.map((tab) => {
    const Component = tab.component;
    const TabScreen = (props) => <Component {...props} tabbed />;
    TabScreen.displayName = `Tab(${tab.name})`;
    return { ...tab, TabScreen };
  });

  return function Space() {
    const { t, direction } = useT();
    const settings = useSelector(selectFeatureSettings);
    const shown = tabs.filter((tab) => isRouteEnabled(settings, tab.guard || tab.name));
    if (!shown.length) return null;
    return (
      <Tabs.Navigator
        screenOptions={{ headerShown: false, sceneStyle: { direction } }}
        tabBar={({ state, navigation }) => (
          <ModuleTabs
            tabs={shown}
            active={state.routes[state.index].name}
            onPress={(name) => {
              const route = state.routes.find((item) => item.name === name);
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!event.defaultPrevented) navigation.navigate(name);
            }}
          />
        )}
      >
        {shown.map((tab) => <Tabs.Screen key={tab.name} name={tab.name} component={tab.TabScreen} options={{ title: t(tab.label) }} />)}
      </Tabs.Navigator>
    );
  };
}
