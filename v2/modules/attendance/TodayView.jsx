/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { SPACE } from '../../theme';
import { useT } from '../../strings';
import { formatClock, formatDay } from '../../format';
import { Appear, Banner, Button, Card, Dialog, Empty, Icon, LoadError, ModuleHeader, Punch, Screen, SectionHead, SkeletonList, Status, Txt } from '../../ui';
import { formatDuration, formatMetres } from './day';
import { Clock, LOADED, PlaceCard, PunchList, Ruler, SWAP, TealLine, usePrevious } from './parts';
import { punchCopy } from './todayState';

const PUNCH_STATE = {
  checkIn: 'in', onShift: 'out', checking: 'working', sending: 'working', endingBreak: 'working', onBreak: 'break', finished: 'done',
  outside: 'blocked', unverified: 'blocked', locationOff: 'blocked', locationDenied: 'blocked', offline: 'offline',
};

/** Title and second line of the punch button for these View props. */
export function copyFor(props, t) {
  const { state, checkedIn, photoNeeded, auto, autoOffline, shift, now, place, outsideBy, breakSince, checkedOutAt } = props;
  const left = shift && now < shift.end ? formatDuration(Math.ceil((shift.end - now) / 60000), t) : null;
  return punchCopy(state, t, {
    checkedIn, photoNeeded, auto, autoOffline, left, place,
    outsideBy: outsideBy == null ? '' : formatMetres(outsideBy, t),
    breakSince: formatClock(breakSince),
    breakMinutes: breakSince ? Math.max(0, Math.floor((now - breakSince) / 60000)) : 0,
    checkedOutAt: formatClock(checkedOutAt),
  });
}

/**
 * Today, in every state. Times are ms on the server's clock. `offset` null
 * freezes the clock. `shift`, `accuracy` and `zone` are left out when unknown.
 * While `queued`, `queueCard` is visible and also says that the phone is offline. `autoOffline` is
 * for someone whose arrivals and departures are still recorded without a connection.
 */
export default function TodayView(props) {
  const {
    state, checkedIn, onBreak, now, offset, zone, shift, since, worked, breakSince, checkedOutAt, checkedInAt, place, outsideBy, location,
    canAskLocation, punches, punchesState, breakButton, notice, autoCard, queueCard, queued, auto, autoOffline, updatedAt, waiting, title: pageTitle, confirmEarly,
    onPunch, onOpenPunch, onBreakPress, onAgain, onRecheck, onLocation, onMaps, onRetryPunches, onConfirm, onCancel, refreshing, onRefresh,
  } = props;
  const { t, language } = useT();
  // Undefined at the first paint, which shows as it is; what arrives or changes after it settles in.
  const painted = !!usePrevious(true);
  const [title, subtitle] = copyFor(props, t);
  const finished = state === 'finished';
  const day = formatDay(now, language, { weekday: true });

  let corner = day;
  if (finished) corner = checkedInAt ? `${formatClock(checkedInAt)} – ${formatClock(checkedOutAt)}` : formatClock(checkedOutAt);
  else if (onBreak) corner = t('Since {{time}}', { time: formatClock(breakSince) });
  else if (checkedIn) {
    // A shift left open since an earlier day says which day.
    const sameDay = since && new Date(since).toDateString() === new Date(now).toDateString();
    corner = t('Since {{time}}', { time: sameDay ? formatClock(since) : `${formatDay(since, language, { weekday: true })} ${formatClock(since)}` });
  }
  else if (shift && (auto || state !== 'outside')) corner = t(now < shift.start ? 'Shift starts at {{time}}' : 'Shift started at {{time}}', { time: formatClock(shift.start) });

  let progress = null;
  if (checkedIn || finished) progress = worked < 1 ? t('Just started') : worked < 24 * 60 ? formatDuration(worked, t) : null;
  else if (shift && now < shift.start) {
    const minutes = Math.ceil((shift.start - now) / 60000);
    progress = minutes < 60 ? t('Starts in {{count}} min', { count: minutes }) : t('Starts in {{time}}', { time: formatDuration(minutes, t) });
  }

  const status = finished ? [t('Checked out'), 'neutral'] : onBreak ? [t('On break'), 'warn'] : checkedIn ? [t('On shift'), 'ok'] : [t('Not checked in'), 'neutral'];
  const outside = state === 'outside' || state === 'unverified';

  return (
    <Screen
      tabbed
      header={<ModuleHeader title={pageTitle || t('Attendance')} subtitle={[day, place].filter(Boolean).join(' · ')} />}
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      {queueCard}
      {state === 'offline' && !queued && autoOffline ? <Banner tone="offline" title={updatedAt ? t('No connection · updated {{time}}', { time: formatClock(updatedAt) }) : t('No connection')} body={t('Checking in or out yourself needs a connection')} /> : null}
      {state === 'offline' && !queued && !autoOffline ? <Banner tone="offline" title={t('You’re offline')} body={t('Connect to Wi-Fi or mobile data, then try again. Checking in yourself can’t be saved for later.')} /> : null}

      <Card teal>
        <View style={{ gap: 14 }}>
          <View>
            <Appear key={`${status[0]}${waiting}`} initial={painted} {...SWAP} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: SPACE.sm }}>
              <Status onTeal label={status[0]} tone={status[1]} />
              <View style={{ flex: 1 }} />
              {waiting ? <Status onTeal label={t('Waiting to send')} tone="warn" /> : <Txt s="label" c="onDark2" ltr={finished}>{corner}</Txt>}
            </Appear>
            <View style={{ marginTop: SPACE.lg }}><Clock now={now} offset={offset} zone={zone} /></View>
            {shift || progress ? (
              <View style={{ marginTop: SPACE.md }}>
                <TealLine icon="time-outline" text={shift ? t('Shift {{from}} – {{to}}', { from: formatClock(shift.start), to: formatClock(shift.end) }) : t('Worked')} end={progress} />
              </View>
            ) : null}
            <View style={{ marginTop: 14 }}>
              <Ruler now={now} shift={shift} from={finished ? checkedInAt : since} to={finished ? checkedOutAt : onBreak ? breakSince : null} />
            </View>
          </View>
          <View style={{ gap: 14 }}>
            <Punch onTeal state={PUNCH_STATE[state]} title={title} subtitle={subtitle} icon={state === 'checkIn' ? 'finger-print-outline' : undefined} onPress={finished ? undefined : onPunch} />
            {breakButton && state === 'onShift' ? <Appear initial={painted}><Button kind="hero" size="M" icon="cafe-outline" label={breakButton.allowed ? t('Start break') : t('Break not allowed')} disabled={!breakButton.allowed} loading={breakButton.loading} onPress={onBreakPress} /></Appear> : null}
          </View>
        </View>
      </Card>

      {notice ? <Banner tone="alert" body={notice} /> : null}
      {finished ? <Appear initial={painted}><Button kind="secondary" icon="log-in-outline" label={t('Check in again')} onPress={onAgain} /></Appear> : null}
      {state === 'offline' && !queued && !autoOffline ? <Button kind="secondary" icon="refresh-outline" label={t('Try again')} onPress={onRecheck} /> : null}

      {state === 'locationOff' ? (
        <>
          <Banner tone="warn" title={t('Location is off on this phone')} body={place ? t('Turn on location so Claudion can confirm you’re at {{place}}.', { place }) : t('Turn on location so Claudion can confirm you’re at work.')} />
          <Button icon="locate-outline" label={t('Turn on location')} onPress={onLocation} />
        </>
      ) : null}
      {state === 'locationDenied' ? (
        <>
          <Banner
            tone="warn"
            title={t('Claudion can’t use your location')}
            body={canAskLocation ? t('Allow location so Claudion can confirm you’re at work.') : checkedIn ? t('Allow location for Claudion in Settings to check out.') : t('Allow location for Claudion in Settings to check in.')}
          />
          <Button icon={canAskLocation ? 'locate-outline' : 'open-outline'} label={canAskLocation ? t('Allow location') : t('Open Settings')} onPress={onLocation} />
        </>
      ) : null}

      {autoCard}

      {location ? (
        <Appear initial={painted}>
          <PlaceCard
            state={location.state}
            title={!place ? t('Work area') : location.state === 'verified' ? t('Inside {{place}}', { place }) : location.state === 'outside' ? (auto ? t('{{distance}} from {{place}}', { distance: formatMetres(outsideBy, t), place }) : t('Outside {{place}}', { place })) : place}
            meta={location.state === 'checking'
              ? location.accuracy ? t('GPS accuracy ±{{metres}} m', { metres: location.accuracy }) : t('Checking your location')
              : location.state === 'outside' && !(auto && location.at) ? t('{{distance}} from the work area', { distance: formatMetres(outsideBy, t) })
                : [t('Verified {{time}}', { time: formatClock(location.at) }), location.accuracy && t('±{{metres}} m', { metres: location.accuracy })].filter(Boolean).join(' · ')}
          />
        </Appear>
      ) : null}

      {outside && !(auto && state === 'outside') ? (
        <Appear key={state} initial={painted}>
          <Card style={{ flexDirection: 'row', gap: SPACE.md }}>
            <Icon name="information-circle-outline" size={20} c="accent" />
            <View style={{ flex: 1, gap: 4 }}>
              {state === 'outside' ? (
                <>
                  <Txt s="label">{checkedIn ? t('Move inside the work area to check out') : t('Move inside the work area to check in')}</Txt>
                  <Txt s="bodyS" c="ink2">{checkedIn ? t('Check-out opens once your location is inside {{place}}. It refreshes on its own.', { place: place || t('the work area') }) : t('Check-in opens once your location is inside {{place}}. It refreshes on its own.', { place: place || t('the work area') })}</Txt>
                  {onMaps ? <Button size="M" kind="tertiary" icon="navigate-outline" label={t('Open in Maps')} onPress={onMaps} style={{ alignSelf: 'flex-start' }} /> : null}
                </>
              ) : (
                <>
                  <Txt s="label">{t('We couldn’t confirm where you are')}</Txt>
                  <Txt s="bodyS" c="ink2">{t('Move to an open area and tap the button above to check again.')}</Txt>
                </>
              )}
            </View>
          </Card>
        </Appear>
      ) : null}

      {punchesState === 'hidden' ? null : (
        <>
          <SectionHead title={t('Today’s punches')} count={punchesState === 'ready' ? punches.length : undefined} />
          <Appear key={punches.length ? 'list' : punchesState} initial={painted} {...LOADED}>
            {punches.length ? <PunchList items={punches} onOpen={onOpenPunch} />
              : punchesState === 'loading' ? <SkeletonList rows={1} />
                : punchesState === 'error' ? <LoadError body={t('We couldn’t load today’s attendance. Punches already saved on this phone are safe.')} onRetry={onRetryPunches} />
                  : <Empty title={t('No punches today')} body={t('Your check-ins and check-outs show up here.')} />}
          </Appear>
        </>
      )}

      <Dialog
        visible={confirmEarly}
        icon="log-out-outline"
        title={t('Check out now?')}
        body={shift ? (place
          ? t('You’ll be checked out of {{place}} at {{time}}, before your shift ends at {{end}}. You can’t undo a check-out.', { place, time: formatClock(now), end: formatClock(shift.end) })
          : t('You’ll be checked out at {{time}}, before your shift ends at {{end}}. You can’t undo a check-out.', { time: formatClock(now), end: formatClock(shift.end) })) : undefined}
        cancel={{ label: t('Not now'), onPress: onCancel }}
        confirm={{ label: t('Check out'), onPress: onConfirm }}
      />
    </Screen>
  );
}
