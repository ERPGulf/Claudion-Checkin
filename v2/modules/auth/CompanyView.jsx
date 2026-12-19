/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import PressableScale from '../../../components/common/PressableScale';
import { useT } from '../../strings';
import { SIZE, SPACE } from '../../theme';
import { Button, Icon, Screen, TextField, Txt } from '../../ui';
import { AuthTop, Heading, OrLine } from './parts';

/** The other language, in its own script, so people can find it. */
function LanguageLink({ onPress }) {
  const { t, language } = useT();
  return (
    <PressableScale onPress={onPress} accessibilityLabel={t(language === 'ar' ? 'Switch to English' : 'Switch to Arabic')} style={{ minHeight: SIZE.touch, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingHorizontal: SPACE.lg }}>
      <Txt s="button" c="accent">{language === 'ar' ? 'English' : 'عربي'}</Txt>
      <Icon name="language-outline" size={18} c="accent" />
    </PressableScale>
  );
}

/**
 * S1, and S2 when `error` is set. `onContinue` is absent on builds that cannot
 * do mobile sign-in; the QR code is then the only way in.
 */
export default function CompanyView({ value, onChange, error, busy, onContinue, onScan, onBack, onLanguage }) {
  const { t } = useT();
  const [tried, setTried] = useState(false);
  const empty = !value.trim();
  const submit = () => { if (empty) setTried(true); else onContinue(); };
  return (
    <Screen header={<AuthTop logo onBack={onBack} end={<LanguageLink onPress={onLanguage} />} />}>
      <Heading title={t('Sign in to your company')} body={onContinue ? t('Enter the company code or server address your employer gave you, or scan the company QR code.') : t('Scan the QR code your company gave you.')} />
      {onContinue ? (
        <>
          <TextField
            label={t('Company code or server address')}
            value={value}
            onChangeText={onChange}
            error={tried && empty ? t('Enter your company code or server address.') : error}
            disabled={busy}
            ltr
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="next"
            onSubmitEditing={submit}
          />
          <Button label={t('Continue')} icon="arrow-forward" loading={busy} onPress={submit} />
          <OrLine />
        </>
      ) : null}
      <Button kind={onContinue ? 'secondary' : 'primary'} label={t('Scan company QR code')} icon={onContinue ? undefined : 'qr-code-outline'} disabled={busy} onPress={onScan} />
      <Txt s="bodyS" c="ink3">{t('No code? Ask your HR or IT team for your company code or QR.')}</Txt>
    </Screen>
  );
}
