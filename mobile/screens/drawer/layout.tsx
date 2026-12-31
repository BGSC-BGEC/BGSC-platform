import * as React from 'react';
import { Linking, Platform } from 'react-native';
import * as ExpoNotifications from 'expo-notifications';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { NavigationContainer, createNavigationContainerRef, getStateFromPath } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import BottomTabsLayout from './bottom-tabs-layout';
import Events from './events';
import Leaderboard from './leaderboard';
import HallOfFame from './hall-of-fame';
import Media from './media';
import Feedback from './feedback';
import Profile from './profile';
import { useAuth } from '../../store/auth';
import { isGoogleCallbackUrl } from '../../src/repositories/AuthRepository';
import { notificationTarget } from '../../src/utils/account';
import { useTheme } from '../../src/theme/ThemeProvider';
import { DrawerContent } from '../../src/navigation/DrawerContent';
import { configureDrawerGesture } from '../../src/navigation/drawerGesture';
import { SectionTransition } from '../../src/navigation/SectionTransition';

import SplashScreen from '../login/splash';
import LandingScreen from '../login/landing';
import LoginScreen from '../login/login';
import RegisterScreen from '../login/register';
import VerifyEmailScreen from '../login/verify-email';
import GetStartedScreen from '../login/get-started';
import RestoreAccountScreen from '../login/restore-account';
import ForgotPassword from '../login/forgot-password';
import EventDetails from '../events/event-details';
import EventRegistration from '../events/registration';
import Auction from '../events/auction';
import EditProfile from '../profile/edit-profile';
import History from '../profile/history';
import EventLeaderboard from '../events/event-leaderboard';
import MediaViewer from '../media/media-viewer';
import HallOfFameDetail from '../hall-of-fame/hall-of-fame-detail';
import AnnouncementDetailScreen from '../announcements/announcement-detail';
import TeamJoin from '../events/team-join';
import AuctionLots from '../events/auction-lots';
import MyBids from '../events/my-bids';

import Challenges from '../challenges/challenges';
import ChallengeDetail from '../challenges/challenge-detail';
import StravaConnect from '../strava/strava-connect';
import Match from '../events/match';
import Settings from '../profile/settings';
import DeleteAccount from '../profile/delete-account';
import Notifications from '../profile/notifications';
import PhoneOtp from '../profile/phone-otp';
import FeedbackSuccess from '../feedback/feedback-success';
import MyTickets from '../feedback/my-tickets';
import ContactFaq from '../feedback/contact-faq';
import AboutDevs from '../about/about-devs';
import NotFoundScreen from '../not-found';

const linking = {
  prefixes: ['bgsc://app', 'bgsc://'],
  config: {
    screens: {
      StravaConnect: 'settings/integrations',
    },
  },
  // Google sign-in's redirect isn't a screen: the auth session or the fallback in DrawerLayout reads it.
  filter: (url: string) => !isGoogleCallbackUrl(url),
  getStateFromPath(path: string, options: any) {
    if (path.split(/[?#]/)[0].replace(/^\//, '') === 'settings/integrations') {
      return { routes: [{ name: 'App' }, { name: 'StravaConnect', params: { callbackUrl: path } }] };
    }
    return getStateFromPath(path, options);
  },
};

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

/** Sections reachable from the sidebar; each shows the menu button in its header. */
function AppDrawer() {
  const { colors } = useTheme();
  return (
    <Drawer.Navigator
      drawerContent={(props) => <DrawerContent {...props} />}
      // Drawer sections otherwise swap instantly; fade + lift the incoming one.
      screenLayout={({ route, children }) => <SectionTransition routeKey={route.key}>{children}</SectionTransition>}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        // Transparent: DrawerContent draws its own floating glass panel (tab bar style).
        drawerStyle: {
          width: 310,
          backgroundColor: 'transparent',
        },
        // Lighter dim so the glass panel has the app content to show through.
        overlayColor: 'rgba(0, 0, 0, 0.45)',
        // Lets horizontal carousels (DrawerSafeScrollView) keep their swipes from opening the drawer.
        configureGestureHandler: configureDrawerGesture,
      }}
    >
      <Drawer.Screen name="MainTabs" component={BottomTabsLayout} />
      <Drawer.Screen name="Events" component={Events} />
      <Drawer.Screen name="Leaderboard" component={Leaderboard} />
      <Drawer.Screen name="Challenges" component={Challenges} />
      <Drawer.Screen name="HallOfFame" component={HallOfFame} />
      <Drawer.Screen name="Media" component={Media} />
      <Drawer.Screen name="Feedback" component={Feedback} />
    </Drawer.Navigator>
  );
}

// Defined at module level so auth-state re-renders do not remount the whole stack.
function LoggedInStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        // iOS: swipe back from anywhere on the screen, and the pop follows the finger's direction.
        fullScreenGestureEnabled: true,
        animationMatchesGesture: true,
      }}
    >
      <Stack.Screen name="App" component={AppDrawer} />

      <Stack.Screen name="AnnouncementDetail" component={AnnouncementDetailScreen} />

      <Stack.Screen name="EventDetails" component={EventDetails} />
      <Stack.Screen name="EventRegistration" component={EventRegistration} />
      <Stack.Screen name="TeamJoin" component={TeamJoin} />

      <Stack.Screen name="Auction" component={Auction} />
      <Stack.Screen name="AuctionLots" component={AuctionLots} />
      <Stack.Screen name="MyBids" component={MyBids} />

      <Stack.Screen name="EventStandings" component={EventLeaderboard} />
      <Stack.Screen name="EventLeaderboard" component={EventLeaderboard} />
      <Stack.Screen name="Match" component={Match} />

      <Stack.Screen name="Points" component={History} />
      <Stack.Screen name="History" component={History} />
      <Stack.Screen name="ChallengeDetail" component={ChallengeDetail} />
      <Stack.Screen name="StravaConnect" component={StravaConnect} />

      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="EditProfile" component={EditProfile} />
      <Stack.Screen name="Settings" component={Settings} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccount} />
      <Stack.Screen name="Notifications" component={Notifications} />
      <Stack.Screen name="PhoneOtp" component={PhoneOtp} />

      <Stack.Screen name="HallOfFameDetail" component={HallOfFameDetail} />
      <Stack.Screen
        name="MediaViewer"
        component={MediaViewer}
        options={{ animation: 'fade', presentation: 'fullScreenModal' }}
      />
      <Stack.Screen name="FeedbackSuccess" component={FeedbackSuccess} />
      <Stack.Screen name="MyTickets" component={MyTickets} />
      <Stack.Screen name="ContactFaq" component={ContactFaq} />
      <Stack.Screen name="About" component={AboutDevs} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="Landing" component={LandingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
      <Stack.Screen name="RestoreAccount" component={RestoreAccountScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

/** Signed in straight from sign-up (email already verified): pick interests, then the app. */
function OnboardingStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="GetStarted" component={GetStartedScreen} />
    </Stack.Navigator>
  );
}

/**
 * Fallback for Google sign-in: when the redirect reaches the app as a deep link
 * (cold start, or the auth session reported "dismiss"), finish the exchange here.
 * The stored verifier is consumed once, so this never double-exchanges.
 */
function useGoogleCallbackLinks(enabled: boolean) {
  const { completeGoogleCallback } = useAuth();
  const handlerRef = React.useRef(completeGoogleCallback);
  handlerRef.current = completeGoogleCallback;
  const initialHandled = React.useRef(false);

  React.useEffect(() => {
    // Wait for session restore so it can't overwrite a fresh Google sign-in.
    if (!enabled) return undefined;
    const handle = (url?: string | null) => {
      if (url && isGoogleCallbackUrl(url)) void handlerRef.current(url);
    };
    if (!initialHandled.current) {
      initialHandled.current = true;
      void Linking.getInitialURL().then(handle).catch(() => undefined);
    }
    const subscription = Linking.addEventListener('url', (event) => handle(event.url));
    return () => subscription.remove();
  }, [enabled]);
}

const navigationRef = createNavigationContainerRef<Record<string, object | undefined>>();

/**
 * Route taps on OS push notifications (backgrounded or cold-started) to the matching screen (F-10).
 */
function usePushNotificationRouting(ready: boolean) {
  const handledIds = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    if (!ready || Platform.OS === 'web') return undefined;

    const routeResponse = (response: ExpoNotifications.NotificationResponse | null | undefined) => {
      if (!response) return;
      const id = response.notification?.request?.identifier;
      if (id && handledIds.current.has(id)) return;
      const rawData = response.notification?.request?.content?.data;
      if (!rawData || typeof rawData !== 'object') return;
      const target = notificationTarget(rawData as Record<string, unknown>);
      if (id) handledIds.current.add(id);

      const dispatch = (attemptsLeft: number) => {
        if (navigationRef.isReady()) {
          (navigationRef.navigate as (name: string, params?: Record<string, string>) => void)(
            target.route,
            target.params
          );
          return;
        }
        if (attemptsLeft > 0) setTimeout(() => dispatch(attemptsLeft - 1), 150);
      };
      dispatch(10);
    };

    void ExpoNotifications.getLastNotificationResponseAsync()
      .then(routeResponse)
      .catch(() => undefined);

    const sub = ExpoNotifications.addNotificationResponseReceivedListener(routeResponse);
    return () => sub.remove();
  }, [ready]);
}

function DrawerLayout() {
  const { isLoggedIn, isBootstrapping, onboarding } = useAuth();
  useGoogleCallbackLinks(!isBootstrapping);
  usePushNotificationRouting(isLoggedIn && !isBootstrapping && !onboarding);

  if (isBootstrapping) return <SplashScreen />;

  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      {!isLoggedIn ? (
        <AuthStack />
      ) : onboarding ? (
        <OnboardingStack />
      ) : (
        <LoggedInStack />
      )}
    </NavigationContainer>
  );
}

export default DrawerLayout;
