/* eslint-disable react/prop-types */
import React from 'react';
import { SPACE } from '../../theme';
import { useT } from '../../strings';
import { Button, Card, Header, ListRow, Screen, Tile, Txt } from '../../ui';

/**
 * Shown once before the phone asks for location. `onNotNow` is left out on iOS:
 * Apple does not allow a way past an explanation without its own prompt.
 */
export default function LocationIntro({ onContinue, onNotNow, tabbed }) {
  const { t } = useT();
  return (
    <Screen
      tabbed={tabbed}
      header={<Header title={t('Allow location to check in')} onBack={onNotNow} />}
      footer={(
        <>
          <Button icon="arrow-forward" label={t('Continue')} onPress={onContinue} />
          {onNotNow ? <Button kind="tertiary" size="M" label={t('Not now')} onPress={onNotNow} /> : null}
        </>
      )}
    >
      <Tile icon="location-outline" size={64} iconSize={34} />
      <Txt c="ink2">{t('Claudion checks that you’re at your work site when you check in or out. It doesn’t track you at other times.')}</Txt>
      <Card flush style={{ paddingVertical: SPACE.xs }}>
        <ListRow icon="locate-outline" tone="brand" title={t('Used when you check in or out')} meta={t('Your place is sent with the punch')} />
        <ListRow icon="settings-outline" tone="brand" title={t('You stay in control')} meta={t('Change this at any time in Settings')} last />
      </Card>
    </Screen>
  );
}
