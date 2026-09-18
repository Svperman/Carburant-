const express = require('express');

module.exports = function fuelRouter(db) {
  const router = express.Router();

  // Prix maximums officiels à La Réunion
  // Applicables depuis le 1er septembre 2026.
  router.get('/latest', async (req, res) => {
    try {
      res.json({
        region: 'La Réunion',
        date: '2026-09-01',
        source: 'Préfecture de La Réunion',
        prices: {
          supercarburant: 1.83,
          gazole: 1.69,
	  butane: 20.60
        }
      });
    } catch (error) {
      console.error('Erreur récupération prix carburants:', error);

      res.status(500).json({
        error: 'Erreur lors de la récupération des prix carburants'
      });
    }
  });

  return router;
};
