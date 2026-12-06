import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const ANDROID_CHANNEL_ID = 'prix-carburant';

/**
 * Demande la permission et crée le canal Android des notifications locales.
 *
 * Ne lance jamais d'erreur : en cas de souci (Expo Go, simulateur,
 * permission refusée), on log et on continue.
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

    // Plus de serveur (site statique GitHub Pages) : pas de notification push
    // envoyée à distance. Les notifications locales « les prix ont changé »
    // (lib/price-notifications.ts) utilisent la permission et le canal ci-dessus.
    return null;
  } catch (error) {
    console.log('Notifications push non configurées :', error);
    return null;
  }
}
