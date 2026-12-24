/* eslint-disable react/prop-types */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, Avatar, Banner, Button, Card, DetailCard, Dialog, Header, Icon, ListRow, Screen, SectionHead, Sheet, Status, Txt, useShell } from '../../ui';

const LIST = { paddingVertical: SPACE.xs };
/** A card on a sheet has no shadow. */
const FLAT = { elevation: 0, shadowOpacity: 0, boxShadow: [] };

/** A row's value that eases in when it arrives or changes. ListRow reads `label` aloud. */
function RowValue({ label }) {
  return <Appear when={label} initial={false} rise={0} style={{ flexShrink: 1 }}>{label ? <Txt c="ink2">{label}</Txt> : null}</Appear>;
}

/** The state of saved punches, as the Sync row shows it. */
export function syncRow({ loading, error, waiting, attention, updated }, t) {
  if (loading) return { icon: 'cloud-outline', tone: 'neutral', title: t('Checking saved punches') };
  if (error) return { icon: 'cloud-offline-outline', tone: 'warn', title: t('Could not read saved punches'), meta: t('Open to try again') };
  if (attention) return { icon: 'alert-circle-outline', tone: 'warn', title: t('{{count}} punches need attention', { count: attention }), meta: t('They stay on this phone. Open to see why.'), status: { label: t('Needs attention'), tone: 'warn' } };
  if (waiting) return { icon: 'cloud-upload-outline', tone: 'warn', title: t('{{count}} punches', { count: waiting }), meta: t('They stay on this phone until they are sent'), status: { label: t('Waiting to send'), tone: 'warn' } };
  return { icon: 'cloud-done-outline', tone: 'ok', title: t('Nothing waiting to send'), meta: t('All punches sent · updated {{time}}', { time: updated }) };
}

/** `apps`: [{ key, icon, name, meta, onPress }]. A missing value hides its line or row. */
export default function ProfileView({ company, job, place, employee, apps = [], language, appearance, design, role, notifications, sync, version, settingsError, onRetrySettings, onBack, onLanguage, onAppearance, onDesign, onRole, onNotifications, onCompany, onSync, onHelp, onVersion, onSignOut, children }) {
  const { t } = useT();
  const { name, initials } = useShell();
  const state = syncRow(sync, t);
  return (
    <Screen header={<Header title={t('Profile')} subtitle={company} onBack={onBack} />}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar initials={initials} size={64} />
        <View style={{ flex: 1, gap: 2 }} accessible>
          <Txt s="title">{name}</Txt>
          {job ? <Txt s="bodyS" c="ink2">{job}</Txt> : null}
          {place || employee ? <Txt s="bodyS" c="ink3">{[place, employee].filter(Boolean).join(' · ')}</Txt> : null}
        </View>
      </Card>

      {role ? <Card flush style={LIST}><ListRow icon="flask-outline" title={t('Test role')} value={role} onPress={onRole} last /></Card> : null}

      {apps.length > 1 ? (
        <>
          <SectionHead title={t('Your apps')} count={apps.length} />
          <Card flush style={LIST}>
            {apps.map((app, i) => <ListRow key={app.key} icon={app.icon} tone="brand" title={t(app.name)} meta={app.meta} onPress={app.onPress} last={i === apps.length - 1} />)}
          </Card>
        </>
      ) : null}

      {settingsError ? (
        <Banner tone="warn" title={t('Some apps may be missing')} body={t('We couldn’t check which features you have. You see the last known list.')}>
          <Button size="M" kind="secondary" label={t('Try again')} onPress={onRetrySettings} style={{ alignSelf: 'flex-start', marginTop: SPACE.sm }} />
        </Banner>
      ) : null}

      <SectionHead title={t('Settings')} />
      <Card flush style={LIST}>
        <ListRow icon="language-outline" title={t('Language')} value={language} onPress={onLanguage} />
        <ListRow icon="moon-outline" title={t('Appearance')} value={appearance} onPress={onAppearance} />
        <ListRow icon="color-palette-outline" title={t('App design')} value={design} onPress={onDesign} />
        <ListRow icon="notifications-outline" title={t('Notifications')} end={<RowValue label={notifications} />} onPress={onNotifications} last={!company} />
        {company ? <ListRow icon="business-outline" title={t('Company')} meta={company} onPress={onCompany} last /> : null}
      </Card>

      <SectionHead title={t('Sync')} />
      <Card flush style={LIST}>
        <Appear when={state.title} initial={false} rise={4}>
          <ListRow icon={state.icon} tone={state.tone} title={state.title} meta={state.meta} end={state.status ? <Status {...state.status} style={{ alignSelf: 'center' }} /> : null} chevron={false} onPress={onSync} last />
        </Appear>
      </Card>

      <SectionHead title={t('About')} />
      <Card flush style={LIST}>
        {onHelp ? <ListRow icon="help-circle-outline" title={t('Help and support')} onPress={onHelp} /> : null}
        <ListRow icon="information-circle-outline" title={t('App version')} value={version} chevron={false} onPress={onVersion} last />
      </Card>
      <Card flush style={LIST}>
        <ListRow icon="log-out-outline" tone="alert" title={t('Sign out')} meta={t('Punches waiting to send stay on this phone')} chevron={false} onPress={onSignOut} last />
      </Card>
      {children}
    </Screen>
  );
}

/** One choice out of a few, marked "Selected". `options`: [{ value, icon, title, meta }]. */
export function ChoiceSheet({ visible, onClose, title, options, value, onChoose, error }) {
  const { t } = useT();
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.gutter, gap: SPACE.md }}>
        {error ? <Banner tone="alert" title={error} /> : null}
        <Card flush style={[LIST, FLAT]}>
          {options.map((option, i) => {
            const on = option.value === value;
            return <ListRow key={option.value} icon={option.icon} tone={on ? 'brand' : 'neutral'} title={option.title} meta={option.meta} selected={on} chevron={false} end={on ? <Icon name="checkmark" size={20} c="accent" /> : null} onPress={() => onChoose(option.value)} last={i === options.length - 1} />;
          })}
        </Card>
      </ScrollView>
    </Sheet>
  );
}

export const languageOptions = (t) => [
  { value: 'en', icon: 'language-outline', title: 'English', meta: t('English') },
  { value: 'ar', icon: 'language-outline', title: 'العربية', meta: 'Arabic' },
  { value: 'system', icon: 'phone-portrait-outline', title: t('Match phone'), meta: t('Uses your phone’s language') },
];

export const appearanceOptions = (t) => [
  { value: 'light', icon: 'sunny-outline', title: t('Light') },
  { value: 'dark', icon: 'moon-outline', title: t('Dark') },
  { value: 'system', icon: 'phone-portrait-outline', title: t('Match phone'), meta: t('Follows your phone’s setting') },
];

export const designOptions = (t) => [
  { value: 'standard', icon: 'list-outline', title: t('Standard'), meta: t('Lists and details') },
  { value: 'simple', icon: 'grid-outline', title: t('Simple'), meta: t('Big buttons, few words') },
];

/** Label and value lines in a sheet: company details, app version. */
export function InfoSheet({ visible, onClose, title, rows, footer }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title} footer={footer}>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.gutter }}>
        <DetailCard rows={rows} style={FLAT} />
      </ScrollView>
    </Sheet>
  );
}

export function SignOutDialog({ visible, waiting, busy, onStay, onSignOut }) {
  const { t } = useT();
  return (
    <Dialog
      visible={visible}
      icon="log-out-outline"
      title={t('Sign out of Claudion?')}
      body={waiting ? t('{{count}} punches are waiting to send. They stay on this phone and are sent when you sign in again.', { count: waiting }) : t('You need to sign in again to use Claudion on this phone.')}
      cancel={{ label: t('Stay'), onPress: busy ? undefined : onStay }}
      confirm={{ label: t('Sign out'), onPress: onSignOut, loading: busy }}
    />
  );
}
