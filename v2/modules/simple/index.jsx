/* eslint-disable react/prop-types, react/display-name */
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { SAMPLE_DATA } from '../../flags';
import gate from '../../navigation/gate';
import Camera from '../attendance/Camera';
import History from '../attendance/History';
import Documents from '../hr/Documents';
import { Notices } from '../hr/News';
import { RequestDetail } from '../hr/Requests';
import useHrRequests from '../hr/useHrRequests';
import Notifications from '../profile/Notifications';
import Profile from '../profile/Profile';
import CameraView from './CameraView';
import DaysView from './DaysView';
import Home from './Home';
import HrView from './HrView';
import InboxView from './InboxView';
import Leave from './Leave';
import MeView from './MeView';
import RequestView from './RequestView';
import useHas, { LEADS } from './useHas';

/**
 * The simple design (settings/appDesign.js): big signs, few words, for people who do not read easily.
 * It has its own Home, days, camera, HR, leave, request, notifications and profile; every other place opens the standard page. docs/claudion-2/SIMPLE.md
 */
const DaysPage = (props) => {
  const navigation = useNavigation();
  return <DaysView {...props} onFix={useHas().fix ? () => navigation.navigate(LEADS.fix) : undefined} />;
};

function Hr({ navigation, route }) {
  const { retry, ...list } = useHrRequests();
  return <HrView {...list} asked={route.params?.asked} has={useHas()} onRetry={retry} onOpen={({ id }) => navigation.navigate('HR request detail', { id })} go={(plate) => navigation.navigate(LEADS[plate])} onBack={navigation.goBack} />;
}

/** A message about a request leads to what became of it, not to the form for a new one. */
const ASKED = ['HR', { asked: true }];
const PLACES = { 'Leave request': ASKED, 'Expense claim': ASKED };

/** Pages that take the place of the standard page on the same route, behind the same gate. */
export const PAGES = {
  'Attendance action': Home,
  'Attendance history': () => <History view={DaysPage} />,
  'Attendance camera': () => <Camera view={CameraView} />,
  HR: Hr,
  'Leave request': Leave,
  'HR request detail': (props) => <RequestDetail {...props} view={RequestView} />,
  Notifications: () => <Notifications view={InboxView} places={PLACES} />,
  // "More settings" is the standard page on the same route. Choosing a design there goes back to the first one, which then wears it.
  Profile: ({ route, navigation }) => (route.params?.all ? <Profile onDesign={navigation.goBack} /> : <Profile view={MeView} />),
};

/** HR's tabs, which here have no tab bar around them. */
export const routes = [
  { name: 'HR papers', component: gate({ name: 'Shortcut1', component: Documents }) },
  ...(SAMPLE_DATA ? [{ name: 'HR news', component: Notices }] : []),
];

export { Home };
