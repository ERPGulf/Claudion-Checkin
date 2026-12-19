/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Platform, RefreshControl, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from '../../components/common/PressableScale';
import useReducedMotion from '../../hooks/useReducedMotion';
import { RADIUS, SIZE, SPACE, useTheme } from '../theme';
import { useT } from '../strings';
import { IconButton } from './buttons';
import { Avatar } from './status';
import { EASE_IN_OUT, Painted } from './motion';
import { useShell } from './shell';
import Icon from './Icon';
import Txt from './Txt';

/**
 * Every 2.0 screen. `header` scrolls with the page, as in the design; `footer` is the sticky action bar. Use `scroll={false}`
 * and pass a list as the child for long data.
 */
export function Screen({ header, footer, children, scroll = true, gap = SPACE.lg, refreshing, onRefresh, tabbed, contentStyle }) {
  const { c } = useTheme();
  const { direction } = useT();
  const insets = useSafeAreaInsets();
  const bottom = footer || tabbed ? SPACE.xl : insets.bottom + SPACE.xl;
  const scrollY = useRef(new Animated.Value(0)).current;
  const painted = useRef(false);
  useEffect(() => { painted.current = true; }, []);
  return (
    <Painted.Provider value={painted}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.canvas, direction }}>
        {scroll ? (
          <Animated.ScrollView
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
            contentContainerStyle={{ paddingTop: insets.top, paddingBottom: bottom, flexGrow: 1 }}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.accent} colors={[c.accent]} progressViewOffset={insets.top} /> : undefined}
          >
            {header}
            <View style={[{ paddingHorizontal: SPACE.gutter, gap, flexGrow: 1 }, contentStyle]}>{children}</View>
          </Animated.ScrollView>
        ) : null}
        {scroll ? (
          // Content scrolls under the status bar: this strip keeps the clock and battery on a clean
          // background, and its hairline fades in once the page has moved (native driver, no re-render).
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, start: 0, end: 0, height: insets.top, backgroundColor: c.canvas }}>
            <Animated.View style={{ position: 'absolute', bottom: 0, start: 0, end: 0, height: 1, backgroundColor: c.line, opacity: scrollY.interpolate({ inputRange: [0, 12], outputRange: [0, 1], extrapolate: 'clamp' }) }} />
          </View>
        ) : (
          <View style={{ flex: 1, paddingTop: insets.top }}>
            {header}
            <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
          </View>
        )}
        {footer ? <Footer tabbed={tabbed}>{footer}</Footer> : null}
      </KeyboardAvoidingView>
    </Painted.Provider>
  );
}

/** Sticky action bar. Two buttons side by side: wrap them in <Row>. */
function Footer({ children, tabbed }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line, paddingHorizontal: SPACE.gutter, paddingTop: SPACE.md, gap: SPACE.sm, paddingBottom: tabbed ? SPACE.md : Math.max(insets.bottom, SPACE.lg) }}>
      {children}
    </View>
  );
}

export function Row({ children, gap = SPACE.sm, style }) {
  return <View style={[{ flexDirection: 'row', gap, alignItems: 'center' }, style]}>{children}</View>;
}

/** Header of a screen inside a module: back button, large title, subtitle. */
export function Header({ title, subtitle, onBack, backIcon = 'chevron-back', end, children }) {
  const { t } = useT();
  return (
    <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.md, gap: SPACE.md }}>
      {onBack || end ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, minHeight: SIZE.touch }}>
          {onBack ? <IconButton icon={backIcon} label={t('Go back')} onPress={onBack} /> : null}
          <View style={{ flex: 1 }} />
          {end}
        </View>
      ) : null}
      {title ? (
        <View style={{ gap: 4 }}>
          <Txt s="titleL" accessibilityRole="header">{title}</Txt>
          {subtitle ? <Txt s="bodyS" c="ink2">{subtitle}</Txt> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** Bell and avatar at the top of Home and of every module. */
function PersonActions() {
  const { t } = useT();
  const { unread, openNotifications, openProfile, initials } = useShell();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
      <IconButton icon="notifications-outline" label={unread ? t('Notifications, unread') : t('Notifications')} dot={unread > 0} onPress={openNotifications} />
      <PressableScale onPress={openProfile} accessibilityLabel={t('Profile')} hitSlop={2}><Avatar initials={initials} /></PressableScale>
    </View>
  );
}

/**
 * Header of a module's own tabs. With two or more modules it has the way back to
 * Home and the title opens the module switcher; with one module it has neither.
 */
export function ModuleHeader({ title, subtitle }) {
  const { t } = useT();
  const { modules, goHome, openSwitcher } = useShell();
  const many = modules.length > 1;
  const name = (
    <>
      <Txt s="titleL" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</Txt>
      {many ? <Icon name="chevron-down" size={20} /> : null}
    </>
  );
  return (
    <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.lg, gap: 4 }}>
      {many ? (
        <PressableScale onPress={goHome} accessibilityLabel={t('Home')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: SIZE.touch, alignSelf: 'flex-start' }}>
          <Icon name="chevron-back" size={20} c="accent" />
          <Txt s="label" c="accent">{t('Home')}</Txt>
        </PressableScale>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          {many ? (
            <PressableScale onPress={openSwitcher} accessibilityLabel={t('{{name}}, switch module', { name: title })} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>{name}</PressableScale>
          ) : <View style={{ flexDirection: 'row' }}>{name}</View>}
          {subtitle ? <Txt s="bodyS" c="ink2">{subtitle}</Txt> : null}
        </View>
        <PersonActions />
      </View>
    </View>
  );
}

/** Header of Home: avatar, today's date (and shift) above the name, bell. */
export function HomeHeader({ today, subtitle }) {
  const { t } = useT();
  const { name, initials, unread, openNotifications, openProfile } = useShell();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.lg }}>
      <PressableScale onPress={openProfile} accessibilityLabel={t('Profile')}><Avatar initials={initials} /></PressableScale>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt s="bodyS" c="ink3">{today}</Txt>
        <Txt s="title" accessibilityRole="header" numberOfLines={1}>{name}</Txt>
        {subtitle ? <Txt s="bodyS" c="ink3">{subtitle}</Txt> : null}
      </View>
      <IconButton icon="notifications-outline" label={unread ? t('Notifications, unread') : t('Notifications')} dot={unread > 0} onPress={openNotifications} />
    </View>
  );
}

/** Bottom tabs of a module. `tabs`: [{ name, label, icon }]. */
export function ModuleTabs({ tabs, active, onPress }) {
  const { c } = useTheme();
  const { t, direction, isRTL } = useT();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  // One bar slides to the chosen tab, as the segmented control's pill does. Until
  // the width is known the chosen tab draws its own bar, so the first frame is right.
  const [width, setWidth] = useState(0);
  const index = tabs.findIndex((tab) => tab.name === active);
  const x = useRef(new Animated.Value(Math.max(index, 0))).current;
  useEffect(() => {
    if (index < 0) return;
    if (reduced) x.setValue(index);
    else Animated.timing(x, { toValue: index, duration: 220, easing: EASE_IN_OUT, useNativeDriver: true }).start();
  }, [index, reduced, x]);
  const step = width ? (width - SPACE.sm * 2) / tabs.length : 0;
  const bar = { width: 28, height: 3, borderRadius: RADIUS.badge / 3, backgroundColor: c.accent };
  return (
    <View accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ direction, flexDirection: 'row', paddingHorizontal: SPACE.sm, paddingBottom: insets.bottom, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line }}>
      {step && index >= 0 ? <Animated.View pointerEvents="none" style={[bar, { position: 'absolute', top: 0, start: SPACE.sm + (step - 28) / 2, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, isRTL ? -step : step] }) }] }]} /> : null}
      {tabs.map((tab) => {
        const on = tab.name === active;
        return (
          <PressableScale key={tab.name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t(tab.label)} onPress={() => onPress(tab.name)} scaleTo={0.98} style={{ flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 4, paddingBottom: 6, minHeight: 66 }}>
            <View style={[bar, on && !step ? null : { backgroundColor: 'transparent' }]} />
            <View style={{ marginTop: 8 }}><Icon name={tab.icon} size={24} c={on ? 'accent' : 'ink3'} /></View>
            <Txt s={on ? 'badge' : 'caption'} c={on ? 'ink' : 'ink3'} align="center" maxFontSizeMultiplier={1.3} numberOfLines={1}>{t(tab.label)}</Txt>
          </PressableScale>
        );
      })}
    </View>
  );
}
