import type { Station } from '@/types/carburant';

// "Saint-Étienne" → "saint-etienne" : recherche sans accents ni majuscules
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// Texte de recherche de chaque station, calculé une seule fois
const searchKeys = new WeakMap<Station, string>();

function searchKey(station: Station): string {
  let key = searchKeys.get(station);
  if (key === undefined) {
    key = normalizeText(
      [station.name, station.brand, station.city, station.address].filter(Boolean).join(' ')
    );
    searchKeys.set(station, key);
  }
  return key;
}

// `query` doit déjà être passé par normalizeText()
export function matchesSearch(station: Station, query: string): boolean {
  return !query || searchKey(station).includes(query);
}

// Comparateur français créé une seule fois : localeCompare(…, 'fr') en recréait
// un à chaque comparaison, soit des dizaines de milliers par tri
const collator = new Intl.Collator('fr', { sensitivity: 'base' });

export function compareByName(a: Station, b: Station): number {
  return collator.compare(a.name || '', b.name || '');
}
