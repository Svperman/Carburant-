/**
 * Synchronisation des stations-service de La Réunion depuis OpenStreetMap.
 *
 * 1. Télécharge les stations (API Overpass). En cas d'échec, utilise la
 *    dernière copie téléchargée, puis le fichier reunion_stations.json.
 * 2. Complète les stations sans nom :
 *    - d'abord avec data/station-names.json (corrections manuelles),
 *    - sinon par géocodage inverse (Nominatim) → "Enseigne Quartier",
 *      résultat mis en cache dans data/geocode.cache.json.
 * 3. Met Gazole + SP95 par défaut quand aucun carburant n'est renseigné.
 * 4. Enregistre tout en base (upsert).
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');

const FALLBACK_FILE = path.join(ROOT, 'reunion_stations.json');
const OSM_CACHE_FILE = path.join(DATA_DIR, 'osm-stations.cache.json');
const GEOCODE_CACHE_FILE = path.join(DATA_DIR, 'geocode.cache.json');
const MANUAL_NAMES_FILE = path.join(DATA_DIR, 'station-names.json');
// Rue / commune de chaque station, retrouvées une fois pour toutes
// (scripts/geocode-stations.js) et enregistrées dans le dépôt
const PLACES_FILE = path.join(DATA_DIR, 'station-places.json');
// Nom commercial et adresse vérifiés sur Google Maps (prioritaires sur OSM)
const GOOGLE_FILE = path.join(DATA_DIR, 'station-google.json');
// Stations absentes d'OpenStreetMap, ajoutées à la main
const EXTRA_FILE = path.join(DATA_DIR, 'stations-extra.json');
// Horaires d'ouverture par jour (Google Maps + OSM)
const HOURS_FILE = path.join(DATA_DIR, 'station-hours.json');

// Serveurs Overpass gratuits, essayés dans l'ordre (souvent surchargés)
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

// Nombre de tours sur la liste de serveurs, avec une pause entre chaque tour
const OVERPASS_ROUNDS = 3;
const OVERPASS_RETRY_DELAY_MS = 15000;

// Rectangle autour de La Réunion (sud, ouest, nord, est) :
// beaucoup plus léger pour le serveur qu'une recherche par zone administrative
const REUNION_BBOX = '-21.40,55.20,-20.85,55.85';

const OVERPASS_QUERY = `
[out:json][timeout:60];
(
  node["amenity"="fuel"](${REUNION_BBOX});
  way["amenity"="fuel"](${REUNION_BBOX});
);
out center tags;
`;

// Nominatim impose un User-Agent identifiable et max 1 requête / seconde
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
const USER_AGENT = 'carburant-reunion/1.0 (projet etudiant)';
const NOMINATIM_DELAY_MS = 1100;

// Doublons connus dans OSM (même station saisie deux fois)
const DUPLICATES = new Set([
  'node/4011274485',
  'node/4356890573',
  'node/13785492337',
]);

const FUEL_TAGS = {
  Gazole: 'fuel:diesel',
  SP95: 'fuel:octane_95',
  SP98: 'fuel:octane_98',
  E10: 'fuel:e10',
  GPL: 'fuel:lpg',
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// ---------------------------------------------------------------------------
// 1. Récupération des données OSM
// ---------------------------------------------------------------------------

async function downloadFromOverpass() {
  let lastError;

  for (let round = 1; round <= OVERPASS_ROUNDS; round++) {
    if (round > 1) {
      console.log(
        `⏳ Serveurs OSM occupés, nouvel essai dans ${OVERPASS_RETRY_DELAY_MS / 1000} s ` +
        `(tentative ${round}/${OVERPASS_ROUNDS})...`
      );
      await sleep(OVERPASS_RETRY_DELAY_MS);
    }

    for (const url of OVERPASS_URLS) {
      try {
        return await downloadFrom(url);
      } catch (error) {
        lastError = error;
        console.warn(`⚠️ Overpass indisponible (${url}) : ${error.message}`);
      }
    }
  }

  throw lastError;
}

async function downloadFrom(url) {
  const response = await axios.post(
    url,
    new URLSearchParams({ data: OVERPASS_QUERY }).toString(),
    {
      timeout: 90000,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': USER_AGENT,
      },
    }
  );

  const elements = response.data?.elements;
  if (!Array.isArray(elements) || elements.length === 0) {
    throw new Error('réponse vide');
  }
  return elements;
}

async function loadOsmElements({ online }) {
  if (online) {
    try {
      const elements = await downloadFromOverpass();
      writeJson(OSM_CACHE_FILE, { downloadedAt: new Date().toISOString(), elements });
      return { elements, source: 'OpenStreetMap (en ligne)' };
    } catch (error) {
      console.warn(`⚠️ Téléchargement OSM impossible : ${error.message}`);
    }
  }

  const cache = readJson(OSM_CACHE_FILE, null);
  if (cache?.elements?.length) {
    return { elements: cache.elements, source: `copie du ${cache.downloadedAt}` };
  }

  const local = readJson(FALLBACK_FILE, null);
  if (local?.elements?.length) {
    return { elements: local.elements, source: 'reunion_stations.json' };
  }

  throw new Error('Aucune donnée de stations disponible');
}

// ---------------------------------------------------------------------------
// 2. Noms des stations sans nom
// ---------------------------------------------------------------------------

function getCoordinates(element) {
  if (typeof element.lat === 'number' && typeof element.lon === 'number') {
    return { latitude: element.lat, longitude: element.lon };
  }
  if (element.center && typeof element.center.lat === 'number') {
    return { latitude: element.center.lat, longitude: element.center.lon };
  }
  return { latitude: null, longitude: null };
}

async function reverseGeocode(latitude, longitude) {
  const response = await axios.get(NOMINATIM_URL, {
    timeout: 20000,
    headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'fr' },
    params: {
      format: 'jsonv2',
      zoom: 17,
      addressdetails: 1,
      lat: latitude,
      lon: longitude,
    },
  });

  const a = response.data?.address || {};
  const city = a.town || a.city || a.village || a.municipality || '';
  const locality =
    a.suburb || a.quarter || a.village || a.hamlet || a.neighbourhood || city;

  return {
    address: a.road || '',
    locality,
    city,
    postalCode: a.postcode || '',
  };
}

/**
 * Pour chaque station sans nom (ni correction manuelle), cherche son quartier.
 * Les résultats sont gardés en cache : une station n'est géocodée qu'une fois.
 */
async function geocodeUnnamed(elements, manualNames, { online }) {
  const places = readJson(PLACES_FILE, {});
  const cache = readJson(GEOCODE_CACHE_FILE, {});
  let added = 0;

  for (const element of elements) {
    const stationId = `osm_${element.type}_${element.id}`;
    const tags = element.tags || {};

    if (tags.name || manualNames[stationId] || cache[stationId] || places[stationId] || !online) {
      continue;
    }

    const { latitude, longitude } = getCoordinates(element);
    if (latitude === null) continue;

    try {
      cache[stationId] = await reverseGeocode(latitude, longitude);
      added++;
      await sleep(NOMINATIM_DELAY_MS);
    } catch (error) {
      console.warn(`⚠️ Géocodage impossible pour ${stationId} : ${error.message}`);
    }
  }

  if (added > 0) {
    writeJson(GEOCODE_CACHE_FILE, cache);
  }

  return { cache, added };
}

// ---------------------------------------------------------------------------
// 3. Conversion OSM → format de la base
// ---------------------------------------------------------------------------

function fuelValue(tags, tagName) {
  if (tags[tagName] === 'yes') return 1;
  if (tags[tagName] === 'no') return 0;
  return null;
}

function distanceMeters(lat1, lon1, lat2, lon2) {
  const toRad = deg => (deg * Math.PI) / 180;
  const x = toRad(lon2 - lon1) * Math.cos(toRad((lat1 + lat2) / 2));
  const y = toRad(lat2 - lat1);
  return 6371000 * Math.hypot(x, y);
}

let PLACES = {};
let GOOGLE = {};
let HOURS = {};

// Orthographe unique des marques (OSM contient "TOTAL", "Total Energies", "ViTO"...)
const BRAND_ALIASES = {
  total: 'TotalEnergies',
  'total energies': 'TotalEnergies',
  totalenergies: 'TotalEnergies',
  vito: 'Vito',
  engen: 'Engen',
  tamoil: 'Tamoil',
  ola: 'Ola Energy',
  'ola energy': 'Ola Energy',
  shell: 'Shell',
  elf: 'Elf',
  esso: 'Esso',
  caltex: 'Caltex',
};

const normalize = text =>
  String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function canonicalBrand(text) {
  return BRAND_ALIASES[normalize(text)] || text || '';
}

/**
 * Un nom est "générique" s'il ne contient que la marque
 * ("Vito", "Station Engen", "Station service TOTAL"...) : il ne permet pas
 * de distinguer la station des autres de la même enseigne.
 */
function genericBrandName(name) {
  const core = normalize(name)
    .replace(/^(station service|station essence|station)\s+/, '')
    .trim();
  return BRAND_ALIASES[core] || null;
}

function convertStation(element, manualNames, geocodeCache) {
  const tags = element.tags || {};
  const stationId = `osm_${element.type}_${element.id}`;
  const { latitude, longitude } = getCoordinates(element);

  const manual = manualNames[stationId] || {};
  const google = GOOGLE[stationId] || {};
  const geo = geocodeCache[stationId] || {};
  const place = PLACES[stationId] || {};
  // La marque affichée sur Google (ex : une ancienne Elf devenue Vito) prime
  const googleBrand = Object.values(BRAND_ALIASES).find(b => (google.name || '').startsWith(b + ' '));
  const brand = canonicalBrand(manual.brand || googleBrand || tags.brand || tags.operator || '');

  const street = tags['addr:street'] || '';
  const houseNumber = tags['addr:housenumber'] || '';
  const osmAddress = houseNumber && street
    ? `${houseNumber} ${street}`
    : street || tags.address || '';

  const city = manual.city || google.city || tags['addr:city'] || geo.city || place.city || '';
  const locality = geo.locality || place.locality || city;
  const generatedName = locality ? `${brand || 'Station'} ${locality}` : '';

  // "Vito" tout court → "Vito Saint-Gilles-les-Hauts"
  const genericBrand = tags.name ? genericBrandName(tags.name) : null;
  const osmName = genericBrand
    ? (locality ? `${genericBrand} ${locality}` : genericBrand)
    : tags.name;

  const fuels = {};
  for (const [fuel, tag] of Object.entries(FUEL_TAGS)) {
    fuels[fuel] = fuelValue(tags, tag);
  }

  // Aucun carburant renseigné : les deux carburants plafonnés par défaut
  const fuelsEstimated = Object.values(fuels).every(value => value === null);
  if (fuelsEstimated) {
    fuels.Gazole = 1;
    fuels.SP95 = 1;
  }

  const name = manual.name || google.name || osmName || generatedName || brand || 'Station sans nom';

  return {
    stationId,
    name,
    // Nom construit automatiquement (et donc à rendre unique si besoin)
    nameGenerated: !manual.name && !google.name && (!tags.name || !!genericBrand),
    brand,
    address: manual.address || google.address || osmAddress || geo.address || place.address || '',
    postalCode: manual.postalCode || google.postalCode || tags['addr:postcode'] || geo.postalCode || place.postalCode || '',
    city,
    latitude,
    longitude,
    fuels,
    fuelsEstimated,
    // Semaine au format JSON (lundi → dimanche), vide si inconnue
    openingHours: HOURS[stationId] ? JSON.stringify(HOURS[stationId]) : '',
    source: 'OpenStreetMap',
    sourceId: stationId,
    lastUpdate: new Date().toISOString(),
  };
}

// Deux stations avec le même nom → on ajoute la commune si elle les distingue,
// sinon un numéro : "Vito Saint-Pierre", "Vito Saint-Pierre (2)"...
function makeNamesUnique(stations) {
  const groups = new Map();
  for (const station of stations) {
    const key = normalize(station.name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(station);
  }

  for (const group of groups.values()) {
    if (group.length < 2) continue;

    // 1) La commune suffit-elle à les distinguer ?
    const cities = group.map(s => s.city || '');
    const citiesUnique = new Set(cities).size === group.length && cities.every(Boolean);
    const alreadyHasCity = group.every(s => normalize(s.name).includes(normalize(s.city)));
    if (citiesUnique && !alreadyHasCity) {
      group.forEach(s => {
        s.name = `${s.name} (${s.city})`;
      });
      continue;
    }

    // 2) Sinon, numérotation dans l'ordre (stable d'un import à l'autre)
    group
      .sort((a, b) => a.stationId.localeCompare(b.stationId))
      .forEach((s, index) => {
        if (index > 0) s.name = `${s.name} (${index + 1})`;
      });
  }
}

// ---------------------------------------------------------------------------
// 4. Synchronisation complète
// ---------------------------------------------------------------------------

let running = false;

/**
 * @param {object} db         instance de db/database.js
 * @param {object} options
 * @param {boolean} options.online  false = n'utilise que les fichiers locaux
 */
async function syncStations(db, { online = true } = {}) {
  if (running) {
    return { success: false, message: 'Synchronisation déjà en cours' };
  }
  running = true;

  try {
    console.log('⛽ Synchronisation des stations OpenStreetMap...');

    const { elements, source } = await loadOsmElements({ online });
    const fuelElements = elements.filter(
      element =>
        (element.tags?.amenity === 'fuel' || !element.tags?.amenity) &&
        !DUPLICATES.has(`${element.type}/${element.id}`)
    );

    const manualNames = readJson(MANUAL_NAMES_FILE, {});
    PLACES = readJson(PLACES_FILE, {});
    GOOGLE = readJson(GOOGLE_FILE, {});
    HOURS = readJson(HOURS_FILE, {}).hours || {};
    const { cache, added } = await geocodeUnnamed(fuelElements, manualNames, { online });

    const stations = fuelElements
      .map(element => convertStation(element, manualNames, cache))
      .filter(station => station.latitude !== null);

    // Stations supplémentaires (relevées sur Google Maps) :
    // ajoutées seulement si aucune station OSM n'est à moins de 150 m
    for (const extra of readJson(EXTRA_FILE, {}).stations || []) {
      const alreadyThere = stations.some(
        s => distanceMeters(s.latitude, s.longitude, extra.latitude, extra.longitude) < 150
      );
      if (alreadyThere) continue;

      stations.push({
        stationId: extra.id,
        name: extra.name,
        brand: canonicalBrand(extra.brand || ''),
        address: extra.address || '',
        postalCode: extra.postalCode || '',
        city: extra.city || '',
        latitude: extra.latitude,
        longitude: extra.longitude,
        // Carburants inconnus : les deux carburants plafonnés par défaut
        fuels: { Gazole: 1, SP95: 1, SP98: null, E10: null, GPL: null },
        fuelsEstimated: true,
        openingHours: HOURS[extra.id] ? JSON.stringify(HOURS[extra.id]) : '',
        source: 'Google Maps',
        sourceId: extra.id,
        lastUpdate: new Date().toISOString(),
      });
    }

    makeNamesUnique(stations);

    let imported = 0;
    let errors = 0;

    for (const station of stations) {
      try {
        await db.upsertStation(station);
        imported++;
      } catch (error) {
        errors++;
        console.error(`❌ Station ${station.stationId} : ${error.message}`);
      }
    }

    const result = {
      success: errors === 0,
      source,
      total: stations.length,
      imported,
      errors,
      geocoded: added,
      unnamed: stations.filter(s => s.name === 'Station sans nom').length,
      fuelsEstimated: stations.filter(s => s.fuelsEstimated).length,
    };

    console.log(
      `✅ Stations synchronisées : ${imported}/${stations.length} ` +
      `(source : ${source}, ${added} géocodée(s), ${errors} erreur(s))`
    );

    return result;
  } catch (error) {
    console.error('❌ Synchronisation des stations échouée :', error.message);
    return { success: false, message: error.message };
  } finally {
    running = false;
  }
}

module.exports = {
  syncStations,
  convertStation,
  loadOsmElements,
  reverseGeocode,
  getCoordinates,
  DUPLICATES,
  PLACES_FILE,
  MANUAL_NAMES_FILE,
  NOMINATIM_DELAY_MS,
};
