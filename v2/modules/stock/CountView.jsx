/* eslint-disable react/prop-types */
import React from 'react';
import { formatDay } from '../../format';
import { useT } from '../../strings';
import { Banner, Button, Field, Header, Quantity, Screen, Txt } from '../../ui';
import { ItemCard } from './parts';

/**
 * K2, K4 and K11. `last` is the previous count { qty, at }; `correcting` is K11.
 * Zero is a count: it asks for a second look and never blocks.
 */
export default function CountView({ item, subtitle, qty, onQty, last, correcting, offline, saving, onSave, onBack }) {
  const { t, language } = useT();
  const empty = qty === '';
  const zero = !empty && Number(qty) === 0;
  const title = correcting ? t('Correct an entry') : t('Count');
  const label = correcting ? t('Save correction') : zero ? t('Save zero') : t('Save count');
  return (
    <Screen
      header={<Header title={title} subtitle={subtitle} onBack={onBack} />}
      footer={<Button label={label} icon="checkmark" disabled={empty || offline} loading={saving} onPress={onSave} />}
    >
      <ItemCard item={item} />
      <Field label={t('How many are on this shelf?')}>
        <Quantity value={qty} unit={item.unit} onChange={onQty} label={t('How many are on this shelf?')} />
      </Field>
      {offline ? <Banner tone="offline" title={t('You’re offline')} body={t('Counting needs a connection, so two people don’t overwrite each other.')} /> : null}
      {correcting ? <Txt s="bodyS" c="ink3">{t('You entered {{n}}. Saving replaces it.', { n: last.qty })}</Txt>
        : zero && last ? <Banner tone="warn" title={t('You’re saying the shelf is empty')} body={t('Last count was {{n}}. Save only if you checked and found none.', { n: last.qty })} />
          : last ? <Banner tone="info" title={t('Last count was {{n}}', { n: last.qty })} body={t('Counted by you on {{day}}. Enter the total, not the difference.', { day: formatDay(last.at, language, { weekday: true }) })} /> : null}
    </Screen>
  );
}
