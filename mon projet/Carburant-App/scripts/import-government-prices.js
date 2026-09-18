const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { execFileSync } = require('child_process');
const xml2js = require('xml2js');

const Database = require('../db/database');

const URL =
  'https://donnees.roulez-eco.fr/opendata/instantane';

const TEMP_DIR = path.join(__dirname, '../data/government-prices');
const ZIP_FILE = path.join(TEMP_DIR, 'instantane.zip');

function toNumber(value) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const number = Number(String(value).replace(',', '.'));

  return Number.isFinite(number) ? number : null;
}

function getFuelColumn(name) {
  switch (name) {
    case 'Gazole':
      return 'gazole';

    case 'SP95':
      return 'sp95';

    case 'SP98':
      return 'sp98';

    case 'E10':
      return 'e10';

    case 'GPLc':
      return 'gpl';

    default:
      return null;
  }
}

function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371000;

  const toRadians = (degrees) => degrees * Math.PI / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function findNearestStation(governmentStation, osmStations) {
  let nearest = null;
  let smallestDistance = Infinity;

  for (const station of osmStations) {
    if (
      station.latitude === null ||
      station.longitude === null ||
      governmentStation.latitude === null ||
      governmentStation.longitude === null
    ) {
      continue;
    }

    const distance = haversineDistance(
      governmentStation.latitude,
      governmentStation.longitude,
      station.latitude,
      station.longitude
    );

    if (distance < smallestDistance) {
      smallestDistance = distance;
      nearest = station;
    }
  }

  if (!nearest) {
    return null;
  }

  return {
    station: nearest,
    distance: smallestDistance
  };
}

async function downloadFile() {
  fs.mkdirSync(TEMP_DIR, { recursive: true });

  console.log('Téléchargement du flux officiel...');

  const response = await axios.get(URL, {
    responseType: 'arraybuffer',
    timeout: 60000
  });

  fs.writeFileSync(ZIP_FILE, response.data);

  console.log(`ZIP téléchargé : ${ZIP_FILE}`);
}

function extractZip() {
  console.log('Extraction du fichier XML...');

  execFileSync(
    'unzip',
    ['-o', ZIP_FILE, '-d', TEMP_DIR],
    { stdio: 'inherit' }
  );
}

function findXmlFile() {
  const files = fs.readdirSync(TEMP_DIR);

  const xmlFile = files.find(
    (file) => file.toLowerCase().endsWith('.xml')
  );

  if (!xmlFile) {
    throw new Error('Aucun fichier XML trouvé après extraction.');
  }

  return path.join(TEMP_DIR, xmlFile);
}

async function parseGovernmentStations(xmlFile) {
  console.log('Lecture du XML...');

  const xml = fs.readFileSync(xmlFile, 'utf8');

  const result = await xml2js.parseStringPromise(xml);

  const pdvList = result?.pdv_liste?.pdv || [];

  const stations = [];

  for (const pdv of pdvList) {
    const attributes = pdv.$ || {};

    const postalCode = String(attributes.cp || '');

    // On garde uniquement La Réunion.
    if (!postalCode.startsWith('974')) {
      continue;
    }

    const latitude = toNumber(attributes.latitude);
    const longitude = toNumber(attributes.longitude);

    const station = {
      governmentStationId: attributes.id || null,
      postalCode,
      latitude:
        latitude !== null ? latitude / 100000 : null,
      longitude:
        longitude !== null ? longitude / 100000 : null,
      prices: {}
    };

    const prices = pdv.prix || [];

    for (const price of prices) {
      const priceAttributes = price.$ || {};

      const column = getFuelColumn(priceAttributes.nom);

      if (!column) {
        continue;
      }

      station.prices[column] = {
        value: toNumber(priceAttributes.valeur),
        updatedAt: priceAttributes.maj || null
      };
    }

    stations.push(station);
  }

  return stations;
}

async function main() {
  const db = new Database();

  try {
    db.init();

    await new Promise((resolve) => setTimeout(resolve, 500));

    await downloadFile();

    extractZip();

    const xmlFile = findXmlFile();

    const governmentStations =
      await parseGovernmentStations(xmlFile);

    console.log(
      `Stations gouvernementales trouvées à La Réunion : ${governmentStations.length}`
    );

    const osmStations = await db.getStations();

    console.log(
      `Stations OSM présentes dans la base : ${osmStations.length}`
    );

    let matched = 0;
    let unmatched = 0;

    for (const governmentStation of governmentStations) {
      const result = findNearestStation(
        governmentStation,
        osmStations
      );

      if (!result || result.distance > 150) {
        unmatched++;

        console.log(
          `⚠️ Pas de correspondance : gouvernement=${governmentStation.governmentStationId}`
        );

        continue;
      }

      matched++;

      console.log(
        `✅ ${governmentStation.governmentStationId} -> ${result.station.station_id} (${Math.round(result.distance)} m)`
      );
    }

    console.log('');
    console.log('========== RÉSULTAT ==========');
    console.log(`Stations gouvernementales : ${governmentStations.length}`);
    console.log(`Correspondances : ${matched}`);
    console.log(`Sans correspondance : ${unmatched}`);
    console.log('==============================');

  } catch (error) {
    console.error('❌ Erreur :', error);
  } finally {
    await db.close();
  }
}

main();
