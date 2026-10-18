/**
 * Retrouve la rue et la commune des stations qui n'en ont pas dans OpenStreetMap,
 * et les enregistre dans data/station-places.json (fichier versionné dans Git).
 *
 *   node scripts/geocode-stations.js          seulement les stations pas encore traitées
 *   node scripts/geocode-stations.js --all    refait toutes les stations
 *
 * Utilise Nominatim (OpenStreetMap), limité à 1 requête par seconde :
 * compter environ 2 minutes pour une centaine de stations.
 * Lancé à la demande depuis GitHub (onglet Actions → "Géocodage des stations").
 */
const fs = require('fs');
const {
  loadOsmElements,
  reverseGeocode,
  getCoordinates,
  DUPLICATES,
  PLACES_FILE,
  MANUAL_NAMES_FILE,
  NOMINATIM_DELAY_MS,
} = require('../utils/osmStations');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

async function main() {
  const redoAll = process.argv.includes('--all');
  const { elements, source } = await loadOsmElements({ online: true });
  console.log(`Stations OSM : ${elements.length} (source : ${source})`);

  const manualNames = readJson(MANUAL_NAMES_FILE);
  const places = redoAll ? {} : readJson(PLACES_FILE);

  const todo = elements.filter(element => {
    const tags = element.tags || {};
    const stationId = `osm_${element.type}_${element.id}`;
    if (DUPLICATES.has(`${element.type}/${element.id}`)) return false;
    if (manualNames[stationId] || places[stationId]) return false;
    // Déjà complète dans OSM : rien à chercher
    return !(tags['addr:city'] && tags['addr:street']);
  });

  console.log(`À géocoder : ${todo.length}`);

  let done = 0;
  let failed = 0;

  for (const element of todo) {
    const stationId = `osm_${element.type}_${element.id}`;
    const { latitude, longitude } = getCoordinates(element);
    if (latitude === null) continue;

    try {
      places[stationId] = await reverseGeocode(latitude, longitude);
      done++;
      if (done % 10 === 0) console.log(`… ${done}/${todo.length}`);
    } catch (error) {
      failed++;
      console.warn(`⚠️ ${stationId} : ${error.message}`);
    }

    await sleep(NOMINATIM_DELAY_MS);
  }

  // Tri par identifiant pour des différences Git lisibles
  const sorted = Object.fromEntries(
    Object.entries(places).sort(([a], [b]) => a.localeCompare(b))
  );
  fs.writeFileSync(PLACES_FILE, JSON.stringify(sorted, null, 2) + '\n');

  console.log(`✅ ${done} station(s) géocodée(s), ${failed} échec(s) → ${PLACES_FILE}`);
  if (failed > 0 && done === 0) process.exit(1);
}

main().catch(error => {
  console.error('❌ Erreur :', error.message);
  process.exit(1);
});
