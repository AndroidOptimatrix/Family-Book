import 'react-native-gesture-handler';

import React, { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import {
  NavigatorScreenParams,
  NavigationContainer,
  useNavigationContainerRef,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';

import { AuthProvider, useAuth } from './context/auth-context';
import { useFCM } from './hooks/useFCM';
import { checkForAppUpdate } from './utils/app-update';

import LoginScreen from './pages/login-screen';
import SplashScreen from './pages/splash-screen';
import DashboardScreen from './pages/dashboard-screen';
import NotificationScreen from './pages/notification-screen';
import EventsScreen from './pages/events-screen';
import AdvertisementScreen from './pages/advertisement-screen';
import VideoScreen from './pages/videos-screen';
import ProfileScreen from './pages/profile-screen';
import SupportScreen from './pages/support-screen';
import MedicalDonorScreen from './pages/medical-donor-screen';
import CommitteeMemberScreen from './pages/committee-member-screen';
import MedicalHelpScreen from './pages/medical-help-screen';
import DeleteAccountScreen from './pages/delete-account-screen';
import { getNotificationDestination } from './utils/notification-routing';

type DashboardStackParamList = {
  DashboardMain: undefined;
  Notifications: undefined;
  Events: undefined;
  Videos: undefined;
  Profile: undefined;
  Advertisements: undefined;
  Support: undefined;
  MedicalDonor: undefined;
  CommitteeMembers: undefined;
  MedicalHelp: undefined;
  DeleteAccount: undefined;
};

type RootStackParamList = {
  Login: undefined;
  Dashboard: NavigatorScreenParams<DashboardStackParamList>;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const DashboardStack = createNativeStackNavigator<DashboardStackParamList>();

const DashboardStackNavigator: React.FC = () => {
  return (
    <DashboardStack.Navigator
      screenOptions={{ headerShown: false }}
    >
      <DashboardStack.Screen
        name="DashboardMain"
        component={DashboardScreen}
      />

      <DashboardStack.Screen
        name="Notifications"
        component={NotificationScreen}
      />

      <DashboardStack.Screen
        name="Events"
        component={EventsScreen}
      />

      <DashboardStack.Screen
        name="Videos"
        component={VideoScreen}
      />

      <DashboardStack.Screen
        name="Profile"
        component={ProfileScreen}
      />

      <DashboardStack.Screen
        name="Advertisements"
        component={AdvertisementScreen}
      />

      <DashboardStack.Screen
        name="Support"
        component={SupportScreen}
      />

      <DashboardStack.Screen
        name="MedicalDonor"
        component={MedicalDonorScreen}
      />

      <DashboardStack.Screen
        name="CommitteeMembers"
        component={CommitteeMemberScreen}
      />

      <DashboardStack.Screen
        name="MedicalHelp"
        component={MedicalHelpScreen}
      />

      <DashboardStack.Screen
        name="DeleteAccount"
        component={DeleteAccountScreen}
      />
    </DashboardStack.Navigator>
  );
};

const AppContent: React.FC = () => {
  const {
    isAuthenticated,
    isLoading,
    requiresRegistration,
  } = useAuth();

  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const [splashVisible, setSplashVisible] = useState(true);
  const [minSplashTime, setMinSplashTime] = useState(false);
  const [navigationReady, setNavigationReady] = useState(false);
  const [notificationDestination, setNotificationDestination] = useState<
    'Notifications' | 'Advertisements' | null
  >(null);

  useFCM(remoteMessage => {
    setNotificationDestination(getNotificationDestination(remoteMessage));
  });

  useEffect(() => {
    if (
      notificationDestination &&
      navigationReady &&
      !splashVisible &&
      !isLoading &&
      isAuthenticated &&
      !requiresRegistration
    ) {
      navigationRef.navigate('Dashboard', {
        screen: notificationDestination,
      });
      setNotificationDestination(null);
    }
  }, [
    isAuthenticated,
    isLoading,
    navigationReady,
    navigationRef,
    notificationDestination,
    requiresRegistration,
    splashVisible,
  ]);

  // Keep the splash screen visible for at least 2 seconds.
  useEffect(() => {
    const timer = setTimeout(() => {
      setMinSplashTime(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  // Hide the splash screen after authentication finishes.
  useEffect(() => {
    if (!isLoading && minSplashTime) {
      setSplashVisible(false);
    }
  }, [isLoading, minSplashTime]);

  // Check for Google Play updates when the app starts.
  useEffect(() => {
    let mounted = true;

    const runUpdateCheck = async () => {
      try {
        if (typeof checkForAppUpdate !== 'function') {
          console.error(
            '[AppUpdate] checkForAppUpdate is not a function. Check ./utils/app-update export.',
          );
          return;
        }

        if (mounted) {
          await checkForAppUpdate();
        }
      } catch (error) {
        console.error('[AppUpdate] Failed to check for updates:', error);
      }
    };

    void runUpdateCheck();

    return () => {
      mounted = false;
    };
  }, []);

  const handleLoginSuccess = () => {
    // Authentication is handled by AuthProvider.
  };

  if (splashVisible) {
    return (
      <SplashScreen
        onAnimationComplete={() => {
          if (!isLoading && minSplashTime) {
            setSplashVisible(false);
          }
        }}
        logoSource={require('./logo.png')}
      />
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => setNavigationReady(true)}
    >
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
      >
        {!isAuthenticated || requiresRegistration ? (
          <Stack.Screen name="Login">
            {() => (
              <LoginScreen
                onLoginSuccess={handleLoginSuccess}
              />
            )}
          </Stack.Screen>
        ) : (
          <Stack.Screen
            name="Dashboard"
            component={DashboardStackNavigator}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const App: React.FC = () => {
  const handleLoginSuccess = (userInfo: any) => {
    console.log('User logged in:', userInfo);
  };

  const handleRegistrationRequired = (phoneNumber: string) => {
    console.log('Registration required for phone:', phoneNumber);
  };

  return (
    <AuthProvider
      onLoginSuccess={handleLoginSuccess}
      onRegistrationRequired={handleRegistrationRequired}
    >
      <StatusBar
        barStyle="dark-content"
        backgroundColor="#FFFFFF"
      />

      <AppContent />
    </AuthProvider>
  );
};

export default App;