/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { RADIUS, SPACE, textStyle, useTheme } from '../../theme';
import { useT } from '../../strings';
import { formatClock } from '../../format';
import PressableScale from '../../../components/common/PressableScale';
import { getServerOffset } from '../../../utils/serverClock';
import { Appear, Card, Glyph, Icon, Status, Txt } from '../../ui';

const pad = (n) => String(n).padStart(2, '0');

/** What `value` was at the last commit; undefined while a component draws for the first time. */
export function usePrevious(value) {
  const last = useRef();
  useEffect(() => { last.current = value; });
  return last.current;
}

/** A state that changes in place, timed as Punch's crossfade. */
export const SWAP = { rise: 0, duration: 180 };
/** Content after a load or for another month, timed as Reveal. */
export const LOADED = { rise: 0, duration: 220 };

/**
 * The company's clock minus the phone's: the offset every punch is stamped with. Stored check-in and check-out
 * times are on the phone's clock, so they need it as much as "now" does. Read again when `key` changes.
 */
export function useServerOffset(key) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    getServerOffset().then((next) => setOffset((last) => (Math.abs(next - last) < 1000 ? last : next)));
  }, [key]);
  return offset;
}

/** Server-corrected time, updated on every full `step` (a second or a minute). */
export function useNow(offset, step) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    let timer;
    const tick = () => {
      const at = Date.now() + offset;
      setNow(at);
      timer = setTimeout(tick, step - (at % step) + 5);
    };
    tick();
    return () => clearTimeout(timer);
  }, [offset, step]);
  return now;
}

/** Clock digits are Latin in both languages, so they skip the taller Arabic line height of Txt. */
function Digits({ s, c: colour, scale, children, ...rest }) {
  const { c } = useTheme();
  return <Text maxFontSizeMultiplier={scale} {...rest} style={[textStyle(s, false), { color: c[colour], writingDirection: 'ltr', flexShrink: 1 }]}>{children}</Text>;
}

function ClockFace({ now, zone }) {
  const { isRTL } = useT();
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={formatClock(now)} style={{ direction: 'ltr', flexDirection: 'row', alignItems: 'flex-end', justifyContent: isRTL ? 'flex-end' : 'flex-start', gap: 10 }}>
      <Digits s="clock" c="onDark" scale={1.15} numberOfLines={1} adjustsFontSizeToFit>{formatClock(now)}</Digits>
      <View style={{ paddingBottom: 11 }}>
        <Digits s="numM" c="accentBright" scale={1.2}>{pad(new Date(now).getSeconds())}</Digits>
        {zone ? <Digits s="mono" c="onDark2" scale={1.2}>{zone}</Digits> : null}
      </View>
    </View>
  );
}

/** Only this re-renders each second, never the page. */
export function LiveClock({ offset, zone }) {
  return <ClockFace now={useNow(offset, 1000)} zone={zone} />;
}

/** `offset` null freezes the clock at `now` (gallery and tests). */
export const Clock = ({ now, offset, zone }) => (offset == null ? <ClockFace now={now} zone={zone} /> : <LiveClock offset={offset} zone={zone} />);

/** Working day with the shift, the time worked so far and where now is. All times in ms. */
export function Ruler({ now, shift, from, to }) {
  const { c } = useTheme();
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const hour = (at) => Math.min(24, Math.max(0, (at - midnight) / 3600000));
  const points = [now, shift?.start, shift?.end, from, to].filter(Boolean).map(hour);
  // 06:00 to 18:00 as designed; the whole day when something falls outside it.
  const [first, last] = points.every((h) => h >= 6 && h <= 18) ? [6, 18] : [0, 24];
  const step = (last - first) / 4;
  const at = (ms) => ((hour(ms) - first) / (last - first)) * 100;
  const bar = (a, b, style) => <View style={[{ position: 'absolute', top: 0, height: 4, borderRadius: 2, start: `${at(a)}%`, width: `${Math.max(0, at(b) - at(a))}%` }, style]} />;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: 4 }}>
      <View style={{ gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 8 }}>
          {Array.from({ length: 13 }, (_, i) => <View key={i} style={{ width: 1, height: i % 3 ? 4 : 8, backgroundColor: c[i % 3 ? 'brandLine' : 'onDark2'] }} />)}
        </View>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: c.brand2 }}>
          {shift ? bar(shift.start, shift.end, { backgroundColor: c.accentBright, opacity: 0.45 }) : null}
          {from ? bar(from, to || now, { backgroundColor: c.accentBright }) : null}
          <View style={{ position: 'absolute', top: -4, start: `${at(now)}%`, marginStart: -6, width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: c.brand, backgroundColor: c.onDark }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: i % 4 ? 2 : 1, alignItems: i === 0 ? 'flex-start' : i === 4 ? 'flex-end' : 'center' }}>
            <Txt s="caption" c="onDark2" ltr numberOfLines={1} maxFontSizeMultiplier={1.15}>{`${pad(first + i * step)}:00`}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

const PLACE = {
  verified: ['ok', 'okTint', 'accent', 'Verified', 'ok'],
  checking: ['ink3', 'sunken', 'ink3', 'Checking', 'neutral'],
  outside: ['alert', 'alertTint', 'accent', 'Outside', 'alert'],
};

/** Location card. A drawing, not a map: nothing here claims an exact position. */
export function PlaceCard({ state, title, meta }) {
  const { c } = useTheme();
  const { t } = useT();
  const painted = !!usePrevious(true);
  const [line, fill, you, label, tone] = PLACE[state];
  const grid = (style) => <View style={[{ position: 'absolute', backgroundColor: c.surface }, style]} />;
  return (
    <Card style={{ padding: 10, borderRadius: RADIUS.toast }}>
      {/* A new answer fades in; a recheck with the same answer changes only the words. */}
      <Appear key={state} initial={painted} {...SWAP} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
        <View accessible={false} style={{ width: 48, height: 48, borderRadius: RADIUS.tile, backgroundColor: c.accentSurface, alignItems: 'center', justifyContent: 'center' }}>
          {grid({ start: 15, top: 0, bottom: 0, width: 1 })}
          {grid({ start: 32, top: 0, bottom: 0, width: 1 })}
          {grid({ top: 15, start: 0, end: 0, height: 1 })}
          {grid({ top: 32, start: 0, end: 0, height: 1 })}
          <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c[line], backgroundColor: c[fill] }} />
          <View style={[{ position: 'absolute', width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: c.surface, backgroundColor: c[you] }, state === 'outside' ? { top: -2, end: -2 } : null]} />
        </View>
        <View accessible style={{ flex: 1, gap: 2 }}>
          <Txt s="bodyM">{title}</Txt>
          {meta ? <Txt s="bodyS" c="ink3">{meta}</Txt> : null}
        </View>
        {/* Verified is already in the line under the place. */}
        {state === 'verified' ? null : <Status label={t(label)} tone={tone} style={{ alignSelf: 'center' }} />}
      </Appear>
    </Card>
  );
}

const PUNCH = {
  in: ['Check in', 'log-in-outline'],
  out: ['Check out', 'log-out-outline'],
  break: ['Break', 'cafe-outline'],
  back: ['Back from break', 'play-circle-outline'],
};

/** One punch whatever its id: a saved punch keeps it when the server's copy replaces it. */
const identity = ({ kind, at }) => `${kind}${Math.floor(at / 1000)}`;

/** A day's punches, oldest first. `items`: [{ id, at, kind, meta, status, localId }]. `onOpen(localId)` opens a punch of the phone's queue. */
export function PunchList({ items, onOpen }) {
  const { c } = useTheme();
  const { t } = useT();
  // Only a punch added while the list is on screen settles in, once.
  const known = new Set((usePrevious(items) || items).map(identity));
  return (
    <Card flush style={{ paddingHorizontal: SPACE.lg }}>
      {items.map((item, i) => {
        const { id, at, kind, meta, status, localId } = item;
        const open = onOpen && localId != null ? () => onOpen(localId) : null;
        const Wrap = open ? PressableScale : View;
        const wrap = open ? { onPress: open, scaleTo: 0.99, accessibilityLabel: [formatClock(at), t(PUNCH[kind][0]), meta, status.label].filter(Boolean).join(', ') } : { accessible: true };
        return (
        <Appear key={id} initial={!known.has(identity(item))}>
          <Wrap {...wrap} style={{ flexDirection: 'row', gap: SPACE.md, paddingVertical: SPACE.md, borderBottomWidth: i === items.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <Txt s="monoM" ltr>{formatClock(at)}</Txt>
            <Glyph icon={PUNCH[kind][1]} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt s="bodyM">{t(PUNCH[kind][0])}</Txt>
              {meta ? <Txt s="bodyS" c="ink3">{meta}</Txt> : null}
              {status.quiet ? null : <Status label={status.label} tone={status.tone} />}
            </View>
          </Wrap>
        </Appear>
        );
      })}
    </Card>
  );
}

/** Small icon beside text on the teal card. */
export const TealLine = ({ icon, text, end }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
    <Icon name={icon} size={16} c="onDark2" />
    <Txt s="bodyM" c="onDark" style={{ flexShrink: 1 }}>{text}</Txt>
    <View style={{ flex: 1 }} />
    {end ? <Txt s="label" c="accentBright">{end}</Txt> : null}
  </View>
);
