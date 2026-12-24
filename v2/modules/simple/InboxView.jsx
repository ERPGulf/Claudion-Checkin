/* eslint-disable react/prop-types */
import React, { useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet } from '../../ui';
import { Bar, Btn, M, On, Page, PLATES, Press, Scroll, Sign, Stop, T, useKit } from './kit';

/** The server's `type` of a message (modules/profile/notifications.js) and its sign. */
const SIGNS = { attendance: 'clock', leave: 'plane', expense: 'receipt', expenseclaim: 'receipt', salary: 'money', meeting: 'people', announcement: 'notice', system: 'settings' };
const signOf = ({ kind }) => SIGNS[kind] || 'bell';
const PAGE = 40;

/** New ones are bold and say so; an old one is only a line to look back at. */
function Message({ item, onPress }) {
  const { c, t } = useKit();
  return (
    <Press scaleTo={0.99} onPress={onPress} accessibilityLabel={[item.unread && t('New'), item.title, item.when, item.text].filter(Boolean).join(', ')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, paddingVertical: 10, borderTopWidth: 2, borderTopColor: c.line }}>
      <Sign name={signOf(item)} size={38} c={item.unread ? 'ink' : 'soft'} />
      <View style={{ flex: 1 }}>
        <T s="word" w={item.unread ? 7 : 5} numberOfLines={2}>{item.title}</T>
        {item.text ? <T c="soft" numberOfLines={2}>{item.text}</T> : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        {item.when ? <T c="soft">{item.when}</T> : null}
        {item.unread ? <View style={{ borderRadius: 8, backgroundColor: c.go, paddingHorizontal: 8, paddingBottom: 2 }}><T w={7} c="onGo" maxFontSizeMultiplier={1.2}>{t('New')}</T></View> : null}
      </View>
    </Press>
  );
}

/** Messages for this person. Props of profile/NotificationsView; the words of a message are the server's own. */
export default function InboxView({ groups, loading, error, refreshing, onRefresh, onBack, onOpen, opened, onClose, onAction }) {
  const { t } = useKit();
  const { bottom } = useSafeAreaInsets();
  const [limit, setLimit] = useState(PAGE);
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  let left = limit;
  const shown = groups.map((group) => {
    const items = group.items.slice(0, Math.max(0, left));
    left -= items.length;
    return { ...group, items };
  }).filter((group) => group.items.length);

  // The sheet slides out after `opened` is cleared; keep its text until then.
  const last = useRef(null);
  if (opened) last.current = opened;
  const note = opened || last.current;
  const [sign, name] = note?.action ? PLATES[note.kind === 'attendance' ? 'days' : 'asked'] : [];

  return (
    <>
      <Page>
        <Bar title={t('Notifications')} onBack={onBack} />
        <Scroll refreshing={refreshing} onRefresh={onRefresh} style={{ paddingBottom: Math.max(16, bottom), gap: 18 }}>
          {error ? <Stop title={t(total ? 'Couldn’t refresh' : "This didn't load")} body={t('Check your connection and try again.')} action={t('Try again')} onAction={onRefresh} /> : null}
          {loading ? <T s="word" c="soft">{t('Wait a moment')}</T> : null}
          {!loading && !error && !total ? (
            <View accessible style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
              <Sign name="bell" size={96} c="soft" />
              <T s="big" w={7} align="center" style={{ alignSelf: 'stretch' }}>{t('No notifications yet')}</T>
            </View>
          ) : null}
          {shown.map((group) => (
            <View key={group.title} style={{ gap: 6 }}>
              <T s="word" w={7} accessibilityRole="header">{group.title}</T>
              <View>{group.items.map((item) => <Message key={item.key} item={item} onPress={() => onOpen(item.source)} />)}</View>
            </View>
          ))}
          {total > limit ? <Btn sign="list" word={t('Show older')} onPress={() => setLimit(limit + PAGE)} /> : null}
        </Scroll>
      </Page>
      <On>
        <Sheet visible={!!opened} onClose={onClose}>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: M, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Sign name={signOf(note || {})} size={56} /><T s="big" w={7} accessibilityRole="header" style={{ flex: 1 }}>{note?.title}</T></View>
            {note?.body ? <T s="word">{note.body}</T> : null}
            {note?.foot ? <T c="soft">{note.foot}</T> : null}
          </ScrollView>
          <View style={{ paddingHorizontal: M, paddingTop: 18, paddingBottom: 8, gap: 12 }}>
            {sign ? <Btn strong sign={sign} word={t(name)} onPress={onAction} /> : null}
            <Btn sign="cross" word={t('Close')} onPress={onClose} />
          </View>
        </Sheet>
      </On>
    </>
  );
}
