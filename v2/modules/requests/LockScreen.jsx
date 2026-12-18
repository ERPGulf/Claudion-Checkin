/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Tile, Txt } from '../../ui';

/**
 * C3: what the notifications of automatic attendance should say. A picture for
 * the gallery only. The phone draws the real ones; their texts are raised in
 * services/offline/AttendanceBackgroundSync and the two bootstraps.
 * `items`: [{ icon, title, body, time }].
 */
export default function LockScreen({ day, clock, items }) {
  const { c } = useTheme();
  const { direction } = useT();
  return (
    <View style={{ flex: 1, direction, backgroundColor: c.brand, paddingHorizontal: SPACE.gutter, paddingTop: 100, gap: SPACE.md }}>
      <View style={{ alignItems: 'center', paddingBottom: 36 }}>
        <Txt c="onDark2" align="center">{day}</Txt>
        <Txt s="clock" c="onDark" align="center" ltr style={{ fontSize: 80, lineHeight: 88 }}>{clock}</Txt>
      </View>
      {items.map((item) => (
        <View key={item.title} accessible style={{ flexDirection: 'row', gap: SPACE.md, padding: 14, borderRadius: 20, backgroundColor: c.surface }}>
          <Tile icon={item.icon} size={36} iconSize={20} bg="brand" fg="onDark" />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', gap: SPACE.sm, alignItems: 'center' }}>
              <Txt s="headline" style={{ flex: 1 }}>{item.title}</Txt>
              <Txt s="caption" c="ink3">{item.time}</Txt>
            </View>
            <Txt s="bodyS" c="ink2">{item.body}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
}
