import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Adresse des données (prix, historique, stations).
 *
 * En ligne, il n'y a plus de serveur : les données sont des fichiers JSON
 * publiés sur GitHub Pages par l'Action « Site GitHub Pages »
 * (…/api/fuel/latest.json, …/api/fuel/history.json, …/api/stations.json).
 *
 * Ordre de priorité :
 * 1. EXPO_PUBLIC_API_URL dans mobile/.env.local (ex : http://192.168.1.26:5000).
 *    C'est le plus fiable, surtout sous WSL.
 * 2. Version web en ligne : le même site que la page (baseUrl d'Expo).
 * 3. En développement : la même machine que le serveur Metro (expo start), port 5000
 *    (le serveur Express local répond aussi aux adresses en .json).
 * 4. Sinon (appli installée), le site GitHub Pages.
 */
const BACKEND_PORT = 5000;
const ONLINE_SERVER = 'https://svperman.github.io/Carburant-';

function guessFromMetroHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri; // ex : "192.168.1.26:8081"
  if (!hostUri) return null;

  const host = hostUri.split(':')[0];
  if (!host) return null;

  return `http://${host}:${BACKEND_PORT}`;
}

function defaultUrl(): string {
  if (Platform.OS === 'web' && !__DEV__) {
    return Constants.expoConfig?.experiments?.baseUrl || '';
  }
  if (__DEV__) return guessFromMetroHost() || `http://localhost:${BACKEND_PORT}`;
  return ONLINE_SERVER;
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || defaultUrl()).replace(/\/+$/, '');

if (__DEV__) {
  console.log('API utilisée :', API_URL || '(même serveur que la page)');
}
