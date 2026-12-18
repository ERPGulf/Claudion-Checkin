import { useSyncExternalStore } from 'react';

/**
 * Sample assistant data in one place. A real source replaces this file's body and
 * keeps the exports (docs/claudion-2/api/assistant.md). Texts of answers are what
 * the server would send, so they stay in English. Sample builds only.
 *
 * Message shapes:
 *   { id, role: 'user', text }
 *   { id, role: 'assistant', kind: 'text', text }
 *   { id, role: 'assistant', kind: 'number', label, value, unit, at, rateable }
 *   { id, role: 'assistant', kind: 'table', columns: [{ key, label, end }], rows, at }
 *   { id, role: 'assistant', kind: 'thinking' } | { …, kind: 'failed', suggestions }
 */
const ago = (days, hour, minute) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
};

export const SUGGESTIONS = [
  { icon: 'cash-outline', text: 'How much did we sell this month?' },
  { icon: 'briefcase-outline', text: 'Which projects go live next?' },
  { icon: 'cube-outline', text: 'Which items are running low?' },
  { icon: 'people-outline', text: 'Who is on leave today?' },
];
const RETRY = [
  { icon: 'cash-outline', text: 'How much did Gulf Star Foods order in November?' },
  { icon: 'cube-outline', text: 'How many steel pipes are in the main warehouse?' },
];

const SALES = (at) => [
  { kind: 'number', label: 'Sales in December, up to today', value: '482,350', unit: 'SAR', at, rateable: true },
  { kind: 'text', text: 'That is 6% more than the same days in November.' },
];
const PROJECTS = (at) => [
  { kind: 'text', text: 'Three projects go live in the next two months. Al Malqa Clinic is first.' },
  {
    kind: 'table', at,
    columns: [{ key: 'project', label: 'Project' }, { key: 'tasks', label: 'Tasks left', end: true }, { key: 'live', label: 'Go-live', end: true }],
    rows: [{ project: 'Al Malqa Clinic', tasks: '3', live: '20 Dec' }, { project: 'Desert Rose Trading', tasks: '5', live: '12 Jan' }, { project: 'Gulf Star Foods', tasks: '11', live: '2 Feb' }],
  },
];

let counter = 0;
const withIds = (parts, role = 'assistant') => parts.map((part) => ({ id: `m${++counter}`, role, ...part }));
const chat = (id, title, when, question, answer) => ({ id, title, when, messages: [...withIds([{ text: question }], 'user'), ...withIds(answer(when))] });

let state = {
  messages: [],
  conversations: [
    chat('c1', 'Sales this month', ago(0, 14, 31), 'How much did we sell this month?', SALES),
    chat('c2', 'Projects going live next', ago(0, 9, 12), 'Which projects go live next?', PROJECTS),
    { id: 'c3', title: 'Stock below minimum', when: ago(5, 11, 0), questions: 1, messages: [] },
    { id: 'c4', title: 'Overtime in November', when: ago(7, 16, 20), questions: 4, messages: [] },
  ],
  currentId: null,
};
const listeners = new Set();
const subscribe = (listener) => { listeners.add(listener); return () => listeners.delete(listener); };
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((listener) => listener()); };

export const useAssistant = () => useSyncExternalStore(subscribe, () => state);

/** Questions in a conversation; older ones come with a count and no messages. */
export const questionCount = (conversation) => conversation.questions ?? conversation.messages.filter((message) => message.role === 'user').length;

export function newConversation() { set({ messages: [], currentId: null }); }
export function openConversation(id) {
  const found = state.conversations.find((conversation) => conversation.id === id);
  if (found) set({ messages: found.messages, currentId: id });
}

// ponytail: keyword match stands in for the server; the real call returns the same shapes.
const resolve = (text, at) => {
  if (/sell|sales|revenue/i.test(text)) return SALES(at);
  if (/project|go live/i.test(text)) return PROJECTS(at);
  return [{ kind: 'failed', suggestions: RETRY }];
};

/** Shows `messages` and keeps them in the conversation they belong to (the first question names it). */
const show = (id, messages, title) => {
  const known = state.conversations.some((conversation) => conversation.id === id);
  const conversations = known
    ? state.conversations.map((conversation) => (conversation.id === id ? { ...conversation, messages } : conversation))
    : [{ id, title, when: new Date(), messages }, ...state.conversations];
  // An answer that arrives after the person opened another conversation stays in its own.
  set(id === state.currentId || !known ? { messages, conversations, currentId: id } : { conversations });
};

export function ask(text) {
  const question = String(text || '').trim();
  if (!question || state.messages.some((message) => message.kind === 'thinking')) return;
  const id = state.currentId || `c${++counter}`;
  const [thinking] = withIds([{ kind: 'thinking' }]);
  const [user] = withIds([{ text: question }], 'user');
  show(id, [...state.messages, user, thinking], question);
  setTimeout(() => {
    const kept = state.conversations.find((conversation) => conversation.id === id).messages.filter((message) => message.id !== thinking.id);
    show(id, [...kept, ...withIds(resolve(question, new Date()))], question);
  }, 1500);
}

/** `kind` is 'up' or 'down'; `reasons` and `note` only come with 'down'. Sample: kept in memory. */
export function sendFeedback(id, kind, reasons = [], note = '') {
  show(state.currentId, state.messages.map((message) => (message.id === id ? { ...message, feedback: { kind, reasons, note } } : message)));
}
