import type { RemoteMessage } from '@react-native-firebase/messaging';

export type NotificationDestination = 'Notifications' | 'Advertisements';

const isAdvertisement = (value: string): boolean =>
  /\b(advert(?:isement|ising)?s?|ads?)\b/i.test(value);

export const getNotificationDestination = (
  remoteMessage: RemoteMessage,
): NotificationDestination => {
  const data = remoteMessage.data ?? {};
  const destinations = [data.screen, data.destination, data.route]
    .filter((value): value is string => typeof value === 'string')
    .map(value => value.trim().toLowerCase());

  if (
    destinations.some(value =>
      ['advertisement', 'advertisements', 'ads'].includes(value),
    )
  ) {
    return 'Advertisements';
  }
  if (
    destinations.some(value =>
      ['notification', 'notifications', 'latest_update', 'latest_updates'].includes(value),
    )
  ) {
    return 'Notifications';
  }

  const contentTypes = [
    data.type,
    data.category,
    data.content_type,
    data.notification_type,
  ].filter((value): value is string => typeof value === 'string');

  if (contentTypes.some(isAdvertisement)) {
    return 'Advertisements';
  }

  const notificationText = [
    remoteMessage.notification?.title,
    remoteMessage.notification?.body,
  ].filter((value): value is string => typeof value === 'string');

  if (notificationText.some(isAdvertisement)) {
    return 'Advertisements';
  }

  return 'Notifications';
};
