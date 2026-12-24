/* eslint-disable react/prop-types */
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, PixelRatio, Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { NavigationRouteContext, useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from '../../../components/common/PressableScale';
import useReducedMotion from '../../../hooks/useReducedMotion';
import LocalizedText from '../../../localization/LocalizedText';
import { useT } from '../../strings';
import { useTheme } from '../../theme';
import { EASE_IN_OUT, EASE_OUT, Sheet, tickShowing, useEnter } from '../../ui';

export const M = 16;
const fill = StyleSheet.absoluteFill;

/*
 * The grammar of the signs on a work site, which everybody here already reads:
 *   circle    do this. One on a page, and it is always the next thing to do.
 *   square    a place to go. Teal: it is yours. Brown: you ask for it. Blue: your work. Slate: your codes.
 *   triangle  stop and look. The only yellow in the app.
 * Mint on white alone is 1.7:1, so the button's edge is the dark ring, which holds in bright sun.
 */
const LIGHT = {
  ground: '#FFFFFF', ink: '#0A2E34', soft: '#40575B', line: '#C9D4D2', pale: '#EDF2F1', ring: '#084048',
  go: '#20E0B0', goEdge: '#0C9E7D', onGo: '#062C32', other: '#084048', otherEdge: '#02262C', onOther: '#FFFFFF',
  time: '#0B5A63', ask: '#9C4419', work: '#1B5899', safe: '#33454B', onPlate: '#FFFFFF', key: 'rgba(255,255,255,0.5)',
  warn: '#FFC629', onWarn: '#231A00', bad: '#A8231B',
};
const DARK = {
  ground: '#262B2F', ink: '#EEF2F1', soft: '#B9C4C5', line: '#4A5358', pale: '#323A3F', ring: '#7A888D',
  go: '#5CCFB2', goEdge: '#2E8874', onGo: '#07262B', other: '#2B6F79', otherEdge: '#17434A', onOther: '#FFFFFF',
  time: '#26666F', ask: '#8A4B2E', work: '#36618F', safe: '#4A575D', onPlate: '#F6F9F8', key: 'rgba(255,255,255,0.32)',
  warn: '#EBC253', onWarn: '#231A00', bad: '#F4A9A0',
};
/** Checked in, the whole page is teal. */
const IN = {
  light: { ground: '#084048', ink: '#FFFFFF', soft: '#BBDAD6', line: '#3F6F75', ring: '#3F6F75', pale: '#12535C', bad: '#FFC1B8', other: '#FFFFFF', otherEdge: '#8FB0AE', onOther: '#084048' },
  dark: { ground: '#16424A', ink: '#F1F6F5', soft: '#B5CFCD', line: '#467078', ring: '#467078', pale: '#20525A', other: '#E4ECEA', otherEdge: '#8AA3A2', onOther: '#0C3A41' },
};
const Field = createContext(false);
export const On = ({ teal, children }) => <Field.Provider value={!!teal}>{children}</Field.Provider>;

export function useKit() {
  const { isDark } = useTheme();
  const teal = useContext(Field);
  const base = isDark ? DARK : LIGHT;
  return { c: teal ? { ...base, ...IN[isDark ? 'dark' : 'light'] } : base, isDark, ...useT() };
}

/* ---------- Type: Readex Pro, drawn for people who find reading hard; English and Arabic in one design ---------- */
const SIZE = { huge: [60, 76], state: [35, 44], big: [27, 35], word: [20, 26], body: [17, 24] }; // nothing is smaller than 17
/** "08:00 – 17:00" stays on one line. */
const whole = (text) => (typeof text === 'string' ? text.replace(/(\d) – (\d)/g, '$1\u00A0–\u2060\u00A0$2') : text);
/** Android drops the last word of a centred Arabic line as wide as its text: give such a line the width of its parent. */
export function T({ s = 'body', w = 5, c: colour, num, align, style, children, ...props }) {
  const { c, isRTL } = useKit();
  const [fontSize, lineHeight] = SIZE[s];
  // Android cuts at the edge of the text, and the dots of ي hang below the line. Room for them that moves nothing else.
  // Whole pixels: with a fraction the box is a pixel too tall, and then Android draws nothing in its padding.
  const room = PixelRatio.roundToNearestPixel(fontSize * 0.4);
  const dots = isRTL ? { paddingBottom: room, marginBottom: -room } : null;
  return (
    <LocalizedText
      latin={num}
      textBreakStrategy="simple"
      maxFontSizeMultiplier={fontSize > 50 ? 1.1 : fontSize > 30 ? 1.2 : fontSize > 19 ? 1.35 : 1.6}
      {...props}
      style={[{ fontFamily: w === 7 ? 'ReadexPro_700Bold' : 'ReadexPro_500Medium', fontSize, lineHeight, letterSpacing: fontSize > 30 ? -0.6 : 0, color: c[colour] || colour || c.ink }, dots, num && { writingDirection: 'ltr' }, align && { textAlign: align }, style]}
    >
      {whole(children)}
    </LocalizedText>
  );
}

/* ---------- Signs ---------- */
export const SIGNS = {
  plane: 'airplane', days: 'calendar-check', money: 'cash', receipt: 'receipt-text', loan: 'hand-coin', badge: 'card-account-details', qr: 'qrcode', scan: 'barcode-scan',
  box: 'package-variant-closed', shield: 'shield-check', chat: 'forum', work: 'briefcase', pin: 'map-marker', noNet: 'wifi-off', camera: 'camera', cup: 'coffee', bell: 'bell',
  home: 'home', back: 'arrow-left', next: 'arrow-right', tick: 'check-bold', cross: 'close-thick', sick: 'hospital-box', wait: 'timer-sand', flip: 'camera-flip', edit: 'pencil',
  complain: 'message-alert', again: 'refresh', notice: 'bullhorn', leaving: 'file-sign', folder: 'folder', clock: 'clock', list: 'format-list-checks', laptop: 'laptop', settings: 'cog', person: 'account', people: 'account-group', walk: 'walk', clip: 'paperclip', signOut: 'logout', flask: 'flask',
};
const MIRRORED = new Set(['in', 'out', 'back', 'next', 'plane', 'signOut']);
const glyph = { accessible: false, importantForAccessibility: 'no' };

/** The two that matter most: a person walking in through a door, and out of one. */
function Door({ out, size, ink }) {
  const u = size / 24;
  // Both side widths, always: Android keeps the old 0 when "in" turns into "out" and one is only left out.
  return (
    <View style={{ width: size, height: size, direction: 'ltr' }}>
      <View style={{ position: 'absolute', top: 1.2 * u, left: (out ? 1.2 : 13.5) * u, width: 9.3 * u, height: 21.6 * u, borderWidth: 2 * u, borderLeftWidth: out ? 2 * u : 0, borderRightWidth: out ? 0 : 2 * u, borderColor: ink }} />
      <MaterialCommunityIcons {...glyph} name="walk" size={20.6 * u} color={ink} style={{ position: 'absolute', top: 1.7 * u, left: (out ? 4.4 : -2.6) * u }} />
    </View>
  );
}

export function Sign({ name, size = 24, c: colour, style }) {
  const { c, isRTL } = useKit();
  const ink = c[colour] || colour || c.ink;
  return (
    <View {...glyph} style={[{ width: size, height: size }, isRTL && MIRRORED.has(name) ? { transform: [{ scaleX: -1 }] } : null, style]}>
      {name === 'in' || name === 'out' ? <Door out={name === 'out'} size={size} ink={ink} /> : <MaterialCommunityIcons {...glyph} name={SIGNS[name]} size={size} color={ink} />}
    </View>
  );
}

/** Stop and look: a yellow plate on a dark one, so the "!" and the edge hold on white too. */
export function Triangle({ size = 44 }) {
  const { c } = useKit();
  const inner = size * 0.84;
  return (
    <View {...glyph} style={{ width: size, height: size }}>
      <MaterialCommunityIcons {...glyph} name="triangle" size={size} color={c.onWarn} style={fill} />
      <MaterialCommunityIcons {...glyph} name="alert" size={inner} color={c.warn} style={{ position: 'absolute', left: (size - inner) / 2, top: (size - inner) * 0.61 }} />
    </View>
  );
}

/* ---------- Pressing ---------- */
export const Press = (props) => <PressableScale scaleTo={0.97} activeOpacity={1} hitSlop={0} {...props} />;

/** Half of a ring, from twelve o'clock to six, turned by `turn` degrees. Borders, because the app has no SVG package. */
const Half = ({ size, band, colour, turn }) => (
  <View style={[fill, { borderRadius: size / 2, borderWidth: band, borderColor: 'transparent', borderTopColor: colour, borderRightColor: colour, transform: [{ rotate: `${45 + turn}deg` }] }]} />
);

/** The ring around the button: `part` (0 to 1) of the shift is done, or `busy`: it runs until the server answers. */
function Ring({ size, band, part, busy }) {
  const { c, isRTL } = useKit();
  const reduced = useReducedMotion();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    turn.setValue(0);
    if (!busy) return undefined;
    const loop = Animated.loop(Animated.timing(turn, { toValue: 1, duration: reduced ? 4000 : 1100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [busy, reduced, turn]);
  const angle = 360 * Math.min(1, part || 0);
  const round = { borderRadius: size / 2, borderWidth: band };
  return (
    <View pointerEvents="none" style={[fill, { direction: 'ltr', transform: [{ scaleX: isRTL ? -1 : 1 }] }]}>
      <View style={[fill, round, { borderColor: c.ring }]} />
      {busy ? <Animated.View style={[fill, round, { borderColor: 'transparent', borderTopColor: c.go, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]} /> : null}
      {!busy && angle > 0 ? <Half size={size} band={band} colour={c.go} turn={angle - 180} /> : null}
      {/* The other half: still the ring's own colour, or done as well. */}
      {!busy && angle > 0 ? <Half size={size} band={band} colour={angle > 180 ? c.go : c.ring} turn={angle > 180 ? 0 : 180} /> : null}
    </View>
  );
}

/**
 * The round button: a real push button in a ring. It goes down under the finger.
 * `onPress` receives the button's place on the screen, for `Flood`, when it is known.
 */
export function Round({ size, sign, word, tone = 'go', part, busy, onPress, label }) {
  const { c } = useKit();
  const face = useRef(null);
  const down = useRef(new Animated.Value(0)).current;
  const press = (to) => Animated.timing(down, { toValue: to, duration: 90, easing: EASE_OUT, useNativeDriver: true }).start();
  const deep = Math.round(size * 0.035) + 2;
  const band = Math.round(size * 0.03) + 3;
  const outer = size + 2 * (Math.round(size * 0.03) + 4 + band);
  const [front, edge, ink] = tone === 'go' ? [c.go, c.goEdge, c.onGo] : [c.other, c.otherEdge, c.onOther];
  const disc = { width: size, height: size, borderRadius: size / 2 };
  // Measured when the finger goes down, so that a press never waits for it.
  const place = useRef(undefined);
  const touch = () => {
    press(1);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    face.current?.measureInWindow?.((x, y, width, height) => { if (width) place.current = { x: x + width / 2, y: y + height / 2, size: width }; });
  };
  return (
    <View style={{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center', opacity: onPress || busy ? 1 : 0.45 }}>
      <Ring size={outer} band={band} part={part} busy={busy} />
      <View ref={face} collapsable={false} style={{ width: size, height: size }}>
        <View style={[disc, { position: 'absolute', top: deep / 2, backgroundColor: edge }]} />
        <Pressable
          accessibilityRole="button" accessibilityLabel={label || word} accessibilityState={{ busy: !!busy, disabled: !onPress }} disabled={!onPress}
          onPress={() => onPress(place.current)} onPressIn={touch} onPressOut={() => press(0)}
        >
          <Animated.View style={[disc, { backgroundColor: front, alignItems: 'center', justifyContent: 'center', gap: size * 0.015, transform: [{ translateY: busy ? deep / 2 - 1 : down.interpolate({ inputRange: [0, 1], outputRange: [-deep / 2, deep / 2 - 1] }) }] }]}>
            <Sign name={sign} size={size * 0.42} c={ink} />
            <T s="word" w={7} c={ink} align="center" maxFontSizeMultiplier={1.12} style={{ fontSize: Math.max(17, size * 0.115), lineHeight: Math.max(22, size * 0.145), width: size * 0.76 }}>{word}</T>
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}

/** Anything else that can be pressed: an outline, a sign and a word. `label` when there is no word. `selected`: one of a few. */
export function Btn({ sign, word, label = word, onPress, style, strong, small, selected }) {
  const { c } = useKit();
  const ink = strong ? c.onGo : c.ink;
  return (
    <Press onPress={onPress} disabled={!onPress} accessibilityLabel={label} accessibilityState={{ disabled: !onPress, selected }} style={[{ minHeight: 60, borderRadius: 14, borderWidth: 2.5, borderColor: strong ? c.go : c.ink, backgroundColor: strong ? c.go : 'transparent', paddingHorizontal: small ? 10 : 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: small ? 7 : 10, opacity: onPress ? 1 : 0.45 }, style]}>
      {sign ? <Sign name={sign} size={small ? 24 : 28} c={ink} /> : null}
      {word ? <T s={small ? 'body' : 'word'} w={7} c={ink} align="center" style={{ flexShrink: 1, paddingHorizontal: 3 }}>{word}</T> : null}
    </Press>
  );
}

/* ---------- Plates: places to go ---------- */
export const PLATES = {
  days: ['days', 'My days', 'time'], fix: ['edit', 'Correct a day', 'ask'], asked: ['list', 'My requests', 'time'], hr: ['badge', 'HR', 'ask'],
  leave: ['plane', 'Leave', 'ask'], expense: ['receipt', 'Expense', 'ask'], loan: ['loan', 'Loan', 'ask'], complain: ['complain', 'Complaint', 'ask'], leaving: ['leaving', 'Resignation', 'ask'],
  payslips: ['money', 'Payslips', 'time'], qr: ['qr', 'My QR', 'time'], papers: ['folder', 'Papers', 'time'], news: ['notice', 'News', 'time'],
  work: ['work', 'Implementor', 'work'], stock: ['box', 'Stock', 'work'], chat: ['chat', 'AI assistant', 'work'], twofactor: ['shield', 'Two-factor', 'safe'],
};
/** A sign on a wall: a solid plate with its line inside the edge, a sign and one word. `corner`: 'late' or 'wait', said aloud as `note`. */
export function Plate({ of, note, corner, wide, height, onPress, style }) {
  const { c, t, isRTL } = useKit();
  const [sign, name, tone] = PLATES[of];
  const ink = c.onPlate;
  const flag = corner === 'late' ? <Triangle size={36} /> : corner === 'wait' ? <Sign name="wait" size={28} c={ink} /> : null;
  return (
    <Press onPress={onPress} accessibilityLabel={[t(name), note].filter(Boolean).join(', ')} style={[{ flex: 1, minHeight: height, borderRadius: 14, backgroundColor: c[tone], paddingStart: 14, paddingEnd: wide ? 16 : 9, paddingTop: 12, paddingBottom: isRTL && !wide ? 18 : 12 }, wide ? { flexDirection: 'row', alignItems: 'center', gap: 16 } : { justifyContent: 'space-between', gap: 4 }, style]}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 5, bottom: 5, start: 5, end: 5, borderRadius: 10, borderWidth: 2, borderColor: c.key }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Sign name={sign} size={Math.min(56, Math.round(height * 0.42))} c={ink} />
        {wide ? null : flag}
      </View>
      <T s="word" w={7} c={ink} numberOfLines={t(name).includes(' ') ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.7} style={wide ? { flex: 1 } : null}>{t(name)}</T>
      {wide ? flag || <Sign name="next" size={28} c={ink} /> : null}
    </Press>
  );
}

/* ---------- The page ---------- */
/**
 * Clock and battery icons that can be read on this page. Android takes them from the route (there expo-status-bar does
 * nothing) and the last page to set them wins, so a page under another one waits; on iOS that route option crashes.
 * components/common/ThemedStatusBar sets them for every other page.
 */
export function StatusIcons({ light }) {
  const navigation = useNavigation();
  const focused = useIsFocused();
  useLayoutEffect(() => {
    if (Platform.OS === 'android' && focused) navigation.setOptions({ statusBarStyle: light ? 'light' : 'dark' });
  }, [navigation, light, focused]);
  return Platform.OS === 'ios' && focused ? <StatusBar barStyle={light ? 'light-content' : 'dark-content'} /> : null;
}

/** `flood`: a light answer covers the page, so the icons are dark meanwhile. */
export function Page({ children, teal, flood }) {
  const { isDark } = useTheme();
  const { direction } = useT();
  const ground = teal ? IN[isDark ? 'dark' : 'light'].ground : (isDark ? DARK : LIGHT).ground;
  return (
    <On teal={teal}>
      <StatusIcons light={!flood && (!!teal || isDark)} />
      <View style={{ flex: 1, backgroundColor: ground, direction }}>{children}</View>
    </On>
  );
}

/** Is Home the page behind this one? */
function useFromHome() {
  const route = useContext(NavigationRouteContext);
  const routes = useNavigation().getState?.()?.routes || [];
  const at = routes.findIndex(({ key }) => key === route?.key);
  return at < 1 || routes[at - 1].name === 'homeTab';
}

/** Every page but Home: one way back, and it says where to: a house, or an arrow. `home={false}`: a step inside the page. */
export function Bar({ title, home, onBack }) {
  const { t } = useKit();
  const fromHome = useFromHome();
  const house = home ?? fromHome;
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ minHeight: top + 72, paddingTop: top + 4, paddingHorizontal: M, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {onBack ? <Btn sign={house ? 'home' : 'back'} label={t(house ? 'Home' : 'Go back')} onPress={onBack} style={{ width: 60, paddingHorizontal: 0 }} /> : null}
      <T s="big" w={7} accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
    </View>
  );
}

export function Scroll({ children, style, refreshing, onRefresh, ...props }) {
  const { c } = useKit();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.ink} colors={[c.time]} /> : undefined}
      {...props}
      contentContainerStyle={[{ flexGrow: 1, paddingHorizontal: M }, style]}
    >
      {children}
    </ScrollView>
  );
}

/** Something to look at: a triangle, what it is, and what to do. */
export function Stop({ title, body, action, onAction }) {
  return (
    <View style={{ gap: 14 }}>
      <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Triangle size={48} />
        <View style={{ flex: 1 }}><T s="word" w={7}>{title}</T>{body ? <T c="soft">{body}</T> : null}</View>
      </View>
      {action ? <Btn sign="again" word={action} onPress={onAction} /> : null}
    </View>
  );
}

/** One thing that is known: a sign, the words, and more words under them. */
export function Fact({ sign, title, meta }) {
  const { c } = useKit();
  return <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 72, paddingVertical: 8, borderBottomWidth: 2, borderBottomColor: c.line }}><Sign name={sign} size={42} /><View style={{ flex: 1 }}>{title ? <T s="word" w={7}>{title}</T> : null}{meta ? <T c="soft">{meta}</T> : null}</View></View>;
}

/** A question before something that costs hours. `sign`, `title`, and always the same two answers. `busy`: yes was said and it runs. */
export function Ask({ visible, sign, title, body, busy, onNo, onYes }) {
  const { t } = useKit();
  const last = useRef({ sign, title, body });
  if (visible) last.current = { sign, title, body };
  return (
    <On>
      <Sheet visible={visible} onClose={busy ? () => {} : onNo}>
        <View style={{ paddingHorizontal: M, paddingBottom: 8, gap: 22 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Sign name={last.current.sign} size={56} /><T s="big" w={7} accessibilityRole="header" style={{ flex: 1 }}>{last.current.title}</T></View>
          {last.current.body ? <T>{last.current.body}</T> : null}
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Btn sign="cross" word={t('No')} onPress={busy ? undefined : onNo} style={{ flex: 1, minHeight: 84 }} />
            <Btn sign={busy ? 'wait' : 'tick'} word={busy ? t('Wait…') : t('Yes')} onPress={busy ? undefined : onYes} strong style={{ flex: 1, minHeight: 84 }} />
          </View>
        </View>
      </Sheet>
    </On>
  );
}

const STAY = 2000;
/**
 * The answer: the button opens until it fills the phone. Nobody has to read to know that it worked, and the guard at the
 * gate sees it too. Only for what the server has confirmed. `from` is the button's place on the screen. A tap closes it
 * early. The hook that sent the request gives the haptic.
 * `last`: it doesn't fade, because the page under it closes with it.
 */
export function Flood({ from, out, word, time, note, onDone, still, last }) {
  const { isDark } = useTheme();
  const { c } = useKit();
  const reduced = useReducedMotion();
  const [colour, ink] = out ? [isDark ? '#E4ECEA' : '#FFFFFF', '#084048'] : [c.go, c.onGo];
  const p = useRef(new Animated.Value(still ? 1 : 0)).current;
  const text = useEnter('mount', 320, !still);
  const gone = useRef(new Animated.Value(1)).current;
  const done = useRef(onDone);
  done.current = onDone;
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (last) { done.current?.(); return; }
    Animated.timing(gone, { toValue: 0, duration: 240, easing: EASE_OUT, useNativeDriver: true }).start(() => done.current?.());
  };
  const closeRef = useRef(close);
  useEffect(() => {
    tickShowing.current = true;
    return () => { tickShowing.current = false; };
  }, []);
  useEffect(() => {
    if (still) return undefined;
    Animated.timing(p, { toValue: 1, duration: reduced ? 1 : 440, easing: EASE_IN_OUT, useNativeDriver: true }).start();
    const leave = setTimeout(closeRef.current, STAY);
    return () => clearTimeout(leave);
  }, [still, reduced, p]);
  const { x = 196, y = 400, size = 240 } = from || {};
  // Large enough for a tablet, wherever the button stands.
  const far = (2 * Math.hypot(Math.max(x, 900), Math.max(y, 1200))) / size;
  return (
    <Animated.View style={[fill, { opacity: gone }]} accessibilityLiveRegion="assertive">
      <View style={[fill, { direction: 'ltr' }]}>
        <Animated.View style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: colour, transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, far] }) }] }} />
      </View>
      <Pressable accessibilityLabel={[word, time].filter(Boolean).join(', ')} onPress={close} style={{ flex: 1 }}>
        <Animated.View style={{ flex: 1, justifyContent: 'center', padding: 24, opacity: text, transform: [{ scale: text.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }}>
          <Sign name="tick" size={190} c={ink} style={{ alignSelf: 'center' }} />
          <T s="state" w={7} c={ink} align="center" style={{ fontSize: 40, lineHeight: 50 }}>{word}</T>
          {time ? <T s="huge" w={7} num c={ink} align="center" style={{ fontSize: 76, lineHeight: 96 }}>{time}</T> : null}
          {note ? <T s="word" c={ink} align="center">{note}</T> : null}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** True `ms` after mounting: to tell a slow answer from an empty one. */
export function useLate(ms) {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), ms);
    return () => clearTimeout(timer);
  }, [ms]);
  return late;
}
