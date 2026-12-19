/* eslint-disable react/prop-types */
import React from 'react';
import { Image, View } from 'react-native';
import darkWordmark from '../../../assets/claudion-wordmark-dark.png';
import lightWordmark from '../../../assets/claudion-wordmark-light.png';
import { isolateBidi } from '../../../localization';
import { useT } from '../../strings';
import { SIZE, SPACE, useTheme } from '../../theme';
import { Appear, Card, Icon, IconButton, Txt } from '../../ui';

/** Both files are 3081 × 763. */
export function Logo({ width = 146 }) {
  const { isDark } = useTheme();
  return <Image source={isDark ? darkWordmark : lightWordmark} resizeMode="contain" accessible accessibilityRole="image" accessibilityLabel="Claudion" style={{ width, height: (width * 763) / 3081 }} />;
}

/** Top row of every sign-in screen: back, then the company or the logo. */
export function AuthTop({ onBack, company, logo, end }) {
  const { t } = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: SIZE.touch, marginTop: SPACE.sm, marginHorizontal: SPACE.gutter, marginBottom: logo ? 36 : SPACE.xl }}>
      {onBack ? <IconButton icon="chevron-back" label={t('Go back')} onPress={onBack} /> : null}
      {logo ? <Logo /> : null}
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
        {company ? (
          <>
            <Icon name="business-outline" size={18} c="ink3" />
            <Txt s="label" c="ink2" numberOfLines={1} style={{ flexShrink: 1 }}>{isolateBidi(company)}</Txt>
          </>
        ) : null}
      </View>
      {end}
    </View>
  );
}

export function Heading({ title, body }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt s="titleL" accessibilityRole="header">{title}</Txt>
      {body ? <Txt c="ink2">{body}</Txt> : null}
    </View>
  );
}

export function OrLine() {
  const { c } = useTheme();
  const { t } = useT();
  const line = <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
      {line}
      <Txt s="bodyS" c="ink3">{t('or')}</Txt>
      {line}
    </View>
  );
}

/** What is done and what is still open. `items`: [{ label, done }]. */
export function Checklist({ items }) {
  return (
    <Card flush style={{ paddingVertical: 4 }}>
      {items.map(({ label, done }) => (
        <View key={label} accessible accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md }}>
          <Appear key={done ? 'done' : 'open'} rise={0} scale={0.88}><Icon name={done ? 'checkmark-circle' : 'hourglass-outline'} size={20} c={done ? 'ok' : 'ink3'} /></Appear>
          <Txt s={done ? 'bodyM' : 'body'} c={done ? 'ink' : 'ink2'} style={{ flex: 1 }}>{label}</Txt>
        </View>
      ))}
    </Card>
  );
}
