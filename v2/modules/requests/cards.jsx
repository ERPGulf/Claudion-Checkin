/* eslint-disable react/prop-types */
import React, { useRef } from 'react';
import { View } from 'react-native';
import PressableScale from '../../../components/common/PressableScale';
import { formatClock } from '../../format';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Banner, Button, Card, Glyph, Status, Txt } from '../../ui';
import { describePunch, isCheckOut, punchClock } from './punches';

/**
 * True for good once `value` differs from what was on screen at first paint, so
 * a change can ease in while first paint just shows. `undefined`: nothing painted yet.
 */
export function useChanged(value) {
  const seen = useRef({}).current;
  if (seen.first === undefined) seen.first = value;
  else if (value !== seen.first) seen.changed = true;
  return !!seen.changed;
}

/** Status key of `describeAutoAttendanceStatus` -> how 2.0 shows it. There is no "Paused". */
export const AUTO_STATES = {
  active: { tone: 'ok', label: 'On' },
  starting: { tone: 'neutral', label: 'Starting', body: 'Getting ready on this phone.' },
  access_unknown: { tone: 'neutral', label: 'Checking', body: 'Checking location access.' },
  waiting_for_accurate_location: { tone: 'neutral', label: 'Checking', body: 'Waiting for an accurate location. It tries again on its own.' },
  location_services_disabled: { tone: 'warn', label: 'Check this', body: 'Location is off on this phone.' },
  permission: { tone: 'warn', label: 'Check this', body: 'Needs permission to use location all the time' },
  unavailable: { tone: 'alert', label: 'Not working', body: 'It couldn’t start. Ask your HR team if you have a work location.' },
};

/** What an active card says about the person, from the last crossing and the open session. */
export function activeText(t, { site, transition, checkedInAt }) {
  if (checkedInAt) {
    const time = formatClock(checkedInAt);
    return site && transition === 'ENTER'
      ? t('Inside {{site}}. Checked in at {{time}}.', { site, time })
      : t('Checked in at {{time}}. Checks you out when you leave.', { time });
  }
  if (site && transition === 'EXIT') return t('Outside {{site}}. Checks you in when you arrive.', { site });
  return t('Checks you in and out when you arrive and leave.');
}

export function AutoView({ state = 'active', body, onPress, onAllow, busy }) {
  const { t } = useT();
  const look = AUTO_STATES[state];
  const Wrap = onPress ? PressableScale : View;
  const text = body || t(look.body);
  return (
    <Card flush>
      <Wrap
        {...(onPress ? { onPress, scaleTo: 0.99, accessibilityLabel: [t('Automatic attendance'), t(look.label), text].join(', ') } : null)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingHorizontal: SPACE.lg, paddingVertical: 14 }}
      >
        {/* With a pill at the end the pill says the state; the icon stays neutral. */}
        <Glyph size={22} icon={look.tone === 'warn' ? 'location-outline' : 'navigate-outline'} tone={onAllow ? look.tone : 'neutral'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt s="label">{t('Automatic attendance')}</Txt>
          <Txt s="bodyS" c="ink2">{text}</Txt>
        </View>
        {onAllow ? <Button size="M" kind="dark" label={t('Allow')} onPress={onAllow} loading={busy} /> : <Status label={t(look.label)} tone={look.tone} style={{ alignSelf: 'center' }} />}
      </Wrap>
    </Card>
  );
}

/** Title, text and tone of the card for the saved punches. */
export function describeQueue(t, rows, online) {
  const context = { rows, deviceOnline: online };
  const attention = rows.filter((row) => describePunch(row, context).kind === 'attention');
  if (attention.length) {
    const [row] = attention;
    const outs = attention.filter(isCheckOut).length;
    const noun = outs === 0 ? 'check-in' : outs === attention.length ? 'check-out' : 'punch';
    const refused = row.status === 'rejected';
    return {
      tone: 'alert',
      attention,
      title: t(`{{count}} ${noun} needs attention`, { count: attention.length }),
      body: attention.length > 1 ? t('Open them to see what to do.')
        : t(refused
          ? `Your {{time}} ${noun} wasn’t accepted. Open it to ask for a correction.`
          : `Claudion couldn’t confirm your {{time}} ${noun}. Open it to try again.`, { time: punchClock(row) }),
    };
  }
  if (!online) return { tone: 'offline', attention, title: t('You’re offline'), body: t('Automatic punches are saved on this phone and sent when you’re back online.') };
  return { tone: 'offline', icon: 'cloud-upload-outline', attention, title: t('{{count}} punch waiting to send', { count: rows.length }), body: t('Saved on this phone. Claudion sends it on its own.') };
}

export function QueueView({ rows, online = true, onPress }) {
  const { t } = useT();
  const { tone, icon, title, body } = describeQueue(t, rows, online);
  // A new message settles in as a new banner would: offline, waiting to send, needs attention.
  const banner = <Banner key={title + body} tone={tone} icon={icon} title={title} body={body} />;
  return onPress ? <PressableScale scaleTo={0.99} onPress={onPress} accessibilityLabel={`${title}. ${body}`} accessibilityLiveRegion="polite">{banner}</PressableScale> : banner;
}
