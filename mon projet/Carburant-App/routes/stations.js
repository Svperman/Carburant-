const express = require('express');
const { syncStations } = require('../utils/osmStations');
const cooldown = require('../utils/cooldown');

module.exports = function stationsRouter(db) {
  const router = express.Router();

  // Au réveil du serveur, la base est vide le temps d'importer les stations :
  // on attend cet import plutôt que de renvoyer une liste vide
  const waitForStations = () => Promise.resolve(db.stationsReady).catch(() => {});

  // GET /api/stations
  // Retourne toutes les stations
  router.get('/', async (req, res) => {
    try {
      await waitForStations();
      const stations = await db.getStations();
      res.json(stations);
    } catch (error) {
      console.error('Erreur récupération stations:', error);
      res.status(500).json({
        error: 'Erreur lors de la récupération des stations'
      });
    }
  });

  // GET /api/stations/count
  // Retourne le nombre de stations
  router.get('/count', async (req, res) => {
    try {
      await waitForStations();
      const count = await db.getStationCount();
      res.json({ count });
    } catch (error) {
      console.error('Erreur comptage stations:', error);
      res.status(500).json({
        error: 'Erreur lors du comptage des stations'
      });
    }
  });

  // POST /api/stations/update
  // Relance la synchronisation OpenStreetMap à la demande
  router.post('/update', cooldown(30), async (req, res) => {
    const result = await syncStations(db);
    res.status(result.success ? 200 : 502).json(result);
  });

  // GET /api/stations/:stationId
  // Retourne une station précise
  router.get('/:stationId', async (req, res) => {
    try {
      const station = await db.getStation(req.params.stationId);

      if (!station) {
        return res.status(404).json({
          error: 'Station introuvable'
        });
      }

      res.json(station);
    } catch (error) {
      console.error('Erreur récupération station:', error);
      res.status(500).json({
        error: 'Erreur lors de la récupération de la station'
      });
    }
  });

  return router;
};
