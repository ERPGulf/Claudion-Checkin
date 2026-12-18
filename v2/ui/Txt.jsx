/* eslint-disable react/prop-types */
import React from 'react';
import LocalizedText from '../../localization/LocalizedText';
import { useT } from '../strings';
import { textStyle, useTheme } from '../theme';
import { LATIN_ONLY } from '../theme/type';

const FIXED_SCALE = { clock: 1.15, display: 1.3, code: 1.2, numL: 1.4 };

/**
 * Every piece of text in 2.0. `s` is a text style, `c` a theme colour.
 * `ltr` keeps codes, clocks and ids left to right inside Arabic.
 */
export default function Txt({ s = 'body', c: colour = 'ink', ltr, align, style, children, ...rest }) {
  const { c } = useTheme();
  const { isRTL } = useT();
  return (
    <LocalizedText
      maxFontSizeMultiplier={FIXED_SCALE[s] || 2}
      latin={LATIN_ONLY.has(s)}
      {...rest}
      style={[
        textStyle(s, isRTL),
        { color: c[colour] || colour },
        align ? { textAlign: align } : null,
        ltr ? { writingDirection: 'ltr' } : null,
        style,
      ]}
    >
      {children}
    </LocalizedText>
  );
}
