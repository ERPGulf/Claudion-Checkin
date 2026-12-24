/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShell } from '../../ui';
import { syncRow } from '../profile/ProfileView';
import { Ask, Bar, Btn, Page, Press, Scroll, Sign, Stop, T, Triangle, useKit } from './kit';

/** Each language in its own letters, so nobody has to read the wrong one to find the right one. */
const LANGUAGES = [['en', 'English'], ['ar', 'العربية']];

/** Punches that are still on the phone are somebody's hours, so they are said here too. Opens the list of them. */
function Sent({ sync, onPress }) {
  const { c, t } = useKit();
  const { loading, error, attention, waiting } = sync;
  const row = syncRow(sync, t);
  const look = !loading && (error || attention);
  const [title, meta] = loading ? [row.title] : look ? [row.title, error && row.meta] : waiting ? [t('Waiting to send'), row.title] : [t('Everything is sent')];
  return (
    <Press scaleTo={0.99} onPress={onPress} accessibilityLabel={[title, meta].filter(Boolean).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 76, paddingVertical: 10, borderTopWidth: 2, borderBottomWidth: 2, borderColor: c.line }}>
      {look ? <Triangle size={44} /> : <Sign name={loading || waiting ? 'wait' : 'tick'} size={40} />}
      <View style={{ flex: 1 }}><T s="word" w={7}>{title}</T>{meta ? <T c="soft">{meta}</T> : null}</View>
      <Sign name="next" size={28} />
    </Press>
  );
}

/**
 * Profile: who I am, my language, whether my hours were sent, and the way out. Everything else is one step further,
 * on the standard page (`onMore`). `leaving`: the question before signing out. `role` is for developers.
 */
export default function MeView({ place, employee, sync, role, onRole, onPickLanguage, languageFailed, onSync, onMore, onSignOut, onBack, leaving }) {
  const { c, t, language } = useKit();
  const { bottom } = useSafeAreaInsets();
  const { name, initials } = useShell();
  return (
    <>
      <Page>
        <Bar title={t('Profile')} onBack={onBack} />
        <Scroll style={{ paddingTop: 6, paddingBottom: Math.max(16, bottom), gap: 22 }}>
          <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View style={{ width: 84, height: 84, borderRadius: 18, borderWidth: 3, borderColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><T s="big" w={7} num maxFontSizeMultiplier={1.15}>{initials}</T></View>
            <View style={{ flex: 1 }}>
              <T s="big" w={7}>{name}</T>
              {employee ? <T s="word" num>{employee}</T> : null}
              {place ? <T c="soft">{place}</T> : null}
            </View>
          </View>
          <View style={{ gap: 10 }}>
            <T s="word" w={7} accessibilityRole="header">{t('Language')}</T>
            {languageFailed ? <Stop title={t('Could not save your language. Please try again.')} /> : null}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {LANGUAGES.map(([key, word]) => <Btn key={key} strong={key === language} selected={key === language} sign={key === language ? 'tick' : undefined} word={word} onPress={() => onPickLanguage(key)} style={{ flex: 1, minHeight: 72 }} />)}
            </View>
          </View>
          <Sent sync={sync} onPress={onSync} />
          {role ? <Btn sign="flask" word={role} label={`${t('Test role')}, ${role}`} onPress={onRole} /> : null}
          <View style={{ flexGrow: 1, justifyContent: 'flex-end', gap: 12 }}>
            <Btn sign="settings" word={t('More settings')} onPress={onMore} />
            <Btn sign="signOut" word={t('Sign out')} onPress={onSignOut} />
          </View>
        </Scroll>
      </Page>
      <Ask
        visible={leaving.visible} busy={leaving.busy} sign="signOut" title={t('Sign out?')}
        body={leaving.waiting ? t('{{count}} punches are waiting to send. They stay on this phone and are sent when you sign in again.', { count: leaving.waiting }) : t('You need to sign in again to use Claudion on this phone.')}
        onNo={leaving.onStay} onYes={leaving.onSignOut}
      />
    </>
  );
}
