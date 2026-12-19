/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import PressableScale from '../../components/common/PressableScale';
import { RADIUS, SIZE, SPACE, shadow, useTheme } from '../theme';
import Icon, { Glyph, Tile } from './Icon';
import { LinkButton } from './buttons';
import { Count } from './status';
import { Appear } from './motion';
import Txt from './Txt';

/** White card. `flush` removes the padding for lists of rows. `teal` is the live instrument card. */
export function Card({ children, flush, teal, style }) {
  const { c } = useTheme();
  return (
    <View style={[{ borderRadius: teal ? RADIUS.hero : RADIUS.card, backgroundColor: c[teal ? 'brand' : 'surface'], borderWidth: teal ? 0 : 1, borderColor: c.line, padding: flush ? 0 : teal ? SPACE.gutter : SPACE.lg, ...(flush ? { paddingVertical: 4 } : null) }, shadow(c, 'raised'), style]}>
      {children}
    </View>
  );
}

/**
 * Heading above a group: title, optional count, optional link. It sits 8 pt further from
 * the section above and 4 pt closer to its own content than the gap of its parent, so a
 * heading reads as part of what follows it.
 */
export function SectionHead({ title, count, action, onAction, style }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: 24, marginTop: SPACE.sm, marginBottom: -SPACE.xs }, style]}>
      <Txt s="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</Txt>
      {count != null ? <Count value={count} /> : null}
      <View style={{ flex: 1 }} />
      {action ? <LinkButton label={action} icon="chevron-forward" onPress={onAction} style={{ marginVertical: -10 }} /> : null}
    </View>
  );
}

/** Top of a module card on Home. Opens the module. `onTeal` on the teal attendance card. */
export function CardHead({ icon, title, subtitle, onPress, tone = 'brand', onTeal }) {
  return (
    <PressableScale disabled={!onPress} onPress={onPress} accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: SIZE.touch }}>
      <Glyph icon={icon} tone={onTeal ? 'onTeal' : tone} size={22} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt s="headline" c={onTeal ? 'onDark' : 'ink'}>{title}</Txt>
        {subtitle ? <Appear when={subtitle} initial={false} rise={0}><Txt s="bodyS" c={onTeal ? 'onDark2' : 'ink3'}>{subtitle}</Txt></Appear> : null}
      </View>
      {onPress ? <Icon name="chevron-forward" size={20} c={onTeal ? 'onDark2' : 'ink3'} /> : null}
    </PressableScale>
  );
}

/**
 * Row in a `Card flush`. `end` replaces the value and chevron (a Status, a
 * switch). `chevron={false}` hides the arrow. `last` hides the divider.
 */
export function ListRow({ icon, tone = 'neutral', leading, title, meta, metaTone = 'ink3', value, end, chevron, onPress, last, titleTone = 'ink', selected, style }) {
  const { c } = useTheme();
  const arrow = chevron ?? !!onPress;
  const Wrap = onPress ? PressableScale : View;
  // A Status at the end gives its `label`; plain text at the end gives its words.
  const spoken = end?.props?.label ?? end?.props?.children;
  const wrapProps = onPress ? { onPress, scaleTo: 0.99, accessibilityLabel: [title, meta, value, spoken].filter((part) => typeof part === 'string').join(', '), accessibilityState: selected == null ? undefined : { selected } } : null;
  const inset = leading ? 64 : icon ? SPACE.lg + 24 + SPACE.md : SPACE.lg;
  return (
    <View style={style}>
      <Wrap {...wrapProps} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 60, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md }}>
        {leading || (icon ? <Glyph icon={icon} tone={tone} /> : null)}
        <View style={{ flex: 1, gap: 2 }}>
          {typeof title === 'string' ? <Txt s="bodyM" c={titleTone}>{title}</Txt> : title}
          {meta ? (typeof meta === 'string' ? <Txt s="bodyS" c={metaTone}>{meta}</Txt> : meta) : null}
        </View>
        {value != null && value !== '' ? <Txt c="ink2" style={{ flexShrink: 1 }}>{value}</Txt> : null}
        {end}
        {arrow ? <Icon name="chevron-forward" size={16} c="ink3" /> : null}
      </Wrap>
      {last ? null : <View style={{ height: 1, marginStart: inset, marginEnd: leading || icon ? 0 : SPACE.lg, backgroundColor: c.line }} />}
    </View>
  );
}

/** Label and value lines, as in request and account details. `rows`: [label, value | node]. */
export function DetailCard({ rows, style }) {
  const { c } = useTheme();
  const shown = rows.filter(Boolean);
  return (
    <Card flush style={[{ paddingHorizontal: SPACE.lg }, style]}>
      {shown.map(([label, value], i) => (
        <View key={label} accessible style={{ flexDirection: 'row', gap: SPACE.lg, paddingVertical: 14, borderBottomWidth: i === shown.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
          <Txt s="bodyS" c="ink3" style={{ width: '32%' }}>{label}</Txt>
          <View style={{ flex: 1 }}>{typeof value === 'string' || typeof value === 'number' ? <Txt s="bodyM">{value}</Txt> : value}</View>
        </View>
      ))}
    </Card>
  );
}

export function Stat({ label, value, unit, tone = 'ink' }) {
  return (
    <View style={{ flex: 1, gap: 4 }} accessible>
      <Txt s="caption" c="ink2">{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, flexWrap: 'wrap' }}>
        <Txt s="numM" c={tone}>{value}</Txt>
        {unit ? <Txt s="bodyS" c="ink3">{unit}</Txt> : null}
      </View>
    </View>
  );
}

/** Steps of a request: [{ icon, tone, title, meta, time }]. */
export function Steps({ items }) {
  const { c } = useTheme();
  return (
    <View>
      {items.map((item, i) => (
        <View key={`${item.title}-${i}`} accessible style={{ flexDirection: 'row', gap: SPACE.md }}>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <Tile icon={item.icon} tone={item.tone || 'neutral'} size={32} iconSize={18} />
            {i < items.length - 1 ? <View style={{ flex: 1, width: 2, minHeight: 14, borderRadius: 2, backgroundColor: c.line, marginBottom: 4 }} /> : null}
          </View>
          <View style={{ flex: 1, paddingTop: 5, paddingBottom: SPACE.lg, gap: 2 }}>
            <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
              <Txt s="bodyM" style={{ flex: 1 }}>{item.title}</Txt>
              {item.time ? <Txt s="caption" c="ink3">{item.time}</Txt> : null}
            </View>
            {item.meta ? <Txt s="bodyS" c="ink3">{item.meta}</Txt> : null}
          </View>
        </View>
      ))}
    </View>
  );
}
