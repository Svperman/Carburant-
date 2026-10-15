import { useEffect, useState } from 'react';

import { API_URL } from '@/constants/api';
import type { PriceHistoryPoint } from '@/types/carburant';

// Charge l'évolution mensuelle des prix depuis GET /api/fuel/history
export function usePriceHistory() {
  const [history, setHistory] = useState<PriceHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/fuel/history`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Serveur : erreur ${response.status}`);
        }
        return response.json();
      })
      .then(result => {
        setHistory(Array.isArray(result?.data) ? result.data : []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Erreur API historique:', err);
        setError(String(err?.message ?? err));
        setLoading(false);
      });
  }, []);

  return { history, loading, error };
}
