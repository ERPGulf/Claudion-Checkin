/* eslint-disable react/prop-types */
import React, { useRef, useState } from 'react';
import { useT } from '../../strings';
import { Banner, Button, Screen, TextField } from '../../ui';
import { AuthTop, Checklist, Heading } from './parts';

/**
 * S7. Create, reset or first-time password. The list shows the rules the app
 * checks. Draft errors wait until the field is left, so the first letter is not
 * met with red.
 */
export default function NewPasswordView({ company, title, body, value, onChange, valueError, confirm, onConfirm, confirmError, error, busy, canSubmit = true, onSubmit, onSkip, onBack }) {
  const { t } = useT();
  const confirmRef = useRef(null);
  const [left, setLeft] = useState(false);
  const [leftConfirm, setLeftConfirm] = useState(false);
  const field = { disabled: busy, secure: true, autoCapitalize: 'none', autoCorrect: false, autoComplete: 'new-password', textContentType: 'newPassword' };
  return (
    <Screen header={<AuthTop onBack={onBack} company={company} />}>
      <Heading title={title} body={body} />
      {error ? <Banner tone="alert" body={error} /> : null}
      <TextField {...field} label={t('New password')} value={value} onChangeText={onChange} error={left || !value ? valueError : undefined} onBlur={() => setLeft(true)} autoFocus={!onSkip} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => confirmRef.current?.focus()} />
      <TextField {...field} label={t('Type it again')} inputRef={confirmRef} value={confirm} onChangeText={onConfirm} error={leftConfirm || !confirm || confirm.length >= value.length ? confirmError : undefined} onBlur={() => setLeftConfirm(true)} returnKeyType="go" onSubmitEditing={() => { if (canSubmit) onSubmit(); }} />
      <Checklist items={[{ label: t('At least 8 characters'), done: value.length >= 8 }, { label: t('Both passwords match'), done: !!value && value === confirm }]} />
      <Button label={t('Save and continue')} icon="arrow-forward" loading={busy} disabled={!canSubmit} onPress={onSubmit} />
      {onSkip ? <Button kind="secondary" label={t('Skip for now')} disabled={busy} onPress={onSkip} /> : null}
    </Screen>
  );
}
