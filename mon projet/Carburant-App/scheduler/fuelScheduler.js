const cron = require('node-cron');
const { getFuelPrices, getVariation } = require('../utils/fuelScraper');
const mailer = require('../utils/mailer');
const smsNotifier = require('../utils/smsNotifier');
const pushNotifier = require('../utils/pushNotifier');

// Mois déjà annoncés par ce serveur (la tâche tourne 3 fois le 1er du mois,
// plus les mises à jour manuelles : une seule notification par mois)
const notifiedMonths = new Set();

// Dernier mois enregistré dans data/price-history.json (tenu à jour par
// GitHub Actions) : un mois déjà présent a déjà été annoncé
function lastCommittedMonth() {
  try {
    const prices = require('../data/price-history.json').prices || [];
    return prices.length ? prices[prices.length - 1].month : null;
  } catch {
    return null;
  }
}

/**
 * Récupère les prix officiels et les enregistre en base s'ils sont nouveaux.
 * Utilisée par le planificateur ET par la route POST /api/fuel/update.
 *
 * @returns {Promise<{ success: boolean, updated: boolean, message: string, data?: object }>}
 */
async function runSynchronization(db) {
  console.log('⏰ Vérification des prix de carburant (La Réunion)...');

  try {
    // Attend que l'historique soit chargé en base (réveil du serveur)
    await db.pricesReady;

    const prices = await getFuelPrices();

    if (!prices || !prices.Gazole || !prices.SP95) {
      console.error('❌ Impossible de récupérer les prix réglementés.');
      return {
        success: false,
        updated: false,
        message: 'Impossible de récupérer les prix réglementés',
      };
    }

    const lastRecord = await db.getLatestPrice();

    // "01/11/2026" → "2026-11"
    const monthOf = (date) => {
      const match = String(date || '').match(/^\d{2}\/(\d{2})\/(\d{4})$/);
      return match ? `${match[2]}-${match[1]}` : null;
    };
    const newMonth = monthOf(prices._dateVigueur);
    const lastMonth = lastRecord ? monthOf(lastRecord.date_validity) : null;

    // Ne jamais remplacer des prix récents par des prix plus anciens
    if (lastMonth && newMonth && newMonth < lastMonth) {
      const message = `Prix ignorés : ${prices._dateVigueur} est plus ancien que le dernier relevé (${lastRecord.date_validity})`;
      console.warn(`⚠️ ${message}`);
      return { success: true, updated: false, message, data: lastRecord };
    }

    // Prix déjà enregistrés pour cette date de validité
    if (
      lastRecord &&
      lastRecord.date_validity === prices._dateVigueur &&
      lastRecord.gazole === prices.Gazole.actuel &&
      lastRecord.sp95 === prices.SP95.actuel &&
      (!prices.Butane || lastRecord.butane === prices.Butane.actuel)
    ) {
      const message = `Prix déjà à jour (en vigueur depuis le ${prices._dateVigueur})`;
      console.log(`ℹ️ ${message}. Aucun ajout nécessaire.`);
      return { success: true, updated: false, message, data: lastRecord };
    }

    const prevGazole = prices.Gazole.precedent ?? lastRecord?.gazole ?? null;
    const prevSp95 = prices.SP95.precedent ?? lastRecord?.sp95 ?? null;
    const prevButane = prices.Butane
      ? (prices.Butane.precedent ?? lastRecord?.butane ?? null)
      : null;

    const priceData = {
      // Date du relevé = 1er jour du mois de l'arrêté (tri correct de l'historique)
      date: newMonth ? `${newMonth}-01` : new Date().toISOString().split('T')[0],
      gazole: prices.Gazole.actuel,
      sp95: prices.SP95.actuel,
      butane: prices.Butane ? prices.Butane.actuel : null,
      gazolePrev: prevGazole,
      sp95Prev: prevSp95,
      butanePrev: prevButane,
      variationGazole: getVariation(prices.Gazole.actuel, prevGazole),
      variationSp95: getVariation(prices.SP95.actuel, prevSp95),
      variationButane: prices.Butane ? getVariation(prices.Butane.actuel, prevButane) : '',
      dateValidity: prices._dateVigueur,
      errorMessage: null,
    };

    const id = await db.addPrice(priceData);
    console.log(`✅ Nouveaux prix enregistrés (ID: ${id}) pour la période du ${prices._dateVigueur}`);

    // Notifications email, SMS et push (non bloquantes), une seule fois par
    // mois et seulement pour un mois plus récent que l'historique du dépôt
    const committed = lastCommittedMonth();
    if (newMonth && !notifiedMonths.has(newMonth) && (!committed || newMonth > committed)) {
      notifiedMonths.add(newMonth);

      mailer.sendNewPriceNotification(priceData)
        .catch(err => console.error('Notification email échouée :', err.message));

      smsNotifier.sendPriceSms(priceData)
        .catch(err => console.error('Notification SMS échouée :', err.message));

      pushNotifier.sendPricePushNotification(db, priceData)
        .catch(err => console.error('Notification push échouée :', err.message));
    } else {
      console.log(`ℹ️ Notifications déjà envoyées pour ${newMonth || 'ce mois'} : pas de nouvel envoi.`);
    }

    const saved = await db.getLatestPrice();
    return {
      success: true,
      updated: true,
      message: 'Prix mis à jour avec succès',
      data: saved,
    };
  } catch (error) {
    console.error('❌ ERREUR mise à jour des prix :', error.message);
    return { success: false, updated: false, message: error.message };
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

  // Par défaut : le 1er du mois à 7h, 12h et 18h, et le 2 par sécurité
  const cronExpression = process.env.CRON_SCHEDULE || '0 7,12,18 1,2 * *';

  cron.schedule(cronExpression, () => {
    console.log(`\n⏰ Tâche planifiée déclenchée (${new Date().toLocaleString('fr-FR')})`);
    runSynchronization(db);
  });

  console.log(`⏰ Scheduler activé : planification [${cronExpression}] (dès le 1er du mois)`);
}

module.exports = scheduleFuelUpdate;
module.exports.runSynchronization = runSynchronization;
