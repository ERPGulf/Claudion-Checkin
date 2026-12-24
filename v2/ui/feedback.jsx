/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, View } from 'react-native';
import BottomSheet from '../../components/common/BottomSheet';
import PressableScale from '../../components/common/PressableScale';
import { RADIUS, SIZE, SPACE, shadow, textStyle, useTheme } from '../theme';
import { useT } from '../strings';
import { Button } from './buttons';
import { Card, ListRow } from './cards';
import Icon, { Tile } from './Icon';
import { Appear, useAppear, usePulse } from './motion';
import Txt from './Txt';

/** Bottom sheet in 2.0 colours. `footer` is the sticky action area. */
export function Sheet({ visible, onClose, title, subtitle, children, footer, maxHeightRatio = 0.9 }) {
  const { c } = useTheme();
  const { t, isRTL } = useT();
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      closeLabel={t('Close')}
      maxHeightRatio={maxHeightRatio}
      skin={{ surface: c.surface, scrim: c.scrim, grip: c.lineStrong, text: c.ink, textMuted: c.ink2, radius: RADIUS.hero, title: textStyle('title', isRTL), subtitle: textStyle('bodyS', isRTL) }}
    >
      {children}
      {footer ? <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.md, borderTopWidth: 1, borderTopColor: c.line, gap: SPACE.sm }}>{footer}</View> : null}
    </BottomSheet>
  );
}

/** Pick one value. `options`: [{ value, label, meta, icon }]. */
export function OptionSheet({ visible, onClose, title, options, value, onSelect }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <Animated.ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
        {options.map((option, i) => (
          <ListRow key={String(option.value)} icon={option.icon} title={option.label} meta={option.meta} selected={option.value === value} last={i === options.length - 1} chevron={false} end={option.value === value ? <Icon name="checkmark" size={20} c="accent" /> : null} onPress={() => { onSelect(option.value); onClose(); }} />
        ))}
      </Animated.ScrollView>
    </Sheet>
  );
}

/** Decision that stops the flow. `confirm` and `cancel`: { label, onPress, kind, loading }. */
export function Dialog({ visible, icon, tone = 'warn', title, body, confirm, cancel, children }) {
  const { c } = useTheme();
  const { direction } = useT();
  // The Modal fades; the card also grows from 96 % each time it opens, so it arrives rather than appears.
  const [opens, setOpens] = useState(0);
  useEffect(() => { if (visible) setOpens((n) => n + 1); }, [visible]);
  const enter = useAppear(opens, { rise: 0, scale: 0.96 });
  return (
    <Modal transparent visible={!!visible} animationType="fade" onRequestClose={cancel?.onPress} statusBarTranslucent>
      <View style={{ direction, flex: 1, justifyContent: 'center', padding: SPACE.xxl }}>
        <Pressable onPress={cancel?.onPress} accessible={false} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: c.scrim, opacity: 0.5 }} />
        <Animated.View accessibilityViewIsModal style={[{ borderRadius: RADIUS.hero, backgroundColor: c.surface, padding: SPACE.xl, gap: SPACE.lg }, { transform: enter.transform }, shadow(c, 'overlay')]}>
          {icon ? <Tile icon={icon} tone={tone} size={44} iconSize={22} /> : null}
          <View style={{ gap: SPACE.sm }}>
            <Txt s="title" accessibilityRole="header">{title}</Txt>
            {body ? <Txt c="ink2">{body}</Txt> : null}
          </View>
          {children}
          <View style={{ flexDirection: 'row', gap: SPACE.md }}>
            {cancel ? <Button size="M" kind="secondary" label={cancel.label} onPress={cancel.onPress} style={{ flex: 1 }} /> : null}
            {confirm ? <Button size="M" kind={confirm.kind || 'dark'} label={confirm.label} onPress={confirm.onPress} loading={confirm.loading} style={{ flex: 1 }} /> : null}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Nothing here yet, or nothing matches. */
export function Empty({ icon, title, body, action, onAction, card = true }) {
  const content = (
    <View style={{ alignItems: 'flex-start', gap: SPACE.md }}>
      {icon ? <Tile icon={icon} tone="neutral" size={44} iconSize={22} /> : null}
      <View style={{ gap: SPACE.sm }}>
        <Txt s="headline">{title}</Txt>
        {body ? <Txt s="bodyS" c="ink2">{body}</Txt> : null}
      </View>
      {action ? <Button size="M" kind="secondary" label={action} onPress={onAction} /> : null}
    </View>
  );
  return card ? <Card>{content}</Card> : content;
}

/** Could not load. Never put a server message in `body`. */
export function LoadError({ title, body, onRetry }) {
  const { t } = useT();
  return <Empty icon="cloud-offline-outline" title={title || t("This didn't load")} body={body || t('Check your connection and try again.')} action={onRetry ? t('Try again') : undefined} onAction={onRetry} />;
}

/** Large centred outcome of a flow. The tile settles in first, then the words, so the outcome is read before the text. */
export function Result({ icon = 'checkmark-circle-outline', tone = 'ok', title, body, children }) {
  return (
    <View style={{ alignItems: 'center', gap: SPACE.lg, paddingTop: 48, paddingBottom: SPACE.lg }}>
      <Appear rise={0} scale={0.88} duration={260}><Tile icon={icon} tone={tone} size={64} iconSize={34} /></Appear>
      <Appear rise={6} duration={320} style={{ gap: SPACE.sm, alignItems: 'center' }}>
        <Txt s="title" align="center" accessibilityRole="header">{title}</Txt>
        {body ? <Txt c="ink2" align="center">{body}</Txt> : null}
      </Appear>
      {children}
    </View>
  );
}

/** Grey bar while loading. Still when the person asked for less motion. */
export function Bone({ width = '100%', height = 14, radius = 6, style }) {
  const { c } = useTheme();
  const pulse = usePulse();
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: c.sunken, opacity: pulse }, style]} />;
}

/** Loading card of list rows. */
export function SkeletonList({ rows = 4 }) {
  const { t } = useT();
  return (
    <Card flush>
      <View accessible accessibilityLabel={t('Loading')} style={{ padding: SPACE.lg, gap: SPACE.gutter }}>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: SPACE.md, alignItems: 'center' }}>
            <Bone width={36} height={36} radius={RADIUS.tile} />
            <View style={{ flex: 1, gap: SPACE.sm }}><Bone width="62%" /><Bone width="40%" height={12} /></View>
          </View>
        ))}
      </View>
    </Card>
  );
}

const TOASTS = {
  success: ['ok', 'checkmark', 'onAccent'],
  info: ['action', 'information', 'onAction'],
  warn: ['warn', 'warning-outline', 'onAccent'],
  error: ['alert', 'alert', 'onAccent'],
  notificationToast: ['action', 'notifications-outline', 'onAction'],
  announcementToast: ['action', 'megaphone-outline', 'onAction'],
};

/** True while the simple design's full-page tick is up: it already says what a success toast would say. Other toasts always show. */
export const tickShowing = { current: false };

/** Toast body. Screens call `Toast.show({ type, text1, text2, props: { action } })`. */
export function ToastBody({ type = 'info', text1, text2, onPress, hide, props, isVisible = true }) {
  const { c } = useTheme();
  const { direction } = useT();
  // Decided while it shows, so it doesn't flash up on its way out after the tick has gone.
  const covered = useRef(false);
  if (isVisible) covered.current = type === 'success' && tickShowing.current;
  if (covered.current) return null;
  const [bg, icon, fg] = TOASTS[type] || TOASTS.info;
  return (
    <View style={{ direction, alignSelf: 'stretch', paddingHorizontal: SPACE.gutter }}>
      <View accessibilityRole="alert" style={[{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 64, paddingHorizontal: 14, paddingVertical: SPACE.md, borderRadius: RADIUS.toast, backgroundColor: c.brand }, shadow(c, 'overlay')]}>
        <Tile icon={icon} size={32} iconSize={18} bg={bg} fg={fg} />
        {/* A sibling of the action, not its parent, so both can be reached by a screen reader. */}
        <PressableScale onPress={onPress || hide} scaleTo={1} accessibilityLabel={[text1, text2].filter(Boolean).join('. ')} style={{ flex: 1, gap: 2, justifyContent: 'center' }}>
          {text1 ? <Txt s="label" c="onDark">{text1}</Txt> : null}
          {text2 ? <Txt s="bodyS" c="onDark2">{text2}</Txt> : null}
        </PressableScale>
        {props?.action ? <PressableScale onPress={props.onAction} accessibilityLabel={props.action} style={{ minHeight: SIZE.touch, justifyContent: 'center' }}><Txt s="label" c="accentBright">{props.action}</Txt></PressableScale> : null}
      </View>
    </View>
  );
}

export const toastConfig = Object.fromEntries(Object.keys(TOASTS).map((type) => [type, (params) => <ToastBody {...params} type={type} />]));
