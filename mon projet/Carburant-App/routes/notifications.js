const express = require('express');

module.exports = function notificationsRouter(database) {
  const router = express.Router();

  router.post('/register', (req, res) => {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        error: 'Token Expo manquant',
      });
    }

    const db = database.db;

    db.run(
      `CREATE TABLE IF NOT EXISTS push_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token TEXT UNIQUE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      (tableError) => {
        if (tableError) {
          console.error(
            'Erreur création table push_tokens :',
            tableError
          );

          return res.status(500).json({
            error: 'Erreur base de données',
          });
        }

        db.run(
          `INSERT OR IGNORE INTO push_tokens (token)
           VALUES (?)`,
          [token],
          (error) => {
            if (error) {
              console.error(
                'Erreur enregistrement token :',
                error
              );

              return res.status(500).json({
                error: 'Impossible d’enregistrer le token',
              });
            }

            res.json({
              success: true,
              message: 'Token enregistré',
            });
          }
        );
      }
    );
  });

  return router;
};
