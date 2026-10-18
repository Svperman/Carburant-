import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'carburant_favorites';

// Favoris partagés par tous les écrans (Accueil et Stations) :
// un favori ajouté dans un onglet apparaît tout de suite dans l'autre.
let favorites: string[] = [];
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(listener => listener());
}

function load() {
  if (!loading) {
    loading = AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        if (saved) favorites = JSON.parse(saved);
      })
      .catch(error => console.error('Erreur favoris:', error))
      .finally(() => {
        loaded = true;
        emit();
      });
  }
  return loading;
}

function setFavorites(next: string[]) {
  favorites = next;
  emit();
  if (loaded) {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(error =>
      console.error('Erreur sauvegarde favoris:', error)
    );
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Stations favorites, sauvegardées sur le téléphone
export function useFavorites() {
  const current = useSyncExternalStore(subscribe, () => favorites);

  useEffect(() => {
    load();
  }, []);

  const toggleFavorite = useCallback((stationId: string) => {
    setFavorites(
      favorites.includes(stationId)
        ? favorites.filter(id => id !== stationId)
        : [...favorites, stationId]
    );
  }, []);

  const isFavorite = useCallback(
    (stationId: string) => current.includes(stationId),
    [current]
  );

  return { favorites: current, toggleFavorite, isFavorite };
}
