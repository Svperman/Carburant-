// Types partagés de l'appli Carburant Réunion

export type FuelPrices = {
  gazole: number | null;
  supercarburant: number | null;
  butane: number | null;
};

// Réponse de GET /api/fuel/latest
export type FuelData = {
  region: string;
  source: string;
  date: string;
  date_validity: string;
  prices: FuelPrices;
  previous?: FuelPrices;
  variation_gazole?: string;
  variation_sp95?: string;
  variation_butane?: string;
  fromDatabase?: boolean;
};

// Un mois de GET /api/fuel/history (month = "2026-10")
export type PriceHistoryPoint = {
  month: string;
  gazole: number | null;
  sp95: number | null;
  butane: number | null;
};

// Une station de GET /api/stations (1 = carburant disponible)
export type Station = {
  station_id: string;
  name?: string | null;
  brand?: string | null;
  address?: string | null;
  city?: string | null;
  latitude: number | string;
  longitude: number | string;
  gazole?: number | null;
  sp95?: number | null;
  sp98?: number | null;
  e10?: number | null;
  gpl?: number | null;
  // 1 = carburants non renseignés, Gazole + SP95 mis par défaut
  fuels_estimated?: number | null;
  // Horaires de la semaine (texte JSON, voir utils/hours.ts)
  opening_hours?: string | null;
  // Ajoutée côté appli en mode "autour de moi"
  distance?: number;
};

export const FUEL_FILTERS = ['Tous', 'Gazole', 'SP95', 'SP98', 'E10', 'GPL'] as const;

export type FuelFilter = (typeof FUEL_FILTERS)[number];
