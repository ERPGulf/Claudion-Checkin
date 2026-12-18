/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { RADIUS, SPACE, shadow, useTheme } from '../../theme';
import { Txt } from '../../ui';

/** Floating message over any screen. `brand` is the dark one, as a toast. */
export default function Notice({ brand, bg = 'brand', leading, title, body, end }) {
  const { c } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 64, paddingHorizontal: 14, paddingVertical: SPACE.md, borderRadius: RADIUS.toast, backgroundColor: c[bg], borderWidth: brand ? 0 : 1, borderColor: c.line }, shadow(c, 'overlay')]}>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt s="label" c={brand ? 'onDark' : 'ink'}>{title}</Txt>
        {body ? <Txt s="bodyS" c={brand ? 'onDark2' : 'ink2'}>{body}</Txt> : null}
      </View>
      {end}
    </View>
  );
}
