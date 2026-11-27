import type { RemoteMessage } from '@react-native-firebase/messaging';
import { getNotificationDestination } from '../utils/notification-routing';

const makeMessage = (message: Partial<RemoteMessage>): RemoteMessage =>
  message as RemoteMessage;

describe('getNotificationDestination', () => {
  it('routes an explicit advertisement payload to Advertisements', () => {
    expect(
      getNotificationDestination(
        makeMessage({ data: { screen: 'Advertisements' } }),
      ),
    ).toBe('Advertisements');
  });

  it('recognizes an advertisement from notification title or body', () => {
    expect(
      getNotificationDestination(
        makeMessage({
          notification: { title: 'Demo Advertisement', body: 'New item' },
        }),
      ),
    ).toBe('Advertisements');
  });

  it('routes ordinary update messages to Notifications', () => {
    expect(
      getNotificationDestination(
        makeMessage({
          notification: { title: 'Family update', body: 'A new update is available' },
        }),
      ),
    ).toBe('Notifications');
  });
});
