const express = require('express');
const { getFuelPrices, safe, getVariation } = require('../utils/fuelScraper');
const mailer = require('../utils/mailer');

module.exports = (db) => {
  const router = express.Router();

  // Récupérer tous les enregistrements de prix
  router.get('/', async (req, res) => {
    try {
      const prices = await db.getPrices();
      res.json({ success: true, data: prices });
    } catch (error) {
      console.error('Erreur GET /api/fuel:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Récupérer le dernier enregistrement
  router.get('/latest', async (req, res) => {
    try {
      const latest = await db.getLatestPrice();
      res.json({ success: true, data: latest });
    } catch (error) {
      console.error('Erreur GET /api/fuel/latest:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Déclencher une mise à jour manuelle des prix
  router.post('/update', async (req, res) => {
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
        return res.status(400).json({
          success: false,
          error: 'Impossible de récupérer les prix'
        });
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

      // Envoyer une notification par email si configurée (async, non bloquante)
      try {
        mailer.sendNewPriceNotification(priceData).then(sent => {
          if (sent) console.log('Notification email envoyée');
        }).catch(err => console.error('Notification email échouée:', err));
      } catch (e) {
        console.error('Erreur notification email:', e.message);
      }

      res.json({
        success: true,
        message: 'Prix mis à jour avec succès',
        id,
        data: priceData
      });
    } catch (error) {
      console.error('Erreur POST /api/fuel/update:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  return router;
};
