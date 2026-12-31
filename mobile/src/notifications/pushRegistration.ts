import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

import { notificationsRepository } from '../repositories/NotificationsRepository';

const PUSH_TOKEN_KEY = 'bgsc_expo_push_token';
let cachedToken: string | null = null;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function getEasProjectId(): string | undefined {
  const fromExpoConfig = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
  const fromEasConfig = (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;
  return fromExpoConfig || fromEasConfig;
}

/**
 * Requests OS notification permission on physical Android/iOS devices, obtains an Expo push token,
 * and registers it with notification-service. Safe to call on every login / session restore.
 */
export async function registerDeviceForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (!Device.isDevice) return null;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('bgsc-default', {
        name: 'BGSC Alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        sound: 'default',
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;
    if (status !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }
    if (status !== 'granted') return null;

    const projectId = getEasProjectId();
    if (!projectId) {
      if (__DEV__) {
        console.warn('[push] Skipping Expo push token registration: run `eas init` to set extra.eas.projectId.');
      }
      return null;
    }

    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    const token = tokenRes.data;
    if (!token) return null;

    const platform: 'android' | 'ios' = Platform.OS === 'ios' ? 'ios' : 'android';
    await notificationsRepository.registerPushToken(token, platform);
    cachedToken = token;
    await SecureStore.setItemAsync(PUSH_TOKEN_KEY, token).catch(() => {});
    return token;
  } catch (err) {
    if (__DEV__) {
      console.warn('[push] Could not register device for push notifications:', err);
    }
    return null;
  }
}

/**
 * Removes this device's push token from the backend on logout so the next user on the phone
 * never receives notifications for the previous account. Call BEFORE clearing auth tokens.
 */
export async function unregisterDevicePushNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const token = cachedToken ?? (await SecureStore.getItemAsync(PUSH_TOKEN_KEY).catch(() => null));
    cachedToken = null;
    await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY).catch(() => {});
    if (token) {
      await notificationsRepository.unregisterPushToken(token);
    }
  } catch {
    // Best-effort cleanup on logout; server also prunes dead tokens and transfers on next login.
  }
}
