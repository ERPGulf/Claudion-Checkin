/* eslint-disable react/prop-types */
import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import useNotifications from '../../../hooks/useNotifications';
import { selectFeatureSettings } from '../../../redux/Slices/FeatureSettingsSlice';
import { isRouteEnabled } from '../../../utils/featureSettings';
import { useT } from '../../strings';
import { describeNotification, groupNotifications } from './notifications';
import NotificationsView from './NotificationsView';

/** A message about a request leads to what became of it, not to the form for a new one. */
const REQUESTS = ['HR', { screen: 'HR requests' }];
const PLACES = { 'Leave request': REQUESTS, 'Expense claim': REQUESTS };

/** Push notifications open this route by name. `view` and `places` (route → where its button leads) are for the simple design. */
export default function Notifications({ view: View = NotificationsView, places = PLACES }) {
  const { t, language } = useT();
  const navigation = useNavigation();
  const settings = useSelector(selectFeatureSettings);
  const inbox = useNotifications();
  const opened = inbox.selected ? describeNotification(inbox.selected, t, language) : null;
  if (opened?.route && !isRouteEnabled(settings, opened.route)) opened.action = undefined;
  return (
    <View
      groups={groupNotifications(inbox.list, t, language)}
      unread={inbox.unreadCount}
      loading={inbox.loading}
      error={inbox.error}
      refreshing={inbox.refreshing}
      onRefresh={inbox.refresh}
      onBack={navigation.canGoBack() ? navigation.goBack : undefined}
      onOpen={inbox.openNotification}
      opened={opened}
      onClose={inbox.closeNotification}
      onAction={() => { inbox.closeNotification(); navigation.navigate(...(places[opened.route] || [opened.route])); }}
    />
  );
}
