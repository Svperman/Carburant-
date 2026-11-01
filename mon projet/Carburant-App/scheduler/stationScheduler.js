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
        // 1) Import immédiat depuis les fichiers du dépôt (quelques secondes),
        //    pour que l'appli affiche les stations dès le démarrage du serveur
        console.log('⛽ Aucune station en base : import depuis les fichiers locaux...');
        await syncStations(db, { online: false });

        // 2) Puis mise à jour en ligne depuis OpenStreetMap (peut prendre plusieurs minutes)
        syncStations(db).catch(error =>
          console.error('❌ Mise à jour OSM des stations :', error.message)
        );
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
