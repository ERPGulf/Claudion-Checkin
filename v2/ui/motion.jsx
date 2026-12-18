/* eslint-disable react/prop-types */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import * as Haptics from 'expo-haptics';

/** Strong ease-out for things that appear; ease-in-out for things that move on screen. */
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/** One light tick for a control that changed value. Silent where the phone has none. */
export const tick = () => { Haptics.selectionAsync().catch(() => {}); };

/** 0 → 1 once on mount, and again whenever `key` changes after mount. */
export function useEnter(key, duration = 200) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    value.setValue(0);
    Animated.timing(value, { toValue: 1, duration, easing: EASE_OUT, useNativeDriver: true }).start();
  }, [key, value, duration]);
  return value;
}

/**
 * Fades its content in once, when it replaces a skeleton or appears after a
 * load. Opacity only, so it is kept under reduced motion.
 */
export function Reveal({ children, style }) {
  const opacity = useEnter('mount', 220);
  return <Animated.View style={[{ opacity }, style]}>{children}</Animated.View>;
}
