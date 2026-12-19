/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import useOfflineStatus from '../../../hooks/useOfflineStatus';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { describeOfflineStatusForA11y, OFFLINE_PHASE } from '../../../utils/offlineStatus';
import { useT } from '../../strings';
import { useTheme } from '../../theme';
import { EASE_OUT, Icon, useAppear } from '../../ui';
import SyncSheet from '../requests/SyncSheet';
import Notice from './Notice';
import { OFFLINE_RULE } from './views';

const TONES = { warning: ['warnTint', 'warn'], info: ['accentSurface', 'accent'], success: ['okTint', 'ok'], error: ['alertTint', 'alert'] };

/** One state of hooks/useOfflineStatus. `onPress` only where there is something to open. */
export function OfflineNoticeView({ phase, content, pending, onPress }) {
  const { c } = useTheme();
  const { t } = useT();
  const reduced = useReducedMotion();
  const offline = phase === OFFLINE_PHASE.OFFLINE;
  const [bg, fg] = offline ? ['sunken', 'ink2'] : TONES[content.tone];
  const title = offline ? t('You’re offline') : content.title;
  const body = offline ? (pending ? t('{{count}} punch waiting to send', { count: pending }) : t(OFFLINE_RULE)) : content.subtitle;
  const label = describeOfflineStatusForA11y({ title, subtitle: body });
  const notice = (
    <Notice
      bg={bg}
      leading={<Icon name={content.icon} size={20} c={fg} />}
      title={title}
      body={body}
      end={phase === OFFLINE_PHASE.SYNCING && !reduced ? <ActivityIndicator size="small" color={c[fg]} /> : onPress ? <Icon name="chevron-forward" size={16} c="ink3" /> : null}
    />
  );
  if (!onPress) return <View accessible accessibilityRole={Platform.OS === 'ios' ? 'text' : 'alert'} accessibilityLabel={label} accessibilityLiveRegion="polite">{notice}</View>;
  return <PressableScale onPress={onPress} scaleTo={0.99} accessibilityLabel={label} accessibilityHint={t('Opens the details')}>{notice}</PressableScale>;
}

/**
 * Same states and rules as components/common/OfflineBanner.jsx. Touches pass
 * through unless there is something to open, and the last words stay while it fades.
 */
export default function OfflineNotice() {
  const { visible, phase, content, online, actionable, pendingCount, loadUnresolvedRows } = useOfflineStatus();
  const reduced = useReducedMotion();
  const [sheet, setSheet] = useState({ open: false, rows: [] });
  const [rendered, setRendered] = useState(visible);
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const last = useRef(null);
  if (content) last.current = { phase, content, pending: pendingCount };
  // Offline, sending, all sent: a new phase fades in, as a Banner does when its tone changes. A new count does not.
  const change = useAppear(last.current?.phase, { rise: 0 });

  useEffect(() => {
    if (visible) setRendered(true);
    const animation = Animated.timing(progress, { toValue: visible ? 1 : 0, duration: visible ? 220 : 180, easing: EASE_OUT, useNativeDriver: true });
    animation.start(({ finished }) => { if (finished && !visible) setRendered(false); });
    return () => animation.stop();
  }, [progress, visible]);

  // Read when opened: the rows change underneath and the sheet is rare.
  const open = async () => setSheet({ open: true, rows: await loadUnresolvedRows() });
  const slide = reduced ? 0 : 8;
  return (
    <>
      {rendered && last.current ? (
        <Animated.View pointerEvents={actionable ? 'auto' : 'none'} style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [slide, 0] }) }] }}>
          <Animated.View style={change}><OfflineNoticeView {...last.current} onPress={actionable ? open : undefined} /></Animated.View>
        </Animated.View>
      ) : null}
      <SyncSheet visible={sheet.open} onClose={() => setSheet(({ rows }) => ({ open: false, rows }))} rows={sheet.rows} online={online} />
    </>
  );
}
