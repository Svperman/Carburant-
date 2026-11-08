const cron = require('node-cron');
const { syncStations } = require('../utils/osmStations');

/**
 * Mise à jour automatique des stations-service :
 * - au démarrage du serveur si la base n'a encore aucune station (sans attendre),
 * - puis une fois par mois (le 1er à 4h par défaut, variable STATIONS_CRON).
 */
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Si la base est vide (ex. : serveur Render qui se réveille), importe tout de
 * suite les stations depuis les fichiers du dépôt. Les routes /api/stations
 * attendent la fin de cet import (db.stationsReady) pour ne jamais répondre
 * une liste vide pendant les premières secondes.
 */
async function importLocalIfEmpty(db) {
  // La base s'ouvre en arrière-plan : on réessaie tant que la table n'existe pas
  for (let attempt = 1; attempt <= 40; attempt++) {
    try {
      const count = await db.getStationCount();
      if (count === 0) {
        // 1) Import immédiat depuis les fichiers du dépôt (quelques secondes)
        console.log('⛽ Aucune station en base : import depuis les fichiers locaux...');
        await syncStations(db, { online: false });

        // 2) Puis mise à jour en ligne depuis OpenStreetMap (peut prendre plusieurs minutes)
        syncStations(db).catch(error =>
          console.error('❌ Mise à jour OSM des stations :', error.message)
        );
      }
      return;
    } catch (error) {
      if (attempt === 40) {
        console.error('❌ Vérification des stations au démarrage :', error.message);
        return;
      }
      await sleep(250);
    }
  }
}

function scheduleStationSync(db) {
  db.stationsReady = importLocalIfEmpty(db);

  const cronExpression = process.env.STATIONS_CRON || '0 4 1 * *';

  cron.schedule(cronExpression, () => {
    console.log(`\n⛽ Mise à jour mensuelle des stations (${new Date().toLocaleString('fr-FR')})`);
    syncStations(db);
  });

  console.log(`⛽ Stations : mise à jour automatique planifiée [${cronExpression}]`);
}

module.exports = scheduleStationSync;
