/* eslint-disable react/prop-types */
import React from 'react';
import { isolateBidi } from '../../../localization';
import { useT } from '../../strings';
import { Banner, Button, Screen, TextField, Txt } from '../../ui';
import { AuthTop, Heading } from './parts';

/**
 * S4. The button says Continue: the server decides after this step whether the
 * account signs in with a code or a password.
 */
export default function NumberView({ company, value, onChange, fieldError, error, busy, onSubmit, onPassword, onBack, canFixCompany, onChangeCompany }) {
  const { t } = useT();
  return (
    <Screen header={<AuthTop onBack={onBack} company={company} />}>
      <Heading title={t('What’s your mobile number?')} body={t('Use the number registered with {{company}}.', { company: isolateBidi((company || '').replace(/\.$/, '')) })} />
      {error ? <Banner tone="alert" body={error} /> : null}
      <TextField
        label={t('Mobile number')}
        value={value}
        onChangeText={onChange}
        error={fieldError}
        disabled={busy}
        ltr
        autoFocus
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <Button label={t('Continue')} icon="arrow-forward" loading={busy} onPress={onSubmit} />
      {onPassword ? <Button kind="tertiary" size="M" label={t('Sign in with a password instead')} disabled={busy} onPress={onPassword} /> : null}
      {canFixCompany ? <Txt s="bodyS" c="ink3">{t('Wrong company? Go back and enter another code.')}</Txt> : null}
      {onChangeCompany ? <Button kind="tertiary" size="M" label={t('Use another company')} disabled={busy} onPress={onChangeCompany} /> : null}
    </Screen>
  );
}
