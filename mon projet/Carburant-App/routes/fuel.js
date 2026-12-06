const express = require('express');
const { runSynchronization } = require('../scheduler/fuelScheduler');
const cooldown = require('../utils/cooldown');

// Prix maximums officiels utilisés seulement si la base est vide
// (premier lancement, avant le premier relevé automatique).
const FALLBACK = {
  date: '2026-12-01',
  date_validity: '01/12/2026',
  gazole: 1.62,
  sp95: 1.82,
  butane: 22.52,
};

/**
 * Convertit une ligne de la table "prices" au format attendu par l'appli mobile.
 */
function formatLatest(row, fromDatabase) {
  return {
    success: true,
    fromDatabase,
    region: 'La Réunion',
    source: 'Préfecture de La Réunion',
    date: row.date,
    date_validity: row.date_validity || '',
    prices: {
      gazole: row.gazole,
      supercarburant: row.sp95,
      butane: row.butane,
    },
    previous: {
      gazole: row.gazole_prev ?? null,
      supercarburant: row.sp95_prev ?? null,
      butane: row.butane_prev ?? null,
    },
    variation_gazole: row.variation_gazole || '',
    variation_sp95: row.variation_sp95 || '',
    variation_butane: row.variation_butane || '',
    // Ligne brute, pour la version web
    data: row,
  };
}

module.exports = function fuelRouter(db) {
  const router = express.Router();

  // Historique des relevés (utilisé par le tableau de bord web)
  router.get('/', async (req, res) => {
    try {
      const prices = await db.getPrices();
      res.json({ success: true, data: prices });
    } catch (error) {
      console.error('Erreur GET /api/fuel :', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Évolution mensuelle des prix, du plus ancien au plus récent
  // ?months=12 pour limiter aux N derniers mois
  router.get('/history', async (req, res) => {
    try {
      const history = await db.getPriceHistory();
      const months = Number(req.query.months);
      const data = months > 0 ? history.slice(-months) : history;
      res.json({ success: true, data });
    } catch (error) {
      console.error('Erreur GET /api/fuel/history :', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Dernier relevé valide (utilisé par l'appli mobile)
  router.get('/latest', async (req, res) => {
    try {
      const latest = await db.getLatestPrice();

      if (latest) {
        return res.json(formatLatest(latest, true));
      }

      res.json(formatLatest(FALLBACK, false));
    } catch (error) {
      console.error('Erreur GET /api/fuel/latest :', error);
      res.status(500).json({
        success: false,
        error: 'Erreur lors de la récupération des prix carburants',
      });
    }
  });

  // La mise à jour doit être déclenchée en POST, pas depuis une URL ouverte en GET
  router.get('/update', (req, res) => {
    res.set('Allow', 'POST');
    res.status(405).json({
      success: false,
      error: 'Méthode GET non autorisée',
      message: 'Utilisez une requête POST pour lancer la mise à jour.',
    });
  });

  // Mise à jour manuelle des prix (même logique que le planificateur)
  router.post('/update', cooldown(5), async (req, res) => {
    const result = await runSynchronization(db);

    if (!result.success) {
      return res.status(502).json({
        success: false,
        error: result.message,
      });
    }

    res.json(result);
  });

  return router;
};

// Utilisés aussi par scripts/build-github-pages.js (site statique)
module.exports.formatLatest = formatLatest;
module.exports.FALLBACK = FALLBACK;
