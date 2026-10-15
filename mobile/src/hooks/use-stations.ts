import { useEffect, useState } from 'react';

import { API_URL } from '@/constants/api';
import type { Station } from '@/types/carburant';

// Charge la liste des stations-service depuis GET /api/stations
export function useStations() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/api/stations`)
      .then(response => {
        if (!response.ok) {
          throw new Error(`Serveur : erreur ${response.status}`);
        }
        return response.json();
      })
      .then(result => {
        setStations(Array.isArray(result) ? result : []);
        setLoading(false);
      })
      .catch(err => {
        console.error('Erreur API stations:', err);
        setError(String(err?.message ?? err));
        setLoading(false);
      });
  }, []);

  return { stations, loading, error };
}
