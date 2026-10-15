import Constants from 'expo-constants';

/**
 * Adresse du backend Express.
 *
 * Ordre de priorité :
 * 1. EXPO_PUBLIC_API_URL dans mobile/.env.local (ex: http://192.168.1.26:5000
 *    ou l'URL d'un serveur hébergé). C'est le plus fiable, surtout sous WSL.
 * 2. Sinon, la même machine que le serveur Metro (expo start), port 5000.
 * 3. Sinon, localhost (utile pour la version web).
 */
const BACKEND_PORT = 5000;

function guessFromMetroHost(): string | null {
  const hostUri = Constants.expoConfig?.hostUri; // ex: "192.168.1.26:8081"
  if (!hostUri) return null;

  const host = hostUri.split(':')[0];
  if (!host) return null;

  return `http://${host}:${BACKEND_PORT}`;
}

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ||
  guessFromMetroHost() ||
  `http://localhost:${BACKEND_PORT}`
).replace(/\/+$/, '');

if (__DEV__) {
  console.log('API utilisée :', API_URL);
}
