/* eslint-disable react/prop-types */
import React from 'react';
import { Pressable, View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { isolateBidi } from '../../../localization';
import { useT } from '../../strings';
import { SIZE, SPACE } from '../../theme';
import { Banner, Button, Header, HomeHeader, LinkButton, Result, Screen, Sheet, SkeletonList, Tile, Txt } from '../../ui';
import { AuthTop } from '../auth/parts';
import Notice from './Notice';

/** Keeps a centred sentence in shorter lines. */
const INSET = SPACE.gutter + SPACE.lg;

export const OFFLINE_RULE = 'Checking in yourself needs a connection. Automatic punches are saved and sent later.';

/** X1. Home before its first data. */
export function LoadingView({ greeting }) {
  return <Screen header={<HomeHeader greeting={greeting} />}><SkeletonList rows={3} /><SkeletonList rows={3} /></Screen>;
}

/** X2, inside a page: `updated` is when the data on the page was loaded. */
export function OfflineCard({ updated }) {
  const { t } = useT();
  return <Banner tone="offline" title={updated ? t('You’re offline · updated {{time}}', { time: updated }) : t('You’re offline')} body={t(OFFLINE_RULE)} />;
}

/** X3. A tap on the text hides it; only Restart restarts. */
export function UpdateReadyView({ applying, onRestart, onHide }) {
  const { t } = useT();
  const title = t('Update ready');
  const body = t('Takes a few seconds. Punches are kept.');
  return (
    <Notice
      brand
      leading={<Tile icon="information-circle-outline" size={32} iconSize={18} tone="action" />}
      title={title}
      body={body}
      end={(
        <>
          {/* Over the text, before the button in reading order. */}
          <Pressable onPress={onHide} accessibilityRole="button" accessibilityLabel={`${title}. ${body}`} accessibilityHint={t('Hides this message')} style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 96 }} />
          <PressableScale onPress={onRestart} disabled={applying} accessibilityLabel={t('Restart')} accessibilityState={{ disabled: !!applying, busy: !!applying }} style={{ minHeight: SIZE.touch, justifyContent: 'center' }}>
            <Txt s="label" c={applying ? 'onDark2' : 'accentBright'}>{t('Restart')}</Txt>
          </PressableScale>
        </>
      )}
    />
  );
}

/** X4. Nothing decides this yet: docs/claudion-2/api/system.md. */
export function UpdateNeededView({ company, onUpdate }) {
  const { t } = useT();
  return (
    <Screen header={<AuthTop logo />} footer={<Button label={t('Update now')} icon="open-outline" onPress={onUpdate} />} contentStyle={{ paddingTop: 48, paddingHorizontal: INSET }}>
      <Result icon="download-outline" tone="brand" title={t('Update Claudion to continue')} body={t('This version no longer works with {{company}}. Punches waiting on this phone are safe and are sent after the update.', { company: isolateBidi(company.replace(/\.$/, '')) })} />
    </Screen>
  );
}

/** X5. `name` is the module's English name. */
export function ModuleOffView({ name, onBack, onHome }) {
  const { t } = useT();
  return (
    <Screen header={<Header title={t(name)} onBack={onBack} />} footer={<Button kind="secondary" label={t('Back to Home')} icon="home-outline" onPress={onHome} />} contentStyle={{ paddingHorizontal: INSET }}>
      <Result icon="lock-closed-outline" tone="neutral" title={t('{{name}} isn’t turned on for you', { name: t(name) })} body={t('Your company chooses which apps you can use. Ask your HR or IT team if you need it.')} />
    </Screen>
  );
}

/** X6. Never pass a server message in `body`. */
export function ProblemView({ header, body, onRetry, onHelp }) {
  const { t } = useT();
  return (
    <Screen header={header}>
      <Result icon="warning-outline" tone="warn" title={t('Something went wrong')} body={body}>
        <Button label={t('Try again')} icon="refresh-outline" onPress={onRetry} style={{ alignSelf: 'stretch', marginTop: SPACE.xl }} />
        {onHelp ? <LinkButton label={t('Get help')} icon="help-circle-outline" onPress={onHelp} style={{ gap: SPACE.sm }} /> : null}
      </Result>
    </Screen>
  );
}

/** X7. */
export function SessionEndedView({ visible, onSignIn }) {
  const { t } = useT();
  return (
    <Sheet visible={visible} onClose={onSignIn} title={t('Please sign in again')}>
      <View style={{ paddingHorizontal: SPACE.gutter, gap: SPACE.lg }}>
        <Txt c="ink2">{t('Your session has ended. Punches waiting to send stay on this phone and are sent after you sign in.')}</Txt>
        <Button label={t('Sign in again')} icon="arrow-forward" onPress={onSignIn} />
      </View>
    </Sheet>
  );
}

/** Fallback of components/common/ErrorBoundary. The navigator is gone here, so there is nowhere to send "Get help". */
export function CrashScreen({ onRetry }) {
  const { t } = useT();
  return <ProblemView body={t('This screen ran into a problem. Try again, or restart the app if it keeps happening.')} onRetry={onRetry} />;
}
