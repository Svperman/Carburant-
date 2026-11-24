import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Adresse du backend Express.
 *
 * Ordre de priorité :
 * 1. EXPO_PUBLIC_API_URL dans mobile/.env.local (ex : http://192.168.1.26:5000
 *    ou l'URL d'un serveur hébergé). C'est le plus fiable, surtout sous WSL.
 * 2. Version web en ligne (/app) : le même serveur que la page (adresse relative).
 * 3. En développement : la même machine que le serveur Metro (expo start), port 5000.
 * 4. Sinon (appli installée), le serveur en ligne sur Render.
 */
const BACKEND_PORT = 5000;
const ONLINE_SERVER = 'https://carburant-reunion.onrender.com';

function guessFromMetroHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri; // ex : "192.168.1.26:8081"
  if (!hostUri) return null;

  const host = hostUri.split(':')[0];
  if (!host) return null;

  return `http://${host}:${BACKEND_PORT}`;
}

function defaultUrl(): string {
  if (Platform.OS === 'web' && !__DEV__) return '';
  if (__DEV__) return guessFromMetroHost() || `http://localhost:${BACKEND_PORT}`;
  return ONLINE_SERVER;
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || defaultUrl()).replace(/\/+$/, '');

if (__DEV__) {
  console.log('API utilisée :', API_URL || '(même serveur que la page)');
}
