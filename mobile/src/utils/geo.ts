import { Linking } from 'react-native';

// Vue d'ensemble de l'île de La Réunion
export const REUNION_REGION = {
  latitude: -21.1351,
  longitude: 55.5364,
  latitudeDelta: 0.45,
  longitudeDelta: 0.45,
};

// Distance à vol d'oiseau en km (formule de Haversine)
export function calculateDistance(
  latitude1: number,
  longitude1: number,
  latitude2: number,
  longitude2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLatitude = toRad(latitude2 - latitude1);
  const dLongitude = toRad(longitude2 - longitude1);

  const a =
    Math.sin(dLatitude / 2) ** 2 +
    Math.cos(toRad(latitude1)) *
      Math.cos(toRad(latitude2)) *
      Math.sin(dLongitude / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Ouvre l'itinéraire en voiture dans Google Maps
export async function openDirections(latitude: number, longitude: number) {
  const url =
    `https://www.google.com/maps/dir/?api=1` +
    `&destination=${latitude},${longitude}` +
    `&travelmode=driving` +
    `&dir_action=navigate`;

  try {
    if (await Linking.canOpenURL(url)) {
      await Linking.openURL(url);
    }
  } catch (error) {
    console.error('Erreur ouverture Google Maps:', error);
  }
}
