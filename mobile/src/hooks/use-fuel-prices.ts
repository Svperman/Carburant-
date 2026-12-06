import { useEffect, useState } from 'react';

import { API_URL } from '@/constants/api';
import { errorMessage, fetchJson } from '@/lib/fetch-json';
import { notifyIfPricesChanged } from '@/lib/price-notifications';
import type { FuelData } from '@/types/carburant';

// Charge les prix maximums officiels depuis GET /api/fuel/latest
export function useFuelPrices() {
  const [fuel, setFuel] = useState<FuelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchJson<FuelData>('/api/fuel/latest.json')
      .then(async result => {
        if (!result?.prices) throw new Error('Réponse du serveur invalide');
        if (!active) return;
        setFuel(result);
        setLoading(false);

        await notifyIfPricesChanged(result.prices);
      })
      .catch(err => {
        console.error('Erreur API carburant:', err);
        if (!active) return;
        setError(`${errorMessage(err)} — serveur injoignable à ${API_URL || 'cette adresse'} ?`);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { fuel, loading, error };
}
