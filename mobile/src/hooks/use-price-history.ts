import { useEffect, useState } from 'react';

import { errorMessage, fetchJson } from '@/lib/fetch-json';
import type { PriceHistoryPoint } from '@/types/carburant';

// Charge l'évolution mensuelle des prix depuis GET /api/fuel/history
export function usePriceHistory() {
  const [history, setHistory] = useState<PriceHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchJson<{ data?: PriceHistoryPoint[] }>('/api/fuel/history.json')
      .then(result => {
        if (active) setHistory(Array.isArray(result?.data) ? result.data : []);
      })
      .catch(err => {
        console.error('Erreur API historique:', err);
        if (active) setError(errorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { history, loading, error };
}
