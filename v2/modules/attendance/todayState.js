/**
 * Which of the designed states the Today screen is in. Wording only: the hook
 * and the attendance service decide whether a punch is accepted.
 *
 * `tapped` is the button whose request is running ('punch' | 'break' | null).
 * `access` is the phone's answer: 'ok' | 'off' | 'denied'.
 */
export function resolveTodayState({
  checkin, onBreak, breakUnavailable, finished, online, access,
  restrictLocation, allowCheckoutAnywhere, inTarget, ready, distanceInfo,
  actionLoading, tapped, rechecking,
}) {
  const restricted = restrictLocation === 1;
  const blocked = restricted && !inTarget && !allowCheckoutAnywhere;
  // The service finds the position itself before it sends, so the first seconds
  // of a tap made during the location check are still that check.
  if (actionLoading && tapped === 'punch') return restricted && !ready ? 'checking' : 'sending';
  if (onBreak && !breakUnavailable) return actionLoading && tapped === 'break' ? 'endingBreak' : 'onBreak';
  if (finished) return 'finished';
  if (!online) return 'offline';
  if (restricted && access === 'off') return 'locationOff';
  if (restricted && access === 'denied') return 'locationDenied';
  if (blocked && !ready && rechecking) return 'checking';
  if (blocked) return distanceInfo && !distanceInfo.withinRadius ? 'outside' : 'unverified';
  return checkin ? 'onShift' : 'checkIn';
}

/** Title and second line of the punch button. */
export function punchCopy(state, t, { checkedIn, photoNeeded, auto, left, place, outsideBy, breakSince, breakMinutes, checkedOutAt, autoOffline }) {
  const action = checkedIn ? t('Check out') : t('Check in');
  switch (state) {
    case 'checking': return [t('Checking your location'), t('This takes a few seconds')];
    case 'sending': return [checkedIn ? t('Sending your check-out') : t('Sending your check-in'), t('Keep Claudion open for a moment')];
    case 'endingBreak': return [t('Ending your break'), t('Keep Claudion open for a moment')];
    case 'onBreak': return [t('End break'), t('On break since {{time}} · {{minutes}} min', { time: breakSince, minutes: breakMinutes })];
    case 'finished': return [t('Checked out at {{time}}', { time: checkedOutAt }), t('Well done. See you tomorrow.')];
    case 'offline': return autoOffline ? [t('You’re offline'), checkedIn ? t('Leaving the site checks you out') : t('Arriving at the site checks you in')] : [action, t('Needs a connection')];
    case 'locationOff': return [action, t('Turn on location first')];
    case 'locationDenied': return [action, t('Location isn’t allowed')];
    case 'outside': return auto ? [action, t('Move inside the work area')] : [checkedIn ? t('Can’t check out yet') : t('Can’t check in yet'), place ? t('{{distance}} outside {{place}}', { distance: outsideBy, place }) : t('{{distance}} from the work area', { distance: outsideBy })];
    case 'unverified': return [checkedIn ? t('Can’t check out yet') : t('Can’t check in yet'), t('Your location isn’t confirmed')];
    case 'onShift': return [action, auto ? t('Automatic when you leave') : [photoNeeded && t('Photo needed'), left && t('{{time}} left', { time: left })].filter(Boolean).join(' · ')];
    default: return [action, photoNeeded ? t('Photo needed') : place || ''];
  }
}
