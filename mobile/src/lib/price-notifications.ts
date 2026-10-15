import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

import type { FuelPrices } from '@/types/carburant';
import { formatPrice } from '@/utils/format';

const STORAGE_KEY = 'lastFuelPrices';

// Affiche les notifications même quand l'appli est ouverte
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Compare les prix reçus avec ceux de la dernière ouverture de l'appli
 * et envoie une notification locale s'ils ont changé.
 */
export async function notifyIfPricesChanged(newPrices: FuelPrices) {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);

    if (saved) {
      const oldPrices: FuelPrices = JSON.parse(saved);

      if (
        oldPrices.gazole !== newPrices.gazole ||
        oldPrices.supercarburant !== newPrices.supercarburant ||
        oldPrices.butane !== newPrices.butane
      ) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Prix du carburant mis à jour',
            body:
              `Gazole : ${formatPrice(newPrices.gazole)} €/L • ` +
              `Super : ${formatPrice(newPrices.supercarburant)} €/L • ` +
              `Butane : ${formatPrice(newPrices.butane)} €`,
          },
          trigger: null,
        });
      }
    }

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newPrices));
  } catch (error) {
    console.error('Erreur lors de la sauvegarde des prix :', error);
  }
}

export async function sendTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Carburant Réunion',
      body: 'Test de notification réussi.',
    },
    trigger: null,
  });
}
