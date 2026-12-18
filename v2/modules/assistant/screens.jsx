import React, { useEffect, useRef, useState } from 'react';
import { useNetInfo } from '@react-native-community/netinfo';
import { useNavigation, useRoute } from '@react-navigation/native';
import ChatView, { FeedbackSheet } from './ChatView';
import ConversationsView from './ConversationsView';
import { SUGGESTIONS, ask, newConversation, openConversation, sendFeedback, useAssistant } from './data';

/** The Ask tab. A `question` route param is asked once when the screen opens. */
export function Ask(props) {
  const { messages } = useAssistant();
  const { params } = useRoute();
  const offline = useNetInfo().isConnected === false;
  const [draft, setDraft] = useState('');
  const [rating, setRating] = useState(null);
  const [reason, setReason] = useState(null);
  const [note, setNote] = useState('');
  const asked = useRef();

  useEffect(() => {
    if (params?.question && params.question !== asked.current && !offline) { asked.current = params.question; newConversation(); ask(params.question); }
  }, [params?.question, offline]);

  const send = () => { if (!offline) { ask(draft); setDraft(''); } };
  const close = () => { setRating(null); setReason(null); setNote(''); };
  return (
    <ChatView
      {...props}
      messages={messages}
      suggestions={SUGGESTIONS}
      draft={draft}
      onDraft={setDraft}
      onSend={send}
      onAsk={(text) => { if (!offline) ask(text); }}
      offline={offline}
      onUp={(message) => sendFeedback(message.id, 'up')}
      onDown={setRating}
      sheets={<FeedbackSheet visible={!!rating} reason={reason} onReason={setReason} note={note} onNote={setNote} onClose={close} onSend={() => { sendFeedback(rating.id, 'down', [reason], note); close(); }} />}
    />
  );
}

export function Conversations(props) {
  const navigation = useNavigation();
  const { conversations } = useAssistant();
  const [query, setQuery] = useState('');
  return (
    <ConversationsView
      {...props}
      conversations={conversations}
      query={query}
      onQuery={setQuery}
      onOpen={(conversation) => { openConversation(conversation.id); navigation.navigate('Ask'); }}
      onNew={() => { newConversation(); navigation.navigate('Ask'); }}
    />
  );
}
