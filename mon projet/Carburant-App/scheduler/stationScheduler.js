const cron = require('node-cron');
const { syncStations } = require('../utils/osmStations');

/**
 * Mise à jour automatique des stations-service :
 * - au démarrage du serveur si la base n'a encore aucune station,
 * - puis une fois par mois (le 1er à 4h par défaut, variable STATIONS_CRON).
 */
function scheduleStationSync(db) {
  setTimeout(async () => {
    try {
      const count = await db.getStationCount();
      if (count === 0) {
        console.log('⛽ Aucune station en base : import automatique...');
        await syncStations(db);
      }
    } catch (error) {
      console.error('❌ Vérification des stations au démarrage :', error.message);
    }
  }, 5000);

  const cronExpression = process.env.STATIONS_CRON || '0 4 1 * *';

  cron.schedule(cronExpression, () => {
    console.log(`\n⛽ Mise à jour mensuelle des stations (${new Date().toLocaleString('fr-FR')})`);
    syncStations(db);
  });

  console.log(`⛽ Stations : mise à jour automatique planifiée [${cronExpression}]`);
}

module.exports = scheduleStationSync;
