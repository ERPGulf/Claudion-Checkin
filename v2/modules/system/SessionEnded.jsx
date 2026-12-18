import React from 'react';
import { useSelector } from 'react-redux';
import { selectIsLoggedIn } from '../../../redux/Slices/AuthSlice';
import { clearSessionEnded, useSessionEnded } from './session';
import { SessionEndedView } from './views';

/** Over the sign-in screen: the app is already signed out when this is known. */
export default function SessionEnded() {
  const ended = useSessionEnded();
  const isLoggedIn = useSelector(selectIsLoggedIn);
  return <SessionEndedView visible={ended && !isLoggedIn} onSignIn={clearSessionEnded} />;
}
