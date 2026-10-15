const fs = require('fs');
const path = require('path');

const Database = require('../db/database');

const JSON_FILE = path.join(__dirname, '..', 'reunion_stations.json');

// Noms et adresses complétés à la main pour les stations sans nom dans OSM
// (localisation retrouvée par géocodage inverse OpenStreetMap / Nominatim)
const NAMES_FILE = path.join(__dirname, '..', 'data', 'station-names.json');
const MANUAL_NAMES = fs.existsSync(NAMES_FILE)
  ? JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8'))
  : {};

console.log('========================================');
console.log(' IMPORT DES STATIONS OSM - LA RÉUNION');
console.log('========================================');

if (!fs.existsSync(JSON_FILE)) {
  console.error(`❌ Fichier introuvable : ${JSON_FILE}`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));

if (!data.elements || !Array.isArray(data.elements)) {
  console.error('❌ Format JSON OSM invalide.');
  process.exit(1);
}

const DUPLICATES = new Map([
  ['node/4011274485', 'way/379496591'],
  ['node/4356890573', 'way/437907497'],
  ['node/13785492337', 'way/131435565']
]);

function getTags(element) {
  return element.tags || {};
}

function getCoordinates(element) {
  if (
    element.type === 'node' &&
    typeof element.lat === 'number' &&
    typeof element.lon === 'number'
  ) {
    return {
      latitude: element.lat,
      longitude: element.lon
    };
  }

  if (
    element.center &&
    typeof element.center.lat === 'number' &&
    typeof element.center.lon === 'number'
  ) {
    return {
      latitude: element.center.lat,
      longitude: element.center.lon
    };
  }

  return {
    latitude: null,
    longitude: null
  };
}

function fuelValue(tags, tagName) {
  if (tags[tagName] === 'yes') {
    return 1;
  }

  if (tags[tagName] === 'no') {
    return 0;
  }

  return null;
}

function convertStation(element) {
  const tags = getTags(element);
  const coordinates = getCoordinates(element);

  const stationId = `osm_${element.type}_${element.id}`;

  const street = tags['addr:street'] || '';
  const houseNumber = tags['addr:housenumber'] || '';

  let address = '';

  if (houseNumber && street) {
    address = `${houseNumber} ${street}`;
  } else if (street) {
    address = street;
  } else {
    address = tags.address || '';
  }

  // Complément manuel, utilisé seulement si OSM ne donne pas l'information
  const manual = MANUAL_NAMES[stationId] || {};

  const fuels = {
    Gazole: fuelValue(tags, 'fuel:diesel'),
    SP95: fuelValue(tags, 'fuel:octane_95'),
    SP98: fuelValue(tags, 'fuel:octane_98'),
    E10: fuelValue(tags, 'fuel:e10'),
    GPL: fuelValue(tags, 'fuel:lpg')
  };

  // Aucun carburant renseigné dans OSM : on met par défaut les deux
  // carburants plafonnés par la préfecture (gazole + sans-plomb),
  // vendus dans les stations de l'île, en les marquant "à confirmer".
  const fuelsEstimated = Object.values(fuels).every(value => value === null);

  if (fuelsEstimated) {
    fuels.Gazole = 1;
    fuels.SP95 = 1;
  }

  return {
    stationId,

    name: tags.name || manual.name || tags.brand || 'Station sans nom',

    brand: tags.brand || tags.operator || '',

    address: address || manual.address || '',

    postalCode: tags['addr:postcode'] || manual.postalCode || '',

    city: tags['addr:city'] || manual.city || '',

    latitude: coordinates.latitude,

    longitude: coordinates.longitude,

    fuels,

    fuelsEstimated,

    openingHours: tags.opening_hours || '',

    source: 'OpenStreetMap',

    sourceId: stationId,

    lastUpdate: new Date().toISOString()
  };
}

async function main() {
  const stations = [];

  for (const element of data.elements) {
    const elementId = `${element.type}/${element.id}`;

    if (DUPLICATES.has(elementId)) {
      continue;
    }

    stations.push(convertStation(element));
  }

  console.log('');
  console.log(`Stations à importer : ${stations.length}`);
  console.log('');

  const db = new Database();

  db.init();

  // On attend que SQLite soit initialisé.
  await new Promise(resolve => setTimeout(resolve, 500));

  let imported = 0;
  let errors = 0;

  for (const station of stations) {
    try {
      await db.upsertStation(station);
      imported++;

      console.log(
        `✅ ${imported}/${stations.length} - ${station.name}`
      );
    } catch (error) {
      errors++;

      console.error(
        `❌ Erreur pour ${station.stationId}:`,
        error.message
      );
    }
  }

  const count = await db.getStationCount();

  console.log('');
  console.log('========================================');
  console.log(' IMPORT TERMINÉ');
  console.log('========================================');
  console.log(`Stations traitées : ${stations.length}`);
  console.log(`Importées         : ${imported}`);
  console.log(`Erreurs           : ${errors}`);
  console.log(`Stations en DB    : ${count}`);
  console.log('========================================');

  await db.close();
}

main().catch(error => {
  console.error('');
  console.error('❌ ERREUR FATALE :', error);
  process.exit(1);
});
