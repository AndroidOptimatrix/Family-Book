import { useEffect, useRef, useState } from 'react';
import messaging, { type RemoteMessage } from '@react-native-firebase/messaging';
import {
  getStoredFCMToken,
  setStoredFCMToken,
  getStoredUserId
} from '../utils/storage';
import {
  getFCMToken as fetchNewFCMToken,
  sendTokenToBackend,
  syncFCMToken
} from '../utils/fcm-helper';

export const useFCM = (onNotificationOpened?: (remoteMessage: RemoteMessage) => void) => {
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const onNotificationOpenedRef = useRef(onNotificationOpened);

  useEffect(() => {
    onNotificationOpenedRef.current = onNotificationOpened;
  }, [onNotificationOpened]);

  // Wrapper to match existing interface if needed, or just use helper directly
  const getFCMToken = async () => {
    const token = await fetchNewFCMToken();
    if (token) {
      setFcmToken(token);
      // Sync if we have a user
      const userId = await getStoredUserId();
      if (userId) {
        await sendTokenToBackend(token, userId);
      }
    }
    return token;
  };

  const getSavedToken = async () => {
    return await getStoredFCMToken();
  };

  const updateDeviceToken = async (userId: string) => {
    return await syncFCMToken(userId);
  };

  useEffect(() => {
    // Initial check
    const init = async () => {
      const token = await getFCMToken();
      if (token) setFcmToken(token);
    };
    init();

    // Listen for token refresh
    const unsubscribeTokenRefresh = messaging().onTokenRefresh(async (newToken) => {
      console.log('🔄 FCM token refreshed (listener):', newToken.substring(0, 30) + '...');

      // Save new token
      await setStoredFCMToken(newToken);
      setFcmToken(newToken);

      // Update backend if we have userId - using the shared helper logic? 
      // specific logic here to be safe:
      const userId = await getStoredUserId();
      if (userId) {
        console.log('👤 User ID found, syncing refreshed token...');
        await sendTokenToBackend(newToken, userId);
      }
    });

    // Handle notifications when app is in foreground
    const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
      console.log('🔔 Foreground notification received:', remoteMessage);
    });

    const unsubscribeNotificationOpened = messaging().onNotificationOpenedApp(
      remoteMessage => {
        console.log('🔔 Notification opened from background:', remoteMessage);
        onNotificationOpenedRef.current?.(remoteMessage);
      },
    );

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('🔔 App opened from notification:', remoteMessage);
          onNotificationOpenedRef.current?.(remoteMessage);
        }
      })
      .catch(error => {
        console.error('Failed to check the initial notification:', error);
      });

    return () => {
      unsubscribeTokenRefresh();
      unsubscribeForeground();
      unsubscribeNotificationOpened();
    };
  }, []);

  return {
    fcmToken,
    getFCMToken,
    getSavedToken,
    updateDeviceToken
  };
};