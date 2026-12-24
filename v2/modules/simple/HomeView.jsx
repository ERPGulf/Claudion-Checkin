/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatClock, formatDay } from '../../format';
import { formatDuration, formatMetres } from '../attendance/day';
import { board, rows } from './board';
import { Ask, Btn, Flood, M, Page, Plate, Press, Round, Scroll, Sign, T, Triangle, useKit } from './kit';

/** Who you are, which opens Profile, and what is new. */
function Top({ person, now }) {
  const { c, t, language } = useKit();
  const { top } = useSafeAreaInsets();
  const { name, initials, unread, openProfile, openNotifications } = person;
  return (
    <View style={{ paddingTop: top + 4, paddingHorizontal: M, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Press onPress={openProfile} accessibilityLabel={[name, t('Profile')].filter(Boolean).join(', ')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
        <View style={{ width: 50, height: 50, borderRadius: 14, borderWidth: 2.5, borderColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><T w={7} num maxFontSizeMultiplier={1.15}>{initials}</T></View>
        <View style={{ flex: 1 }}>
          <T w={7} numberOfLines={1}>{name}</T>
          <T c="soft" numberOfLines={1}>{formatDay(now, language, { weekday: true })}</T>
        </View>
      </Press>
      <Press onPress={openNotifications} accessibilityLabel={unread ? t('Notifications, unread') : t('Notifications')} style={{ width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}>
        <Sign name="bell" size={32} />
        {unread ? <View style={{ position: 'absolute', top: 3, end: 2, minWidth: 22, height: 22, borderRadius: 7, paddingHorizontal: 4, backgroundColor: c.bad, alignItems: 'center', justifyContent: 'center' }}><T w={7} num c="ground" maxFontSizeMultiplier={1} style={{ fontSize: 15, lineHeight: 20 }}>{unread > 99 ? '99+' : unread}</T></View> : null}
      </Press>
    </View>
  );
}

/** `grow`: nothing else needs the room below, so the plates take it. */
export function Plates({ plates, size, grow, notes = {}, go }) {
  const height = size === 'L' ? 116 : 100;
  return (
    <View style={{ gap: 10, flexGrow: grow ? 1 : 0 }}>
      {rows(plates).map((row) => (
        <View key={row.join()} style={{ flexDirection: 'row', gap: 10, flexGrow: grow ? 1 : 0, maxHeight: grow ? 150 : undefined }}>
          {row.map((of) => <Plate key={of} of={of} wide={row.length === 1} height={grow ? 124 : row.length === 1 ? Math.min(height, 96) : height} note={notes[of]?.text} corner={notes[of]?.corner} onPress={() => go(of)} />)}
        </View>
      ))}
    </View>
  );
}

/** You, the distance, the place. */
function Far({ metres }) {
  const { c } = useKit();
  const line = <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: c.line }} />;
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch', paddingHorizontal: 8 }}>
      <Sign name="walk" size={40} />{line}<T s="big" w={7}>{metres}</T>{line}<Sign name="pin" size={40} />
    </View>
  );
}

/** What each state says, and what the round button does in it. States: modules/attendance/todayState.js. */
function describe(props, t, language) {
  const { state, checkedIn, now, since, worked, breakSince, checkedOutAt, place, shift, outsideBy, canAskLocation, autoOffline, breakButton, onPunch, onRecheck, onLocation, onMaps } = props;
  const act = checkedIn ? { sign: 'out', tone: 'other' } : { sign: 'in', tone: 'go' };
  const retry = { sign: 'again', tone: 'other', word: t('Try again'), onPress: onRecheck };
  const at = (time) => t('Since {{time}}', { time: new Date(time).toDateString() === new Date(now).toDateString() ? formatClock(time) : `${formatDay(time, language, { weekday: true })} ${formatClock(time)}` });
  switch (state) {
    case 'checking': return { title: t('Checking your location'), sub: t('This takes a few seconds'), round: { ...act, word: t('Wait…'), busy: true } };
    case 'sending': return { title: t('Wait a moment'), sub: t('Keep Claudion open for a moment'), round: { ...act, word: t('Sending…'), busy: true } };
    case 'endingBreak': return { title: t('Wait a moment'), sub: t('Keep Claudion open for a moment'), round: { sign: 'cup', tone: 'go', word: t('Sending…'), busy: true } };
    case 'onBreak': return { title: t('On break'), sub: breakSince ? at(breakSince) : null, round: { sign: 'cup', tone: 'go', word: t('End break'), onPress: onPunch } };
    case 'finished': return { title: t('Checked out'), big: formatClock(checkedOutAt), sub: t('Good work.'), round: { sign: 'in', tone: 'other', word: t('Check in'), ask: 'again' } };
    case 'offline': return { stop: true, title: t('No internet'), sub: !autoOffline ? t('Turn on Wi-Fi or mobile data.') : checkedIn ? t('Leaving the site checks you out') : t('Arriving at the site checks you in'), round: retry };
    case 'locationOff': return { stop: true, title: t('Location is off'), sub: t('Turn it on to check in or out.'), round: { sign: 'pin', tone: 'other', word: t('Turn on'), onPress: onLocation } };
    case 'locationDenied': return { stop: true, title: t('Location isn’t allowed'), sub: t('Allow it to check in or out.'), round: { sign: canAskLocation ? 'pin' : 'settings', tone: 'other', word: canAskLocation ? t('Allow') : t('Open Settings'), onPress: onLocation } };
    case 'outside': return { stop: true, title: t('You are far away'), sub: place ? t('Go to {{place}}', { place }) : t('Go to your work place'), far: outsideBy == null ? null : formatMetres(outsideBy, t), round: onMaps ? { sign: 'pin', tone: 'other', word: t('Map'), onPress: onMaps } : retry, retry: !!onMaps };
    case 'unverified': return { stop: true, title: t('We can’t see where you are'), sub: t('Move to an open area, then try again.'), round: retry };
    case 'onShift': return {
      title: t('Checked in'), big: worked >= 1 && worked < 24 * 60 ? formatDuration(worked, t) : null, sub: since ? at(since) : null,
      // A break that is being started has the phone's one request.
      round: { ...act, word: t('Check out'), ask: breakButton?.loading ? undefined : 'out', busy: breakButton?.loading },
    };
    default: return { title: t('Not checked in'), sub: shift ? t('Shift {{from}} – {{to}}', { from: formatClock(shift.start), to: formatClock(shift.end) }) : null, round: { ...act, word: t('Check in'), onPress: onPunch } };
  }
}

/** For people without attendance: the round button is the first thing they came for. */
const OTHER = { scan: ['stock', 'scan', 'Scan item', 'Stock'], codes: ['twofactor', 'shield', 'Codes', 'Two-factor'], ask: ['chat', 'chat', 'Ask', 'AI assistant'], tasks: ['work', 'work', 'Tasks', 'Implementor'] };
const QUESTIONS = {
  out: { sign: 'out', title: 'Check out now?', state: 'onShift' },
  again: { sign: 'in', title: 'Check in again?', state: 'finished' },
  break: { sign: 'cup', title: 'Start your break?', state: 'onShift' },
};

/**
 * Home of the simple design. The whole app hangs from it: the round button, and under it the places this person has.
 * `has` decides what is there (board.js). The attendance props are those of attendance/TodayView; without attendance
 * there are none. A tap on the button is the only way to check in, and leaving is asked once more.
 */
export default function HomeView(props) {
  const { has, person, notes, go, focused = true, still, state, checkedIn, now = Date.now(), since, worked, checkedOutAt, place, shift, breakButton, notice, waiting, queued, autoCard, queueCard, refreshing, onRefresh, onRecheck, onConfirm, onAgain, onStartBreak } = props;
  const { t, language } = useKit();
  const { bottom } = useSafeAreaInsets();
  const [asked, setAsked] = useState(still?.ask || null);
  const [flood, setFlood] = useState(still?.flood || null);
  const { button, plates, size } = board(has);
  const crowd = size === 'S';

  // The answer fills the phone only after this person's own tap, and only for a punch the server has.
  const own = useRef(null);
  const was = useRef(checkedIn);
  useEffect(() => {
    if (was.current === checkedIn) return;
    was.current = checkedIn;
    if (own.current && !queued) setFlood({ from: own.current.from, out: !checkedIn, time: formatClock(checkedIn ? since : checkedOutAt) });
    own.current = null;
  }, [checkedIn, queued, since, checkedOutAt]);
  // The request ended, or the camera closed, without a change.
  const running = state === 'sending' || state === 'checking' || !focused;
  useEffect(() => { if (!running) own.current = null; }, [running]);

  const mine = (run) => (from) => { own.current = { from }; run(); };
  const spot = useRef(undefined);
  const answers = { out: mine(onConfirm), again: mine(onAgain), break: () => onStartBreak() };
  const question = asked && QUESTIONS[asked].state === state ? QUESTIONS[asked] : null;

  let top = null;
  if (button === 'check') {
    const view = describe(props, t, language);
    const { ask, onPress, ...round } = view.round;
    const press = ask ? (from) => { spot.current = from; setAsked(ask); } : onPress && (state === 'checkIn' ? mine(onPress) : () => onPress());
    const part = shift && checkedIn && !view.stop ? worked / ((shift.end - shift.start) / 60000) : undefined;
    const circle = <Round {...round} onPress={round.busy ? undefined : press} part={part} label={[view.title, round.word].join('. ')} size={crowd ? 132 : size === 'M' ? 184 : 232} />;
    const under = view.retry ? { sign: 'again', word: t('Try again'), onPress: onRecheck }
      : state === 'onShift' && breakButton?.allowed && !breakButton.loading ? { sign: 'cup', word: t('Start break'), onPress: () => setAsked('break') } : null;
    const small = under && <Btn small={crowd} {...under} style={crowd ? { alignSelf: 'flex-start', minHeight: 52, marginTop: 6 } : { alignSelf: 'center', minWidth: 200 }} />;
    const head = (align) => (
      <View accessible accessibilityLiveRegion="polite" style={{ gap: 2, alignSelf: 'stretch' }}>
        {view.stop ? <View style={{ alignSelf: align === 'center' ? 'center' : 'flex-start' }}><Triangle size={crowd ? 44 : 64} /></View> : null}
        <T s={crowd ? 'big' : 'state'} w={7} align={align} accessibilityRole="header">{view.title}</T>
        {view.big ? <T s={crowd ? 'big' : 'state'} w={7} c={checkedIn ? 'go' : 'ink'} align={align}>{view.big}</T> : null}
        {view.sub ? <T s={crowd ? 'body' : 'word'} c="soft" align={align}>{view.sub}</T> : null}
        {waiting ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: align || 'flex-start', gap: 6 }}><Sign name="wait" size={24} /><T w={7}>{t('Waiting to send')}</T></View> : null}
      </View>
    );
    top = crowd ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>{head()}{view.far ? <T s="big" w={7}>{view.far}</T> : null}{small}</View>
        {circle}
      </View>
    ) : (
      <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'space-evenly', gap: 12 }}>
        {head('center')}
        {view.far ? <Far metres={view.far} /> : null}
        <View style={{ alignItems: 'center', gap: 6, alignSelf: 'stretch' }}>
          {circle}
          {place && !view.stop ? <View accessible style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 30 }}><Sign name="pin" size={24} c="soft" /><T c="soft" style={{ flexShrink: 1, paddingHorizontal: 3 }}>{place}</T></View> : null}
        </View>
        {small}
      </View>
    );
  } else if (button) {
    const [lead, sign, word, title] = OTHER[button];
    top = (
      <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'space-evenly', gap: 12 }}>
        <T s="state" w={7} align="center" accessibilityRole="header" style={{ alignSelf: 'stretch' }}>{t(title)}</T>
        <Round size={size === 'L' ? 232 : 184} sign={sign} word={t(word)} onPress={() => go(lead)} />
      </View>
    );
  }

  const answered = flood && focused;
  return (
    <View style={{ flex: 1 }}>
      <Page teal={checkedIn} flood={answered}>
        <Top person={person} now={now} />
        <Scroll refreshing={refreshing} onRefresh={onRefresh} style={{ paddingTop: 6, paddingBottom: Math.max(16, bottom), gap: 14 }}>
          {queueCard}
          {top}
          {notice ? <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Triangle size={36} /><T style={{ flex: 1 }}>{notice}</T></View> : null}
          {autoCard}
          <Plates plates={plates} size={size} grow={!button || crowd} notes={notes} go={go} />
        </Scroll>
      </Page>
      <Ask visible={!!question} sign={question?.sign} title={question && t(question.title)} onNo={() => setAsked(null)} onYes={() => { setAsked(null); answers[asked](spot.current); }} />
      {answered ? <Flood {...flood} still={!!still} word={flood.out ? t('Checked out') : t('Checked in')} note={flood.out ? t('Good work.') : null} onDone={() => setFlood(null)} /> : null}
    </View>
  );
}
