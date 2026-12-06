import { useEffect, useState } from 'react';

import { errorMessage, fetchJson } from '@/lib/fetch-json';
import type { Station } from '@/types/carburant';

// Une seule requête partagée par tous les écrans
let request: Promise<Station[]> | null = null;

function fetchStations(): Promise<Station[]> {
  if (!request) {
    request = fetchJson<unknown>('/api/stations.json')
      .then(result => (Array.isArray(result) ? (result as Station[]) : []))
      .catch(error => {
        request = null; // on pourra réessayer
        throw error;
      });
  }
  return request;
}

// Charge la liste des stations-service depuis GET /api/stations
export function useStations() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchStations()
      .then(result => {
        if (!active) return;
        setStations(result);
        setLoading(false);
      })
      .catch(err => {
        if (!active) return;
        console.error('Erreur API stations:', err);
        setError(errorMessage(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { stations, loading, error };
}
