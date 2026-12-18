/* eslint-disable react/prop-types */
import React from 'react';
import { formatClock, formatDay } from '../../format';
import { useT } from '../../strings';
import { Button, Card, Empty, ListRow, ModuleHeader, Screen, SearchField, SectionHead } from '../../ui';
import { questionCount } from './data';

const DAY = 86400000;
const startOf = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** G7. */
export default function ConversationsView({ conversations, query, onQuery, onOpen, onNew, tabbed, now = new Date() }) {
  const { t, language } = useT();
  const wanted = query.trim().toLowerCase();
  const shown = conversations.filter((conversation) => conversation.title.toLowerCase().includes(wanted));
  const groups = [['Today', (age) => age < 1], ['Last week', (age) => age >= 1 && age < 8], ['Earlier', (age) => age >= 8]]
    .map(([title, within]) => [title, shown.filter((conversation) => within((startOf(now) - startOf(conversation.when)) / DAY)).sort((a, b) => b.when - a.when)])
    .filter(([, items]) => items.length);
  return (
    <Screen tabbed={tabbed} header={<ModuleHeader title={t('AI assistant')} subtitle={t('Conversations')} />}>
      <SearchField placeholder={t('Search conversations')} value={query} onChangeText={onQuery} />
      {groups.length ? groups.map(([title, items]) => (
        <React.Fragment key={title}>
          <SectionHead title={t(title)} />
          <Card flush>
            {items.map((conversation, i) => {
              const count = questionCount(conversation);
              const when = startOf(conversation.when) === startOf(now) ? formatClock(conversation.when) : formatDay(conversation.when, language, { weekday: true });
              return <ListRow key={conversation.id} icon="chatbubble-ellipses-outline" title={conversation.title} meta={`${t('{{count}} questions', { count })} · ${when}`} last={i === items.length - 1} onPress={() => onOpen(conversation)} />;
            })}
          </Card>
        </React.Fragment>
      )) : <Empty icon="chatbubble-ellipses-outline" title={t('No conversations')} body={t('Questions you ask appear here.')} />}
      <Button icon="add" label={t('New question')} onPress={onNew} />
    </Screen>
  );
}
