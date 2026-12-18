/* eslint-disable react/prop-types */
import React from 'react';
import { useT } from '../../strings';
import { Button, Card, Header, ListRow, Screen, SearchField, SectionHead, SelectField, TextField } from '../../ui';
import { place } from './parts';

/** K6. `error` is our own sentence. */
export function TypeView({ subtitle, code, onCode, error, onFind, onBack }) {
  const { t } = useT();
  return (
    <Screen
      header={<Header title={t('Type the barcode')} subtitle={subtitle} onBack={onBack} />}
      footer={<Button icon="search-outline" label={t('Find item')} disabled={!code.trim()} onPress={onFind} />}
    >
      <TextField label={t('Barcode')} hint={t('The number printed under the lines')} error={error} value={code} onChangeText={onCode} ltr autoFocus autoCapitalize="characters" autoCorrect={false} returnKeyType="search" onSubmitEditing={onFind} />
    </Screen>
  );
}

/** K7. */
export function ShelfView({ stock, query, onQuery, onPick, onScan, onBack }) {
  const { t } = useT();
  const shown = stock.shelves.filter((shelf) => shelf.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Screen header={<Header title={t('Where are you counting?')} onBack={onBack} />}>
      <SelectField label={t('Warehouse')} value={place(stock)} />
      <Button icon="scan-outline" label={t('Scan the shelf label')} onPress={onScan} />
      <SectionHead title={t('Or pick a shelf')} />
      <SearchField placeholder={t('Search shelves')} value={query} onChangeText={onQuery} />
      <Card flush>
        {shown.map((shelf, i) => (
          <ListRow
            key={shelf.name}
            icon="file-tray-outline"
            tone={shelf.name === stock.shelf ? 'brand' : 'neutral'}
            title={shelf.name}
            meta={[shelf.items ? t('{{count}} items', { count: shelf.items }) : t('Empty'), shelf.lastUsed ? t('last used') : null].filter(Boolean).join(' · ')}
            last={i === shown.length - 1}
            onPress={() => onPick(shelf)}
          />
        ))}
      </Card>
    </Screen>
  );
}
