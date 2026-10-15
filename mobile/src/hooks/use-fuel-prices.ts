import { useEffect, useState } from 'react';

import { API_URL } from '@/constants/api';
import { notifyIfPricesChanged } from '@/lib/price-notifications';
import type { FuelData } from '@/types/carburant';

// Charge les prix maximums officiels depuis GET /api/fuel/latest
export function useFuelPrices() {
  const [fuel, setFuel] = useState<FuelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/fuel/latest`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Serveur : erreur ${response.status}`);
        }
        return response.json();
      })
      .then(async (result: FuelData) => {
        if (!result?.prices) {
          throw new Error('Réponse du serveur invalide');
        }

        setFuel(result);
        setLoading(false);

        await notifyIfPricesChanged(result.prices);
      })
      .catch(err => {
        console.error('Erreur API carburant:', err);
        setError(`${err?.message ?? err} — serveur injoignable à ${API_URL} ?`);
        setLoading(false);
      });
  }, []);

  return { fuel, loading, error };
}
