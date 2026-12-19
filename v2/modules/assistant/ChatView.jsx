/* eslint-disable react/prop-types */
import React, { useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import useReducedMotion from '../../../hooks/useReducedMotion';
import { useT } from '../../strings';
import { RADIUS, SIZE, SPACE, textStyle, useTheme } from '../../theme';
import { Appear, Banner, Button, Chip, Chips, Field, IconButton, ModuleHeader, Screen, SectionHead, Sheet, Txt } from '../../ui';
import { Message, Suggestions } from './Messages';

function Composer({ draft, onDraft, onSend, onMic, offline }) {
  const { c } = useTheme();
  const { t, isRTL } = useT();
  const [focused, setFocused] = useState(false);
  const ready = !!draft.trim() && !offline;
  return (
    <View style={{ paddingHorizontal: SPACE.gutter, paddingVertical: SPACE.md, backgroundColor: c.canvas }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: SIZE.field, paddingStart: 14, paddingEnd: 4, borderRadius: RADIUS.control, borderWidth: focused ? 1.5 : 1, borderColor: focused ? c.accent : c.lineStrong, backgroundColor: offline ? c.sunken : c.surface }}>
        <TextInput
          accessibilityLabel={t('Ask about sales, stock or staff…')}
          placeholder={t('Ask about sales, stock or staff…')}
          placeholderTextColor={c.ink3}
          selectionColor={c.accent}
          value={draft}
          onChangeText={onDraft}
          editable={!offline}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={ready ? onSend : undefined}
          returnKeyType="send"
          maxFontSizeMultiplier={2}
          style={[textStyle('body', isRTL), { flex: 1, minHeight: 48, paddingVertical: 0, lineHeight: undefined, color: c.ink, textAlign: isRTL ? 'right' : 'left' }]}
        />
        {onMic ? <IconButton kind="plain" icon="mic-outline" label={t('Speak your question')} onPress={onMic} disabled={offline} /> : null}
        <IconButton kind={ready ? 'accent' : 'plain'} icon="send-outline" label={t('Send')} onPress={onSend} disabled={!ready} />
      </View>
    </View>
  );
}

/**
 * Ids of the messages that show at once: whatever is on screen when a conversation opens is its
 * history. A message added to the conversation on screen (the question just sent, the thinking
 * card, the answer) is left out, so it arrives. A conversation is known by its first message; a
 * new chat that starts with only questions and the thinking card was just asked, not opened.
 */
function useHistory(messages) {
  const seen = useRef(null);
  const first = messages[0]?.id;
  if (!seen.current || first !== seen.current.first) {
    const asked = seen.current && seen.current.first === undefined && messages.every((m) => m.role === 'user' || m.kind === 'thinking');
    seen.current = { first, ids: new Set(asked ? [] : messages.map((m) => m.id)) };
  }
  return seen.current.ids;
}

/**
 * G1 to G5 and G9: one chat. Empty it shows the start (G1); with messages the list keeps the newest in view.
 * `onMic` is left out until audio exists, which hides the microphone.
 */
export default function ChatView({ messages, suggestions, draft, onDraft, onSend, onAsk, onMic, offline, onUp, onDown, tabbed, sheets }) {
  const { t } = useT();
  const list = useRef(null);
  const reduced = useReducedMotion();
  const history = useHistory(messages);
  const newest = messages[messages.length - 1];
  return (
    <>
      <Screen scroll={false} tabbed={tabbed} header={<ModuleHeader title={t('AI assistant')} subtitle={t('Ask about your business')} />}>
        <View style={{ flex: 1 }}>
          <Scroll list={list} smooth={!reduced && !!newest && !history.has(newest.id)}>
            {offline ? <Banner tone="offline" title={t('You’re offline')} body={t('The assistant needs a connection. Earlier answers on this screen stay readable.')} /> : null}
            {messages.length ? messages.map((message) => {
              const row = <Message key={message.id} message={message} onAsk={onAsk} onUp={() => onUp(message)} onDown={() => onDown(message)} />;
              return history.has(message.id) ? row : <Appear key={message.id}>{row}</Appear>;
            }) : (
              <>
                <View style={{ gap: SPACE.sm }}>
                  <Txt s="title" accessibilityRole="header">{t('What do you want to know?')}</Txt>
                  <Txt c="ink2">{t('Answers come from your company’s ERPNext, and only from what you’re allowed to see.')}</Txt>
                </View>
                <SectionHead title={t('Try asking')} />
                <Suggestions items={suggestions} onPick={onAsk} />
              </>
            )}
          </Scroll>
          <Composer draft={draft} onDraft={onDraft} onSend={onSend} onMic={onMic} offline={offline} />
        </View>
      </Screen>
      {sheets}
    </>
  );
}

/** Keeps the newest message in view: it scrolls there when a message arrives, and is simply there when a conversation opens. */
function Scroll({ list, smooth, children }) {
  return (
    <ScrollView ref={list} keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, paddingBottom: SPACE.lg, gap: SPACE.lg, flexGrow: 1 }} onContentSizeChange={() => list.current?.scrollToEnd({ animated: smooth })}>
      {children}
    </ScrollView>
  );
}

const REASONS = ['Wrong number', 'Wrong dates', 'Didn’t understand me', 'Too long'];

/** G8. */
export function FeedbackSheet({ visible, reason, onReason, note, onNote, onClose, onSend }) {
  const { t } = useT();
  return (
    <Sheet visible={visible} onClose={onClose} title={t('What was wrong?')}>
      <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.lg, gap: SPACE.lg }}>
        <Chips>{REASONS.map((label) => <Chip key={label} label={t(label)} on={reason === label} onPress={() => onReason(label)} />)}</Chips>
        <Field label={t('Tell us more')} hint={t('Optional. Your admin sees this with your question.')}>
          <NoteInput value={note} onChange={onNote} />
        </Field>
        <Button icon="send-outline" label={t('Send feedback')} disabled={!reason} onPress={onSend} />
      </View>
    </Sheet>
  );
}

function NoteInput({ value, onChange }) {
  const { c } = useTheme();
  const { t, isRTL } = useT();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ minHeight: SIZE.field, justifyContent: 'center', paddingHorizontal: 14, borderRadius: RADIUS.control, borderWidth: focused ? 1.5 : 1, borderColor: focused ? c.accent : c.lineStrong, backgroundColor: c.surface }}>
      <TextInput accessibilityLabel={t('Tell us more')} value={value} onChangeText={onChange} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholderTextColor={c.ink3} selectionColor={c.accent} maxFontSizeMultiplier={2} style={[textStyle('bodyM', isRTL), { minHeight: 50, paddingVertical: 0, lineHeight: undefined, color: c.ink, textAlign: isRTL ? 'right' : 'left' }]} />
    </View>
  );
}

const BARS = [6, 12, 20, 28, 36, 44, 30, 40, 24, 34, 16, 26, 12, 20, 8, 14, 6];

/**
 * G6. View only: reading the microphone needs an audio package that is not installed,
 * so this needs a native package and a new store build before a screen can open it.
 */
export function VoiceSheet({ visible, heard, onStop, onCancel }) {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <Sheet visible={visible} onClose={onCancel} title={t('Listening')}>
      <View style={{ paddingHorizontal: SPACE.gutter, paddingTop: SPACE.sm, paddingBottom: SPACE.lg, gap: SPACE.lg }}>
        <Txt s="title">{heard}</Txt>
        <Txt s="bodyS" c="ink2">{t('Speak in English or Arabic. You can edit the words before you send them.')}</Txt>
        <View accessible accessibilityLabel={t('Listening')} style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, direction: 'ltr' }}>
          {BARS.map((height, i) => <View key={i} style={{ width: 5, height, borderRadius: 3, backgroundColor: c.accent }} />)}
        </View>
        <Button icon="mic-outline" label={t('Stop')} onPress={onStop} />
        <Button kind="tertiary" label={t('Cancel')} onPress={onCancel} />
      </View>
    </Sheet>
  );
}
