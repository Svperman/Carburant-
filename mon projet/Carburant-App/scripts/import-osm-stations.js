/**
 * Import manuel des stations-service de La Réunion.
 *
 *   node scripts/import-osm-stations.js            télécharge depuis OpenStreetMap
 *   node scripts/import-osm-stations.js --offline  utilise seulement les fichiers locaux
 *
 * Le serveur fait la même chose automatiquement (voir scheduler/stationScheduler.js).
 */
const Database = require('../db/database');
const { syncStations } = require('../utils/osmStations');

async function main() {
  const online = !process.argv.includes('--offline');

  console.log('========================================');
  console.log(' IMPORT DES STATIONS OSM - LA RÉUNION');
  console.log(` Mode : ${online ? 'en ligne' : 'hors ligne'}`);
  console.log('========================================');

  const db = new Database();
  db.init();

  // On attend que SQLite soit initialisé
  await new Promise(resolve => setTimeout(resolve, 500));

  const result = await syncStations(db, { online });
  const count = await db.getStationCount();

  console.log('');
  console.log('========================================');
  console.log(' IMPORT TERMINÉ');
  console.log('========================================');
  if (result.message) console.log(`Message                : ${result.message}`);
  console.log(`Source                 : ${result.source ?? '—'}`);
  console.log(`Stations traitées      : ${result.total ?? 0}`);
  console.log(`Importées              : ${result.imported ?? 0}`);
  console.log(`Erreurs                : ${result.errors ?? 0}`);
  console.log(`Noms trouvés en ligne  : ${result.geocoded ?? 0}`);
  console.log(`Encore sans nom        : ${result.unnamed ?? 0}`);
  console.log(`Carburants par défaut  : ${result.fuelsEstimated ?? 0}`);
  console.log(`Stations en base       : ${count}`);
  console.log('========================================');

  await db.close();
  process.exit(result.success ? 0 : 1);
}

main().catch(error => {
  console.error('❌ ERREUR FATALE :', error);
  process.exit(1);
});
