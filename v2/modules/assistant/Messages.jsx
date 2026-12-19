/* eslint-disable react/prop-types */
import React, { useRef } from 'react';
import { Animated, ScrollView, View } from 'react-native';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Appear, Card, Icon, IconButton, ListRow, SectionHead, Tile, Txt, usePulse } from '../../ui';

export function answered(date, t, language) {
  return t('Answered {{when}}', { when: `${formatDay(date, language)}${language === 'ar' ? '،' : ','} ${formatClock(date)}` });
}

/** Suggested questions, as rows. */
export function Suggestions({ items, onPick }) {
  const { t } = useT();
  return (
    <Card flush>
      {items.map((item, i) => <ListRow key={item.text} icon={item.icon} tone="brand" title={t(item.text)} last={i === items.length - 1} onPress={() => onPick(t(item.text))} />)}
    </Card>
  );
}

function Table({ columns, rows }) {
  const { c } = useTheme();
  const { isRTL } = useT();
  const cell = (column, i) => ({ width: i === 0 ? undefined : 96, flex: i === 0 ? 1 : undefined, minWidth: i === 0 ? 150 : undefined, paddingHorizontal: SPACE.sm, textAlign: column.end ? (isRTL ? 'left' : 'right') : undefined });
  // Wider than the card: it scrolls sideways inside, so the card keeps its width.
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: '100%' }}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', paddingVertical: SPACE.md, paddingHorizontal: SPACE.sm, backgroundColor: c.sunken, borderTopStartRadius: RADIUS.card, borderTopEndRadius: RADIUS.card }}>
          {columns.map((column, i) => <Txt key={column.key} s="caption" c="ink2" style={cell(column, i)}>{column.label}</Txt>)}
        </View>
        {rows.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row', paddingVertical: 14, paddingHorizontal: SPACE.sm, borderTopWidth: r ? 1 : 0, borderTopColor: c.line }}>
            {columns.map((column, i) => <Txt key={column.key} s="bodyS" style={cell(column, i)}>{row[column.key]}</Txt>)}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function Rating({ message, onUp, onDown }) {
  const { t } = useT();
  // Feedback given before this answer was on screen shows at once; given now, the thanks eases in where the buttons were.
  const rated = useRef(!!message.feedback).current;
  if (message.feedback) {
    const thanks = <Txt s="bodyS" c="ink3" accessibilityLiveRegion="polite">{t('Thanks, we got your feedback.')}</Txt>;
    return rated ? thanks : <Appear>{thanks}</Appear>;
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
      <Txt s="bodyS" c="ink3" style={{ flex: 1 }}>{t('Was this right?')}</Txt>
      <IconButton kind="plain" icon="thumbs-up-outline" label={t('Yes, this was right')} onPress={onUp} />
      <IconButton kind="plain" icon="thumbs-down-outline" label={t('No, this was wrong')} onPress={onDown} />
    </View>
  );
}

/** The thinking card's hourglass pulses while the answer is on its way, so a long wait does not look stuck. Still under reduced motion. */
function Hourglass() {
  const pulse = usePulse(0.35);
  return <Animated.View style={{ opacity: pulse }}><Icon name="hourglass-outline" size={22} /></Animated.View>;
}

/** One message of the chat. Answers from the assistant are text from the server, shown as it is. */
export function Message({ message, onAsk, onUp, onDown }) {
  const { t, language } = useT();
  const { c } = useTheme();
  if (message.role === 'user') {
    return (
      <View style={{ alignSelf: 'flex-end', maxWidth: '88%', paddingHorizontal: SPACE.lg, paddingVertical: 14, borderRadius: RADIUS.card, backgroundColor: c.brand }}>
        <Txt c="onDark">{message.text}</Txt>
      </View>
    );
  }
  if (message.kind === 'text') {
    return (
      <View style={{ flexDirection: 'row', gap: SPACE.md, alignItems: 'flex-start' }}>
        <Tile icon="sparkles-outline" size={32} iconSize={18} />
        <Txt style={{ flex: 1 }}>{message.text}</Txt>
      </View>
    );
  }
  if (message.kind === 'thinking') {
    return (
      <Card style={{ gap: SPACE.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }} accessibilityLiveRegion="polite">
          <Hourglass />
          <Txt s="bodyM" c="ink2">{t('Looking for the answer…')}</Txt>
        </View>
        <Txt s="bodyS" c="ink2">{t('This can take up to a minute. Keep Claudion open.')}</Txt>
      </Card>
    );
  }
  if (message.kind === 'failed') {
    return (
      <View style={{ gap: SPACE.lg }}>
        <Card style={{ flexDirection: 'row', gap: SPACE.md }}>
          <Tile icon="help-circle-outline" tone="warn" size={36} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt s="headline">{t('I couldn’t answer that')}</Txt>
            <Txt s="bodyS" c="ink2">{t('Try naming what you mean, for example a customer, an item or a month.')}</Txt>
          </View>
        </Card>
        <SectionHead title={t('Try asking')} />
        <Suggestions items={message.suggestions} onPick={onAsk} />
      </View>
    );
  }
  const stamp = message.at ? <Txt s="bodyS" c="ink2">{answered(message.at, t, language)}</Txt> : null;
  const rating = message.rateable ? <Rating message={message} onUp={onUp} onDown={onDown} /> : null;
  if (message.kind === 'number') {
    return (
      <View style={{ gap: SPACE.sm }}>
        <Card style={{ gap: SPACE.sm }}>
          <Txt s="label" c="ink2">{message.label}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: SPACE.sm, flexWrap: 'wrap' }}>
            <Txt s="display" ltr>{message.value}</Txt>
            {message.unit ? <Txt s="bodyM" c="ink2">{message.unit}</Txt> : null}
          </View>
          {stamp}
        </Card>
        {rating}
      </View>
    );
  }
  if (message.kind === 'table') {
    return (
      <View style={{ gap: SPACE.md }}>
        <Card flush><Table columns={message.columns} rows={message.rows} /></Card>
        {stamp ? <View>{stamp}</View> : null}
        {rating}
      </View>
    );
  }
  return null;
}
