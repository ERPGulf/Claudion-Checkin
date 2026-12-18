/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Card, ListRow, Tile, Txt } from '../../ui';

// The left-to-right mark keeps the sign in front of the digits in Arabic.
export const signed = (n) => `\u200E${n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0'}`;

/** Code in the Latin face, kept left to right. */
export const Code = ({ children, c = 'ink3' }) => <Txt s="mono" c={c} ltr>{children}</Txt>;

export const where = (stock, t) => t('{{warehouse}} · shelf {{shelf}}', { warehouse: stock.warehouse.name, shelf: stock.shelf });
export const place = (stock) => `${stock.warehouse.name}, ${stock.warehouse.place}`;

/** "10:42" for today, "Sun 13 Dec, 09:15" for earlier days. */
export function when(date, language, now = new Date()) {
  return date.toDateString() === now.toDateString() ? formatClock(date) : `${formatDay(date, language, { weekday: true })}, ${formatClock(date)}`;
}

/** The item being counted. */
export function ItemCard({ item }) {
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, padding: SPACE.lg }}>
      <Tile icon="cube-outline" size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt s="headline">{item.name}</Txt>
        <Code>{item.code}</Code>
      </View>
    </Card>
  );
}

/** Rows of counts: `entries` already carry their item. */
export function EntryRows({ entries, onOpen, meta, value, end }) {
  const { language } = useT();
  const { c } = useTheme();
  return (
    <Card flush>
      {entries.map((entry, i) => (
        <ListRow
          key={entry.id}
          icon="cube-outline"
          title={entry.item.name}
          meta={meta ? meta(entry, language) : `${entry.shelf} · ${when(entry.at, language)}`}
          value={value ? value(entry) : entry.qty}
          end={end ? end(entry, c) : undefined}
          last={i === entries.length - 1}
          onPress={() => onOpen(entry)}
        />
      ))}
    </Card>
  );
}

/** Counts with their item attached; a count whose item is unknown is left out. */
export const withItems = (stock, entries) => entries.map((entry) => ({ ...entry, item: stock.items.find((item) => item.code === entry.code) })).filter((entry) => entry.item);
