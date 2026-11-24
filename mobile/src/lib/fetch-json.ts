import { API_URL } from '@/constants/api';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Pauses entre les essais : le serveur gratuit (Render) peut mettre près
// d'une minute à se réveiller, et renvoie des erreurs 502/503 pendant ce temps
const RETRY_DELAYS_MS = [3000, 8000, 15000, 25000];

/**
 * GET ${API_URL}${path} en JSON, avec nouveaux essais automatiques quand le
 * réseau ou le serveur ne répond pas (erreur réseau ou 5xx). Une erreur 4xx
 * n'est pas retentée : elle ne changerait pas en réessayant.
 */
export async function fetchJson<T>(path: string): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) await sleep(RETRY_DELAYS_MS[attempt - 1]);

    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`);
    } catch (error) {
      lastError = error; // réseau coupé ou serveur endormi
      continue;
    }

    if (response.ok) return (await response.json()) as T;

    lastError = new Error(`Serveur : erreur ${response.status}`);
    if (response.status < 500) break;
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
