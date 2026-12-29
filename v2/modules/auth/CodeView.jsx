/* eslint-disable react/prop-types */
import React, { useEffect, useRef } from 'react';
import { View } from 'react-native';
import { isolateBidi } from '../../../localization';
import { useT } from '../../strings';
import { Appear, Banner, Button, Icon, OtpField, Row, Screen, Txt } from '../../ui';
import { AuthTop, Heading } from './parts';

/** Codes are six digits (employee_app auth_core). */
export const CODE_LENGTH = 6;

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Enough of the number to spot a typo, not the whole of it. */
export const maskNumber = (number = '') => number.replace(/(\d\s*)(?:\d\s*){3}((?:\d\s*){3}\d)\s*$/, (_, before, end) => `${before.trim()} *** ${end}`);

/**
 * S5. The last digit submits. The button appears only with a full code that was
 * not accepted or not sent yet, so there is always a way to try again.
 * `noWhatsApp` is set once the phone has said it cannot open WhatsApp.
 */
export default function CodeView({ company, number, sent, value, onChange, fieldError, error, note, busy, seconds, noWhatsApp, onWhatsApp, onChangeNumber, onResend, onSubmit, onPassword, onForgot, onCreate, onBack }) {
  const { t } = useT();
  const typed = useRef(false);
  const full = value.length === CODE_LENGTH;
  const submit = useRef(onSubmit);
  submit.current = onSubmit;

  // After the render, so the caller's state already holds the last digit. Only
  // for a code typed here: coming back to this step must not jump forward again.
  useEffect(() => {
    if (!full || !typed.current) return;
    typed.current = false;
    submit.current();
  }, [full]);

  const shown = isolateBidi(maskNumber(number));
  return (
    <Screen header={<AuthTop onBack={onBack} company={company} />}>
      <View>
        <Heading title={t('Enter the 6-digit code')} body={sent ? t('We sent it by WhatsApp to {{number}}.', { number: shown }) : t('Enter the code for {{number}}.', { number: shown })} />
        {onChangeNumber ? <Button kind="tertiary" size="M" label={t('Change number')} disabled={busy} onPress={onChangeNumber} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} /> : null}
      </View>
      {error ? <Banner tone="alert" body={error} /> : null}
      <OtpField value={value} onChange={(code) => { typed.current = true; onChange(code); }} length={CODE_LENGTH} error={fieldError} label={t('Enter the 6-digit code')} autoFocus />
      {note ? <Txt s="bodyS" c="ink3">{note}</Txt> : null}
      {sent && onWhatsApp && !noWhatsApp ? <Button kind="secondary" label={t('Open WhatsApp')} disabled={busy} onPress={onWhatsApp} /> : null}
      {noWhatsApp ? <Txt s="bodyS" c="ink2" accessibilityRole="alert">{t('WhatsApp did not open. Open it yourself and look for the message with your code.')}</Txt> : null}
      {seconds > 0 ? (
        <Row style={{ minHeight: 44 }}>
          <Icon name="time-outline" size={18} c="ink3" />
          <Txt s="bodyS" c="ink2">{t('Resend code in {{time}}', { time: clock(seconds) })}</Txt>
        </Row>
      ) : <Appear style={{ alignSelf: 'flex-start' }}><Button kind="tertiary" size="M" label={t('Resend code')} disabled={busy} onPress={onResend} style={{ paddingHorizontal: 0 }} /></Appear>}
      {full || busy ? <Appear><Button label={t('Continue')} icon="arrow-forward" loading={busy} onPress={onSubmit} /></Appear> : null}
      {onPassword ? <Button kind="tertiary" size="M" label={t('Use a password instead')} disabled={busy} onPress={onPassword} /> : null}
      {onCreate ? <Button kind="tertiary" size="M" label={t('Create a password')} disabled={busy} onPress={onCreate} /> : null}
      {onForgot ? <Button kind="tertiary" size="M" label={t('Forgot password?')} disabled={busy} onPress={onForgot} /> : null}
    </Screen>
  );
}
