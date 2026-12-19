/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Button, Card, CardHead, HoldButton, HomeHeader, Icon, Priority, Punch, Reveal, Screen, SectionHead, Status, Tile, Txt } from '../../ui';

const half = { flex: 1, paddingHorizontal: 6, gap: SPACE.sm };

/** Row inside a card that already has its own padding. */
function Line({ leading, title, meta, metaTone = 'ink3', end, divider }) {
  const { c } = useTheme();
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md, borderBottomWidth: divider ? 1 : 0, borderBottomColor: c.line }}>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt s="bodyM">{title}</Txt>
        <Txt s="bodyS" c={metaTone}>{meta}</Txt>
      </View>
      {end}
    </View>
  );
}

function NeedsYou({ request, overdue, go }) {
  const { t } = useT();
  const items = [
    request && (
      <Card key="request" style={{ paddingVertical: 14, gap: SPACE.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
          <Tile icon="shield-checkmark-outline" tone="warn" />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt s="headline">{request.title}</Txt>
            <Txt s="bodyS" c="ink2">{request.meta}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
          <Button size="M" kind="secondary" label={t('Deny')} onPress={() => go('Sign-in request', { id: request.id, answer: 'denied' })} style={half} />
          <HoldButton size="M" kind="dark" label={t('Hold to approve')} action={t('Approve')} onConfirm={() => go('Sign-in request', { id: request.id, answer: 'approved' })} style={half} />
        </View>
      </Card>
    ),
    overdue && (
      <PressableScale key="overdue" onPress={() => go('Task detail', { id: overdue.id })} scaleTo={0.99} accessibilityLabel={`${overdue.title}, ${overdue.meta}`}>
        <Card style={{ paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: SPACE.md }}>
          <Tile icon="alert-circle-outline" tone="alert" />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt s="headline">{overdue.title}</Txt>
            <Txt s="bodyS" c="ink2">{overdue.meta}</Txt>
          </View>
          <Icon name="chevron-forward" size={20} c="ink3" />
        </Card>
      </PressableScale>
    ),
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <View style={{ gap: 10 }}>
      <SectionHead title={t('Needs you')} count={items.length} />
      {items}
    </View>
  );
}

function Assistant({ questions = [], go }) {
  const { t } = useT();
  const { c } = useTheme();
  const open = (question) => go('AI assistant', { screen: 'Ask', params: question ? { question } : undefined });
  return (
    <>
      <PressableScale onPress={() => open()} scaleTo={0.99} accessibilityLabel={t('Ask about sales, stock or staff…')} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingHorizontal: 14, paddingVertical: SPACE.sm, borderRadius: RADIUS.control, backgroundColor: c.sunken }}>
        <Txt c="ink3" numberOfLines={1} style={{ flex: 1 }}>{t('Ask about sales, stock or staff…')}</Txt>
        <Icon name="send-outline" size={20} c="accent" />
      </PressableScale>
      <View>
        {questions.map((question) => (
          <PressableScale key={question} onPress={() => open(question)} scaleTo={0.99} accessibilityLabel={question} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="sparkles-outline" size={16} c="accent" />
            <Txt s="bodyS" c="ink2" style={{ flex: 1 }}>{question}</Txt>
          </PressableScale>
        ))}
      </View>
    </>
  );
}

function Tasks({ tasks = [] }) {
  return (
    <View style={{ marginTop: -10 }}>
      {tasks.map((task, i) => (
        <Line key={task.title} leading={<View style={{ minWidth: 96 }}><Priority level={task.level} /></View>} title={task.title} meta={task.meta} metaTone={task.soon ? 'warn' : 'ink3'} divider={i < tasks.length - 1} />
      ))}
    </View>
  );
}

function Hr({ rows, notice, canLeave, canExpense, go }) {
  const { t } = useT();
  // The requests load after the rest of Home has drawn: when they arrive they fade in rather than pop
  // (Reveal stays still for rows already there on the first draw).
  const lines = rows.map((row, i) => <Line key={row.key} title={row.title} meta={row.meta} end={<Status {...row.status} style={{ alignSelf: 'center' }} />} divider={!!notice || i < rows.length - 1} />);
  return (
    <>
      {rows.length || notice ? (
        <View style={{ marginTop: -10 }}>
          {rows.length ? <Reveal>{lines}</Reveal> : null}
          {notice ? <Line leading={<Icon name="megaphone-outline" size={20} c="ink2" />} title={notice.title} meta={notice.meta} /> : null}
        </View>
      ) : null}
      {canLeave || canExpense ? (
        <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
          {canLeave ? <Button size="M" kind="secondary" icon="airplane-outline" label={t('Request leave')} onPress={() => go('Leave request')} style={half} /> : null}
          {canExpense ? <Button size="M" kind="secondary" icon="receipt-outline" label={t('Claim expense')} onPress={() => go('Expense claim')} style={half} /> : null}
        </View>
      ) : null}
    </>
  );
}

const BODY = {
  attendance: function Attendance({ punch, go }) {
    const { c } = useTheme();
    // On a white card the check-out button is `brand`; the kit's tone is for the teal card.
    return <Punch {...punch} onPress={() => go('Attendance action')} />;
  },
  assistant: Assistant,
  implementor: Tasks,
  stock: function Scan({ go }) {
    const { t } = useT();
    return <Button kind="secondary" icon="barcode-outline" label={t('Scan item')} onPress={() => go('Scan item')} />;
  },
  hr: Hr,
};

/**
 * Home of a person with two or more modules: one card per module, in the order
 * of `modules`. `cards[key]` holds what the card shows; `go(route)` opens it.
 */
export default function HomeView({ greeting, modules, cards, go }) {
  const { t } = useT();
  return (
    <Screen header={<HomeHeader greeting={greeting} />}>
      <NeedsYou request={cards.twofactor?.request} overdue={cards.implementor?.overdue} go={go} />
      {modules.map((module) => {
        const card = cards[module.key] || {};
        const Body = BODY[module.key];
        return (
          <Card key={module.key} style={{ gap: 14 }}>
            <CardHead icon={module.icon} title={t(module.name)} subtitle={card.subtitle} onPress={() => go(module.route)} />
            {Body ? <Body {...card} go={go} /> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
