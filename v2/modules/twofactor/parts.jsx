/* eslint-disable react/prop-types */
import React from 'react';
import { Animated, View } from 'react-native';
import { differenceInCalendarDays } from 'date-fns';
import PressableScale from '../../../components/common/PressableScale';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { formatClock, formatDay, toDate } from '../../format';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Appear, Button, Card, Icon, Row, Status, Tile, Txt, useEnter } from '../../ui';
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

/** A code that fades in when it changes (every 30 s), so the new one is noticed before it is typed. Not on first show. */
function Fresh({ code, style, children }) {
  return <Appear when={code} initial={false} rise={0} style={style}>{children}</Appear>;
}

/** The large teal code card. Only ever rendered with a code, so a locked screen never holds one. */
export function CodeCard({ account, code, left, onPress }) {
  const { t } = useT();
  const { c } = useTheme();
  const digits = code.replace(/\D/g, '').split('').join(' ');
  return (
    <PressableScale disabled={!onPress} onPress={onPress} scaleTo={0.99} accessibilityLabel={`${account.name}, ${digits}`}>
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
          <Fresh code={code} style={{ flex: 1, flexDirection: 'row', gap: 22, direction: 'ltr' }}>
            {code.split(' ').map((group, i) => <Txt key={i} s="code" c="onDark" ltr>{group}</Txt>)}
          </Fresh>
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
    end: code ? <Fresh code={code}><Txt s="monoM" c="ink2" ltr>{code}</Txt></Fresh> : (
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

export function deviceStatus(device, t, long) {
  if (device.status === 'this') return <Status label={t('This device')} tone="accent" />;
  if (device.status === 'verified') return <Status label={t('Verified')} tone="ok" />;
  return <Status label={long ? t('Not used for {{count}} days', { count: device.days }) : t('{{count}} days ago', { count: device.days })} tone="warn" />;
}

export const DeviceTile = ({ device }) => <Tile icon={device.kind === 'phone' ? 'phone-portrait-outline' : 'desktop-outline'} tone={device.status === 'this' ? 'brand' : 'neutral'} />;

/** Facts first, then the question and the two answers. `busy` stops a second tap. */
export function ApprovalCard({ request, onApprove, onDeny, busy, note }) {
  const { t, language } = useT();
  const { c } = useTheme();
  const facts = [[t('Device'), request.device], [t('Place'), request.place], [t('Time'), `${t('Today {{time}}', { time: formatClock(request.at) })}${note || ''}`]];
  return (
    <Card style={{ gap: SPACE.md }}>
      <Row gap={SPACE.md}>
        <Tile icon="shield-checkmark-outline" tone="brand" size={44} />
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
        <Button kind="secondary" label={t('Deny')} icon="close" onPress={onDeny} disabled={busy} style={{ flex: 1 }} />
        <Button label={t('Approve')} icon="checkmark" onPress={onApprove} disabled={busy} style={{ flex: 1 }} />
      </Row>
    </Card>
  );
}
