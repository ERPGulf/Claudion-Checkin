/* eslint-disable react/prop-types */
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import useReducedMotion from '../../hooks/useReducedMotion';
import { useTheme } from '../theme';

/** Strong ease-out for things that appear; ease-in-out for things that move on screen. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/**
 * Set by `Screen` once it has painted. What a screen shows on its first paint
 * arrives with the screen's own push, so `Appear` and `Reveal` stay still for it
 * and animate only what comes later. Outside a `Screen` they always animate.
 */
export const Painted = createContext(null);
const useArrived = () => { const painted = useContext(Painted); return painted ? painted.current : true; };

/** One light tick for a control that changed value. Silent where the phone has none. */
export const tick = () => { Haptics.selectionAsync().catch(() => {}); };

/**
 * 0 → 1 on mount, and again whenever `key` changes after mount. `initial: false`
 * starts at 1 and runs only on a change. Reset before paint, so new content never
 * shows for a frame before it fades in. Keep every view that uses the value
 * mounted while `key` changes: starting a native animation reaches a view that
 * the same commit removed, and that throws.
 */
export function useEnter(key, duration = 200, initial = true) {
  const value = useRef(new Animated.Value(initial ? 0 : 1)).current;
  const skip = useRef(!initial);
  useLayoutEffect(() => {
    if (skip.current) { skip.current = false; return; }
    value.setValue(0);
    Animated.timing(value, { toValue: 1, duration, easing: EASE_OUT, useNativeDriver: true }).start();
  }, [key, value, duration]);
  return value;
}

/**
 * Style that fades in and settles from `rise` pt below (negative: above) or from
 * `scale`, whenever `key` changes, and on mount unless the screen is painting
 * for the first time (`initial` overrides: `false` for a value that updates in
 * place). Under reduced motion only the fade is kept.
 */
export function useAppear(key, { rise = 6, scale, duration = 200, initial } = {}) {
  const reduced = useReducedMotion();
  const arrived = useArrived();
  const value = useEnter(key, duration, initial ?? arrived);
  const transform = [];
  if (!reduced && rise) transform.push({ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) });
  if (!reduced && scale) transform.push({ scale: value.interpolate({ inputRange: [0, 1], outputRange: [scale, 1] }) });
  return { opacity: value, transform };
}

/** `useAppear` as a wrapper. Use it for something that arrives because of a state change. */
export function Appear({ when = 'mount', rise, scale, duration, initial, style, children, ...rest }) {
  const appear = useAppear(when, { rise, scale, duration, initial });
  return <Animated.View style={[appear, style]} {...rest}>{children}</Animated.View>;
}

/** Opacity that breathes between 1 and `low` while mounted, for a wait. Still under reduced motion. */
export function usePulse(low = 0.5) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    pulse.setValue(1);
    if (reduced) return undefined;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: low, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced, low]);
  return pulse;
}

/**
 * Fades its content in once, when it replaces a skeleton or appears after a
 * load (not when it is there on the screen's first paint). Opacity only, so it
 * is kept under reduced motion.
 */
export function Reveal({ children, style }) {
  const opacity = useEnter('mount', 220, useArrived());
  return <Animated.View style={[{ opacity }, style]}>{children}</Animated.View>;
}

let launched = false;

/**
 * The signed-in or signed-out app fades in when one replaces the other, so
 * signing in or out is not a hard cut. The first one after launch shows at once:
 * the splash has just covered it.
 */
export function RootFade({ children }) {
  const { c } = useTheme();
  const opacity = useRef(new Animated.Value(launched ? 0 : 1)).current;
  useEffect(() => {
    launched = true;
    Animated.timing(opacity, { toValue: 1, duration: 280, easing: EASE_OUT, useNativeDriver: true }).start();
  }, [opacity]);
  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <Animated.View style={{ flex: 1, opacity }}>{children}</Animated.View>
    </View>
  );
}
