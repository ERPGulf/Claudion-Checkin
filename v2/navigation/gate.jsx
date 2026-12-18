import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { useRouteEnabled } from '../../hooks/useFeatureSettings';
import { useT } from '../strings';
import { ModuleOffView } from '../modules/system/views';
import { Empty, Header, Screen, useShell } from '../ui';
import { MODULES, useModules } from './modules';

/**
 * Same contract as navigation/withFeatureGate.jsx, plus the module check: every
 * way into a screen passes here, so hiding a tile is never the only guard.
 * Call it at module scope, never during render.
 */
export default function gate({ name, component: Component, module }) {
  function Gated(props) {
    const { t } = useT();
    const navigation = useNavigation();
    const allowed = useRouteEnabled(name);
    const modules = useModules();
    const { goHome } = useShell();
    const on = !module || modules.some(({ key }) => key === module);
    if (on && allowed) return <Component {...props} />;
    if (!on) return <ModuleOffView name={MODULES.find(({ key }) => key === module).name} onBack={navigation.canGoBack() ? navigation.goBack : undefined} onHome={goHome} />;
    return (
      <Screen header={<Header title={t('Not available')} onBack={navigation.canGoBack() ? navigation.goBack : undefined} />}>
        <Empty icon="lock-closed-outline" title={t('This is turned off for your account')} body={t('Ask your HR team if you think this is a mistake.')} />
      </Screen>
    );
  }
  Gated.displayName = `Gated(${name})`;
  return Gated;
}
