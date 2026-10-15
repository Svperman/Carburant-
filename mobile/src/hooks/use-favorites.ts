import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'carburant_favorites';

// Stations favorites, sauvegardées sur le téléphone
export function useFavorites() {
  const [favorites, setFavorites] = useState<string[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        loaded.current = true;
        if (saved) {
          setFavorites(JSON.parse(saved));
        }
      })
      .catch(error => {
        loaded.current = true;
        console.error('Erreur favoris:', error);
      });
  }, []);

  useEffect(() => {
    // Ne pas écraser les favoris enregistrés avant qu'ils soient chargés
    if (!loaded.current) return;

    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(favorites)).catch(error =>
      console.error('Erreur sauvegarde favoris:', error)
    );
  }, [favorites]);

  const toggleFavorite = useCallback((stationId: string) => {
    setFavorites(current =>
      current.includes(stationId)
        ? current.filter(id => id !== stationId)
        : [...current, stationId]
    );
  }, []);

  const isFavorite = useCallback(
    (stationId: string) => favorites.includes(stationId),
    [favorites]
  );

  return { favorites, toggleFavorite, isFavorite };
}
