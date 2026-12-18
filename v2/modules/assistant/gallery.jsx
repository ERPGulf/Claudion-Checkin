/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import Frame from '../../gallery/Frame';
import ChatView, { FeedbackSheet, VoiceSheet } from './ChatView';
import ConversationsView from './ConversationsView';
import { SUGGESTIONS, useAssistant } from './data';

const noop = () => {};
const TABS = [
  { name: 'Ask', label: 'Ask', icon: 'sparkles-outline' },
  { name: 'Conversations', label: 'Conversations', icon: 'chatbubble-ellipses-outline' },
];
const at = new Date(new Date().setHours(14, 31, 0, 0));
const user = (text) => ({ id: 'u', role: 'user', text });
const reply = (parts) => parts.map((part, i) => ({ id: `a${i}`, role: 'assistant', ...part }));
const sales = [user('How much did we sell this month?')];
const salesCard = { kind: 'number', label: 'Sales in December, up to today', value: '482,350', unit: 'SAR', at };

function Chat({ messages = [], draft = '', offline, rate, voice, sheet }) {
  const [text, setText] = useState(draft);
  const [reason, setReason] = useState('Wrong number');
  const [note, setNote] = useState('Credit notes should be taken off.');
  return (
    <Frame person="khalid" tabs={TABS} active="Ask">
      <ChatView
        tabbed messages={messages} suggestions={SUGGESTIONS} draft={text} onDraft={setText} onSend={noop} onAsk={noop} onMic={noop} offline={offline} onUp={noop} onDown={noop}
        sheets={sheet ? <FeedbackSheet visible reason={reason} onReason={setReason} note={note} onNote={setNote} onClose={noop} onSend={noop} /> : voice ? <VoiceSheet visible heard="How many steel pipes are in the main…" onStop={noop} onCancel={noop} /> : null}
      />
    </Frame>
  );
}

function Conversations() {
  const [query, setQuery] = useState('');
  const { conversations } = useAssistant();
  return <Frame person="khalid" tabs={TABS} active="Conversations"><ConversationsView tabbed conversations={conversations} query={query} onQuery={setQuery} onOpen={noop} onNew={noop} /></Frame>;
}

export default {
  G1: () => <Chat />,
  G2: () => <Chat messages={[...sales, ...reply([{ kind: 'thinking' }])]} />,
  G3: () => <Chat messages={[...sales, ...reply([salesCard, { kind: 'text', text: 'That is 6% more than the same days in November.' }])]} />,
  G4: () => (
    <Chat
      draft="And who leads each one?"
      messages={[user('Which projects go live next?'), ...reply([
        { kind: 'text', text: 'Three projects go live in the next two months. Al Malqa Clinic is first.' },
        { kind: 'table', at, columns: [{ key: 'p', label: 'Project' }, { key: 't', label: 'Tasks left', end: true }, { key: 'l', label: 'Go-live', end: true }], rows: [{ p: 'Al Malqa Clinic', t: '3', l: '20 Dec' }, { p: 'Desert Rose Trading', t: '5', l: '12 Jan' }, { p: 'Gulf Star Foods', t: '11', l: '2 Feb' }] },
      ])]}
    />
  ),
  G5: () => <Chat messages={[user('What about the thing from last time?'), ...reply([{ kind: 'failed', suggestions: [{ icon: 'cash-outline', text: 'How much did Gulf Star Foods order in November?' }, { icon: 'cube-outline', text: 'How many steel pipes are in the main warehouse?' }] }])]} />,
  G6: () => <Chat voice />,
  G7: Conversations,
  G8: () => <Chat sheet messages={[...sales, ...reply([{ ...salesCard, rateable: true }])]} />,
  G9: () => <Chat offline messages={[...sales, ...reply([salesCard])]} />,
};
