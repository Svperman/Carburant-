import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { API_URL } from '@/constants/api';

const ANDROID_CHANNEL_ID = 'prix-carburant';

/**
 * Demande la permission, crée le canal Android, puis récupère le token Expo
 * et l'enregistre auprès du backend.
 *
 * Ne lance jamais d'erreur : en cas de souci (Expo Go, simulateur,
 * permission refusée, serveur injoignable), on log et on continue,
 * les notifications locales restent utilisables.
 */
export async function registerForPushNotifications(): Promise<string | null> {
  try {
    // Sur Android 13+, le canal doit exister AVANT la demande de permission
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: 'Prix du carburant',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }

    if (status !== 'granted') {
      console.log('Permission de notification refusée');
      return null;
    }

    if (!Device.isDevice) {
      console.log('Notifications push indisponibles sur simulateur');
      return null;
    }

    // Expo Go ne gère plus les notifications push distantes (Android depuis SDK 53).
    // Il faut un build de développement (eas build --profile development).
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
      console.log(
        'Expo Go : notifications push distantes désactivées (notifications locales OK).'
      );
      return null;
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      console.log('projectId EAS introuvable dans app.json');
      return null;
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({ projectId })
    ).data;

    console.log('Expo Push Token :', token);

    const response = await fetch(`${API_URL}/api/notifications/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });

    if (!response.ok) {
      console.log('Enregistrement du token refusé :', response.status);
    }

    return token;
  } catch (error) {
    console.log('Notifications push non configurées :', error);
    return null;
  }
}
