/* eslint-disable react/prop-types */
import React, { useRef } from 'react';
import { Animated, View } from 'react-native';
import { differenceInCalendarDays } from 'date-fns';
import PressableScale from '../../../components/common/PressableScale';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { formatClock, formatDay, toDate } from '../../format';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Button, Card, Glyph, HoldButton, Icon, Row, Status, Txt, useEnter } from '../../ui';
import { TODAY } from './sample';

const DOTS = 24;
const PERIOD = 30;

const dot = (i) => {
  const angle = (i / DOTS) * 2 * Math.PI;
  return { position: 'absolute', start: 22 + 21 * Math.sin(angle), top: 22 - 21 * Math.cos(angle), width: 4, height: 4, borderRadius: 2 };
};

/**
 * Time left of a code as a ring of dots; the number is in the middle. The dot that runs out
 * fades rather than snapping, so the ring runs down; under reduced motion it steps.
 */
// ponytail: dots, not an arc: react-native-svg is not installed. Replace when it is.
function Ring({ left }) {
  const { c } = useTheme();
  const { t } = useT();
  const reduced = useReducedMotion();
  const lit = Math.ceil((left / PERIOD) * DOTS);
  const out = useEnter(lit, 220, false);
  return (
    <View accessible accessibilityLabel={t('{{count}} s left', { count: left })} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: DOTS }, (_, i) => <View key={i} style={[dot(i), { backgroundColor: i < lit ? c.accentBright : c.brandLine }]} />)}
      {!reduced ? <Animated.View style={[dot(lit % DOTS), { backgroundColor: c.accentBright, opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]} /> : null}
      <Txt s="label" c="onDark" ltr>{left}</Txt>
    </View>
  );
}

/**
 * One digit of a code. When it changes (every 30 s) the old digit rises out as the new one
 * rises in, like the wheel of a combination lock, so the new code shows which digits moved.
 * Not on first show; under reduced motion it only crossfades. The old digit stays mounted,
 * hidden, so the native animation never reaches a removed view. Monospaced, so the two align.
 */
function Digit({ digit, s, c: colour, rise }) {
  const reduced = useReducedMotion();
  const seen = useRef({ now: digit, before: digit });
  if (seen.current.now !== digit) seen.current = { now: digit, before: seen.current.now };
  const value = useEnter(digit, 240, false);
  const travel = reduced ? 0 : rise;
  const slide = (from, to) => ({ transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }] });
  return (
    <View>
      <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: 'absolute', top: 0, start: 0, opacity: value.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }, slide(0, -travel)]}>
        <Txt s={s} c={colour} ltr>{seen.current.before}</Txt>
      </Animated.View>
      <Animated.View style={[{ opacity: value }, slide(travel, 0)]}>
        <Txt s={s} c={colour} ltr>{digit}</Txt>
      </Animated.View>
    </View>
  );
}

/** A code as rolling digits, its groups `gap` apart. `label` is the code spelt out, which ListRow reads aloud. */
function Rolling({ code, s, c, rise, gap, style }) {
  return (
    <View style={[{ flexDirection: 'row', gap, direction: 'ltr' }, style]}>
      {code.split(' ').map((group, g) => (
        <View key={g} style={{ flexDirection: 'row' }}>
          {group.split('').map((digit, i) => <Digit key={i} digit={digit} s={s} c={c} rise={rise} />)}
        </View>
      ))}
    </View>
  );
}

/** "123 456" → "1 2 3 4 5 6", so a screen reader reads digits, not a number. */
const spell = (code) => code.replace(/\D/g, '').split('').join(' ');

/** The large teal code card. Only ever rendered with a code, so a locked screen never holds one. */
export function CodeCard({ account, code, left, onPress }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <PressableScale disabled={!onPress} onPress={onPress} scaleTo={0.99} accessibilityLabel={`${account.name}, ${spell(code)}`}>
    <Card teal>
      <View style={{ gap: SPACE.lg }}>
        <Row gap={SPACE.md}>
          <View style={{ width: 40, height: 40, borderRadius: RADIUS.tile, backgroundColor: c.action, alignItems: 'center', justifyContent: 'center' }}>
            <Txt s="headline" c="onAction">{account.letter}</Txt>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt s="headline" c="onDark">{account.name}</Txt>
            <Txt s="bodyS" c="onDark2">{account.meta}</Txt>
          </View>
          <Icon name="copy-outline" size={20} c="onDark2" />
        </Row>
        <Row gap={SPACE.md}>
          <Rolling code={code} s="code" c="onDark" rise={12} gap={22} style={{ flex: 1 }} />
          <Ring left={left} />
        </Row>
        <Txt s="caption" c="onDark2">{t('New code every 30 s · works offline')}</Txt>
      </View>
    </Card>
    </PressableScale>
  );
}

/** Account row of the code list: the code itself when unlocked, hidden dots when locked. */
export function codeRow(account, { code, onPress, last }) {
  return {
    icon: 'key-outline',
    tone: 'brand',
    title: account.name,
    meta: account.meta,
    last,
    onPress,
    chevron: false,
    end: code ? <Rolling code={code} label={spell(code)} s="monoM" c="ink2" rise={6} gap={8} /> : (
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Txt s="monoM" c="ink3" ltr>••• •••</Txt></View>
    ),
  };
}

/** Relative day text of a past moment, in the design's wording. */
export function lastUsed(at, t, language) {
  const date = toDate(at);
  const days = differenceInCalendarDays(toDate(TODAY), date);
  if (days === 0) return t('Last used today, {{time}}', { time: formatClock(at) });
  if (days === 1) return t('Last used yesterday, {{time}}', { time: formatClock(at) });
  return t('Last used {{day}}', { day: formatDay(at, language) });
}

export const dayAndTime = (at, language) => `${formatDay(at, language, { weekday: true })}, ${formatClock(at)}`;

/** "Today, 10:41", or the day and time. */
export function whenText(at, t, language) {
  return differenceInCalendarDays(toDate(TODAY), toDate(at)) === 0 ? t('Today, {{time}}', { time: formatClock(at) }) : dayAndTime(at, language);
}

/** A trusted device needs no pill; this phone is named in quiet text; an unused one is flagged. */
export function deviceStatus(device, t, long) {
  if (device.status === 'this') return <Txt s="caption" c="accent">{t('This device')}</Txt>;
  if (device.status === 'verified') return null;
  return <Status label={long ? t('Not used for {{count}} days', { count: device.days }) : t('{{count}} days ago', { count: device.days })} tone="warn" />;
}

/** Row icon and tone of a device: this phone in the accent. */
export const deviceIcon = (device) => ({ icon: device.kind === 'phone' ? 'phone-portrait-outline' : 'desktop-outline', tone: device.status === 'this' ? 'brand' : 'neutral' });

/** Facts first, then the question and the two answers. `busy` stops a second tap. */
export function ApprovalCard({ request, onApprove, onDeny, busy, note }) {
  const { t, language } = useT();
  const { c } = useTheme();
  const facts = [[t('Device'), request.device], [t('Place'), request.place], [t('Time'), `${t('Today {{time}}', { time: formatClock(request.at) })}${note || ''}`]];
  return (
    <Card style={{ gap: SPACE.md }}>
      <Row gap={SPACE.md}>
        <Glyph icon="shield-checkmark-outline" tone="warn" size={22} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt s="headline" accessibilityRole="header">{t('Is this you signing in?')}</Txt>
          <Txt s="bodyS" c="ink3">{request.account}</Txt>
        </View>
      </Row>
      <View>
        {facts.map(([label, value], i) => (
          <View key={label} accessible style={{ flexDirection: 'row', gap: SPACE.lg, paddingVertical: 14, borderBottomWidth: i === facts.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <Txt s="bodyS" c="ink3" style={{ width: '28%' }}>{label}</Txt>
            <Txt s="bodyM" style={{ flex: 1 }}>{value}</Txt>
          </View>
        ))}
      </View>
      <Txt s="bodyS" c="ink2">{t('Only approve if you are signing in right now. Deny if not, and we will tell your admin.')}</Txt>
      <Row>
        <Button kind="secondary" label={t('Deny')} onPress={onDeny} disabled={busy} style={{ flex: 1 }} />
        <HoldButton label={t('Hold to approve')} action={t('Approve')} onConfirm={onApprove} disabled={busy} style={{ flex: 1 }} />
      </Row>
    </Card>
  );
}
