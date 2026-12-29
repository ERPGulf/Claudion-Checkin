/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { isolateBidi } from '../../../localization';
import { getInitials } from '../../../utils/textDirection';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Avatar, Banner, Button, Screen, TextField, Txt } from '../../ui';
import { AuthTop, Heading } from './parts';

/**
 * S6. `name` is known after a QR scan; a mobile sign-in knows only the number
 * until the server answers. `returning`: this person has signed in on this phone.
 */
export default function PasswordView({ company, name, returning, code, number, value, onChange, onBlur, fieldError, error, busy, canSubmit = true, submitLabel, autoFocus, onSubmit, onCode, onForgot, onCreate, onOther, onBack }) {
  const { t } = useT();
  const first = name?.trim().split(/\s+/)[0];
  return (
    <Screen header={<AuthTop onBack={onBack} company={company} />}>
      {first ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar size={64} initials={getInitials(name)} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt s="title" accessibilityRole="header">{t(returning ? 'Welcome back, {{name}}' : 'Hello, {{name}}', { name: first })}</Txt>
            <Txt s="bodyS" c="ink3">{[name, code].filter(Boolean).map(isolateBidi).join(' · ')}</Txt>
          </View>
        </View>
      ) : <Heading title={t('Enter your password')} body={number ? t('For the account with {{number}}.', { number: isolateBidi(number) }) : undefined} />}
      {error ? <Banner tone="alert" body={error} /> : null}
      <TextField
        label={t('Password')}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        error={fieldError}
        disabled={busy}
        secure
        autoFocus={autoFocus}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <Button label={submitLabel || t('Sign in')} icon="arrow-forward" loading={busy} disabled={!canSubmit} onPress={onSubmit} />
      {onCode ? <Button kind="secondary" label={t('Get a one-time code instead')} disabled={busy} onPress={onCode} /> : null}
      {onForgot ? <Button kind="tertiary" size="M" label={t('Forgot password?')} disabled={busy} onPress={onForgot} /> : null}
      {onCreate ? <Button kind="tertiary" size="M" label={t('Create a password')} disabled={busy} onPress={onCreate} /> : null}
      {onOther ? <Button kind="tertiary" size="M" label={first ? t('Not {{name}}? Use another account', { name: first }) : t('Use another account')} disabled={busy} onPress={onOther} /> : null}
    </Screen>
  );
}
