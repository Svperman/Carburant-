const cron = require('node-cron');
const { getFuelPrices, getVariation } = require('../utils/fuelScraper');
const mailer = require('../utils/mailer');
const smsNotifier = require('../utils/smsNotifier');
const pushNotifier = require('../utils/pushNotifier');


/**
 * Exécute la mise à jour des prix en base si de nouvelles données sont disponibles.
 */
async function runSynchronization(db) {
  console.log('⏰ Vérification des prix de carburant (La Réunion)...');

  try {
    const prices = await getFuelPrices();

    if (!prices || !prices.Gazole || !prices.SP95) {
      console.error('❌ Impossible de récupérer les prix réglementés.');
      return;
    }

    const lastRecord = await db.getLatestPrice();

    // Vérifier si ces prix sont déjà enregistrés pour cette date de validité
    if (
      lastRecord &&
      lastRecord.date_validity === prices._dateVigueur &&
      lastRecord.gazole === prices.Gazole.actuel &&
      lastRecord.sp95 === prices.SP95.actuel &&
      (!prices.Butane || lastRecord.butane === prices.Butane.actuel)
    ) {
      console.log(`ℹ️ Prix déjà à jour (en vigueur depuis le ${prices._dateVigueur}). Aucun ajout nécessaire.`);
      return;
    }

    const prevGazole = prices.Gazole.precedent ?? lastRecord?.gazole ?? null;
    const prevSp95 = prices.SP95.precedent ?? lastRecord?.sp95 ?? null;
    const prevButane = prices.Butane ? (prices.Butane.precedent ?? lastRecord?.butane ?? null) : null;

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
    console.log(`✅ Nouveaux prix enregistrés avec succès (ID: ${id}) pour la période du ${prices._dateVigueur}`);

    // Notifications email et SMS
       mailer.sendNewPriceNotification(priceData)
      .catch(err => console.error('Notification email échouée (scheduler):', err.message));

    smsNotifier.sendPriceSms(priceData)
      .catch(err => console.error('Notification SMS échouée (scheduler):', err.message));

    pushNotifier.sendPricePushNotification(db, priceData)
      .catch(err => console.error('Notification push échouée (scheduler):', err.message));

  } catch (error) {
    console.error('❌ ERREUR mise à jour planifiée:', error.message);
  }
}

/**
 * Initialise le planificateur de mise à jour automatique.
 */
function scheduleFuelUpdate(db) {
  // Vérification au démarrage après 3 secondes
  setTimeout(() => {
    runSynchronization(db);
  }, 3000);

  // Par défaut: vérification le 1er du mois (à 7h, 12h et 18h pour détecter la publication au plus vite)
  // et le 2 à 8h par sécurité
  const cronExpression = process.env.CRON_SCHEDULE || '0 7,12,18 1,2 * *';

  cron.schedule(cronExpression, () => {
    console.log(`\n⏰ Tâche planifiée déclenchée (${new Date().toLocaleString('fr-FR')})`);
    runSynchronization(db);
  });

  console.log(`⏰ Scheduler activé: planification [${cronExpression}] (dès le 1er du mois)`);
}

module.exports = scheduleFuelUpdate;
