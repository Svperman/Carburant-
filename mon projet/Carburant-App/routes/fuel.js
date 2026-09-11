const express = require('express');
const { getFuelPrices, safe, getVariation } = require('../utils/fuelScraper');
const mailer = require('../utils/mailer');
const smsNotifier = require('../utils/smsNotifier');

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

  // Cette opération doit être déclenchée avec POST, pas depuis une URL ouverte en GET.
  router.get('/update', (req, res) => {
    res.set('Allow', 'POST');
    res.status(405).json({
      success: false,
      error: 'Méthode GET non autorisée',
      message: 'Utilisez une requête POST pour lancer la mise à jour.'
    });
  });
  // Route pour tester l'envoi d'email de notification
  router.post('/test-email', async (req, res) => {
    try {
      const latest = await db.getLatestPrice();
      const testData = latest ? {
        date: latest.date,
        gazole: latest.gazole,
        sp95: latest.sp95,
        butane: latest.butane,
        variationGazole: latest.variation_gazole,
        variationSp95: latest.variation_sp95,
        variationButane: latest.variation_butane,
        dateValidity: latest.date_validity
      } : {
        date: new Date().toISOString().split('T')[0],
        gazole: 1.68,
        sp95: 1.83,
        butane: 20.60,
        variationGazole: '▲ hausse',
        variationSp95: '▲ hausse',
        variationButane: '▲ hausse',
        dateValidity: '01/09/2026'
      };

      const result = await mailer.sendNewPriceNotification(testData);
      if (result.success) {
        res.json({
          success: true,
          message: `Email de test envoyé avec succès à ${result.recipient}`,
          messageId: result.messageId
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error || 'Échec de l\'envoi email'
        });
      }
    } catch (err) {
      console.error('Erreur /api/fuel/test-email:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Route pour tester l'envoi de SMS
  router.post('/test-sms', async (req, res) => {
    try {
      const latest = await db.getLatestPrice();
      const testData = latest ? {
        date: latest.date,
        gazole: latest.gazole,
        sp95: latest.sp95,
        butane: latest.butane,
        variationGazole: latest.variation_gazole,
        variationSp95: latest.variation_sp95,
        variationButane: latest.variation_butane,
        dateValidity: latest.date_validity
      } : {
        date: new Date().toISOString().split('T')[0],
        gazole: 1.68,
        sp95: 1.83,
        butane: 20.60,
        variationGazole: '▲ hausse',
        variationSp95: '▲ hausse',
        variationButane: '▲ hausse',
        dateValidity: '01/09/2026'
      };

      const result = await smsNotifier.sendPriceSms(testData);
      if (result.success) {
        res.json({
          success: true,
          message: 'SMS de test envoyé avec succès',
          details: result
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error || result.reason || 'SMS non configuré ou échec de l\'envoi'
        });
      }
    } catch (err) {
      console.error('Erreur /api/fuel/test-sms:', err);
      res.status(500).json({ success: false, error: err.message });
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

      // Récupérer le dernier enregistrement pour vérification et calcul
      const lastRecord = await db.getLatestPrice();

      const prevGazole = prices.Gazole.precedent ?? lastRecord?.gazole ?? null;
      const prevSp95 = prices.SP95.precedent ?? lastRecord?.sp95 ?? null;
      const prevButane = prices.Butane ? (prices.Butane.precedent ?? lastRecord?.butane ?? null) : null;

      const varGazole = getVariation(prices.Gazole.actuel, prevGazole);
      const varSp95 = getVariation(prices.SP95.actuel, prevSp95);
      const varButane = prices.Butane ? getVariation(prices.Butane.actuel, prevButane) : '';

      // Vérifier si un enregistrement identique existe déjà pour cette date de validité
      if (
        lastRecord &&
        lastRecord.date_validity === prices._dateVigueur &&
        lastRecord.gazole === prices.Gazole.actuel &&
        lastRecord.sp95 === prices.SP95.actuel &&
        (!prices.Butane || lastRecord.butane === prices.Butane.actuel)
      ) {
        return res.json({
          success: true,
          message: `Prix déjà à jour (en vigueur depuis le ${prices._dateVigueur})`,
          id: lastRecord.id,
          data: {
            ...lastRecord,
            gazolePrev: lastRecord.gazole_prev,
            sp95Prev: lastRecord.sp95_prev,
            butanePrev: lastRecord.butane_prev,
            variationGazole: lastRecord.variation_gazole,
            variationSp95: lastRecord.variation_sp95,
            variationButane: lastRecord.variation_butane,
            dateValidity: lastRecord.date_validity
          }
        });
      }

      const priceData = {
        date: new Date().toISOString().split('T')[0],
        gazole: prices.Gazole.actuel,
        sp95: prices.SP95.actuel,
        butane: prices.Butane ? prices.Butane.actuel : null,
        gazolePrev: prices.Gazole.precedent,
        sp95Prev: prices.SP95.precedent,
        butanePrev: prices.Butane ? prices.Butane.precedent : null,
        variationGazole: varGazole,
        variationSp95: varSp95,
        variationButane: varButane,
        dateValidity: prices._dateVigueur,
        errorMessage: null
      };

      const id = await db.addPrice(priceData);

      const responseData = {
        id,
        date: priceData.date,
        gazole: priceData.gazole,
        sp95: priceData.sp95,
        butane: priceData.butane,
        gazole_prev: priceData.gazolePrev,
        sp95_prev: priceData.sp95Prev,
        butane_prev: priceData.butanePrev,
        variation_gazole: priceData.variationGazole,
        variation_sp95: priceData.variationSp95,
        variation_butane: priceData.variationButane,
        date_validity: priceData.dateValidity,
        // Compatibilité camelCase
        gazolePrev: priceData.gazolePrev,
        sp95Prev: priceData.sp95Prev,
        butanePrev: priceData.butanePrev,
        variationGazole: priceData.variationGazole,
        variationSp95: priceData.variationSp95,
        variationButane: priceData.variationButane,
        dateValidity: priceData.dateValidity,
        error_message: null
      };

      // Envoyer notifications (email + SMS) de manière asynchrone non-bloquante
      mailer.sendNewPriceNotification(priceData).catch(err => console.error('Notification email échouée:', err.message));
      smsNotifier.sendPriceSms(priceData).catch(err => console.error('Notification SMS échouée:', err.message));

      res.json({
        success: true,
        message: 'Prix mis à jour avec succès',
        id,
        data: responseData
      });
    } catch (error) {
      console.error('Erreur POST /api/fuel/update:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  return router;
};
