const cron = require('node-cron');
const { getFuelPrices, getVariation } = require('../utils/fuelScraper');
const mailer = require('../utils/mailer');

function scheduleFuelUpdate(db) {
  // Exécuter le 2 de chaque mois à 8h
  cron.schedule('0 8 2 * *', async () => {
    console.log(`⏰ Mise à jour planifiée lancée à ${new Date()}`);

    try {
      const prices = await getFuelPrices();

      if (!prices || !prices.Gazole || !prices.SP95) {
        const errorData = {
          date: new Date().toISOString().split('T')[0],
          gazole: null,
          sp95: null,
          butane: null,
          gazolePrev: null,
          sp95Prev: null,
          butanePrev: null,
          variationGazole: '',
          variationSp95: '',
          variationButane: '',
          dateValidity: '',
          errorMessage: 'Erreur extraction - voir journal'
        };

        await db.addPrice(errorData);
        console.error('❌ Impossible de récupérer les prix');
        return;
      }

      // Récupérer le dernier enregistrement pour comparaison
      const lastRecord = await db.getLatestPrice();
      let prevGazole = null, prevSp95 = null, prevButane = null;

      if (lastRecord) {
        prevGazole = lastRecord.gazole;
        prevSp95 = lastRecord.sp95;
        prevButane = lastRecord.butane;
      }

      const priceData = {
        date: new Date().toISOString().split('T')[0],
        gazole: prices.Gazole.actuel,
        sp95: prices.SP95.actuel,
        butane: prices.Butane ? prices.Butane.actuel : null,
        gazolePrev: prices.Gazole.precedent,
        sp95Prev: prices.SP95.precedent,
        butanePrev: prices.Butane ? prices.Butane.precedent : null,
        variationGazole: getVariation(prices.Gazole.actuel, prevGazole),
        variationSp95: getVariation(prices.SP95.actuel, prevSp95),
        variationButane: prices.Butane ? getVariation(prices.Butane.actuel, prevButane) : '',
        dateValidity: prices._dateVigueur,
        errorMessage: null
      };

      const id = await db.addPrice(priceData);
      console.log(`✅ Prix mis à jour avec succès (ID: ${id})`);

      try {
        mailer.sendNewPriceNotification(priceData).then(sent => {
          if (sent) console.log('Notification email envoyée (scheduler)');
        }).catch(err => console.error('Notification email échouée (scheduler):', err));
      } catch (e) {
        console.error('Erreur notification email (scheduler):', e.message);
      }
    } catch (error) {
      console.error('❌ ERREUR mise à jour planifiée:', error.message);
    }
  });

  console.log('⏰ Scheduler activé: mise à jour le 2 de chaque mois à 8h UTC');
}

module.exports = scheduleFuelUpdate;
