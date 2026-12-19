/* eslint-disable react/prop-types */
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Banner, Button, Card, Header, Icon, LoadError, Result, Screen, SectionHead, Sheet, SkeletonList, Status, Glyph, Txt, Reveal } from '../../ui';

const PAGE = 40;

function NotificationRow({ item, last, onPress }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <>
      <PressableScale onPress={() => onPress(item.source)} scaleTo={0.99} accessibilityLabel={[item.unread && t('New'), item.title, item.meta].filter(Boolean).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, minHeight: 60, paddingHorizontal: SPACE.lg, paddingVertical: SPACE.md }}>
        <Glyph icon={item.icon} tone={item.tone} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt s="bodyM">{item.title}</Txt>
          {item.meta ? <Txt s="bodyS" c="ink3" numberOfLines={3}>{item.meta}</Txt> : null}
        </View>
        {item.unread ? <Status tone="accent" label={t('New')} style={{ alignSelf: 'center' }} /> : null}
        <Icon name="chevron-forward" size={16} c="ink3" />
      </PressableScale>
      {last ? null : <View style={{ height: 1, marginStart: 64, backgroundColor: c.line }} />}
    </>
  );
}

/** `opened`: { title, body, foot, action } of the notification shown in the sheet, or null. */
export default function NotificationsView({ groups, unread, loading, error, refreshing, onRefresh, onBack, onOpen, opened, onClose, onAction }) {
  const { t } = useT();
  // ponytail: the server sends the whole inbox at once, so rows are added in
  // pages instead of a virtual list. Use a SectionList if inboxes get huge.
  const [limit, setLimit] = useState(PAGE);
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  let left = limit;
  const shown = groups.map((group) => {
    const items = group.items.slice(0, Math.max(0, left));
    left -= items.length;
    return { ...group, items };
  }).filter((group) => group.items.length);

  // The sheet slides out after `opened` is cleared; keep its text until then.
  const lastOpened = useRef(null);
  if (opened) lastOpened.current = opened;
  const note = opened || lastOpened.current;

  return (
    <>
      <Screen header={<Header title={t('Notifications')} subtitle={unread ? t('{{count}} new', { count: unread }) : undefined} onBack={onBack} />} refreshing={refreshing} onRefresh={onRefresh}>
        {error && total ? <Banner tone="warn" title={t('Couldn’t refresh')} body={t('These are the notifications from before. Pull down to try again.')} /> : null}
        {loading ? <SkeletonList rows={5} /> : total ? (
          <Reveal style={{ gap: SPACE.lg }}>
            {shown.map((group) => (
              <View key={group.title} style={{ gap: 10 }}>
                <SectionHead title={group.title} count={group.unread ? t('{{count}} new', { count: group.unread }) : undefined} />
                <Card flush style={{ paddingVertical: SPACE.xs }}>
                  {group.items.map((item, i) => <NotificationRow key={item.key} item={item} last={i === group.items.length - 1} onPress={onOpen} />)}
                </Card>
              </View>
            ))}
            {total > limit ? <Button kind="secondary" label={t('Show older')} onPress={() => setLimit(limit + PAGE)} /> : null}
          </Reveal>
        ) : error ? <Reveal><LoadError onRetry={onRefresh} /></Reveal> : (
          <Result icon="notifications-outline" tone="brand" title={t('No notifications yet')} body={t('Automatic check-ins, answers to your requests and sign-in questions show up here.')} />
        )}
      </Screen>
      <Sheet visible={!!opened} onClose={onClose} title={note?.title}>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, gap: SPACE.lg, paddingTop: SPACE.xs }}>
          {note?.body ? <Txt c="ink2">{note.body}</Txt> : null}
          {note?.foot ? <Txt s="bodyS" c="ink3">{note.foot}</Txt> : null}
          <View style={{ gap: SPACE.sm }}>
            {note?.action ? <Button label={note.action} icon="arrow-forward" onPress={onAction} /> : null}
            <Button kind="tertiary" label={t('Close')} onPress={onClose} />
          </View>
        </ScrollView>
      </Sheet>
    </>
  );
}
