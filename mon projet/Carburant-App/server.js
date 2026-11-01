require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Database = require('./db/database');
const fuelRouter = require('./routes/fuel');
const stationsRouter = require('./routes/stations');
const notificationsRouter = require('./routes/notifications');
const scheduleFuelUpdate = require('./scheduler/fuelScheduler');
const scheduleStationSync = require('./scheduler/stationScheduler');

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Middleware
app.use(cors());
app.use(express.json());

// Initialiser la base de données
const db = new Database();
db.init();

// Routes API
app.use('/api/fuel', fuelRouter(db));
app.use('/api/stations', stationsRouter(db));
app.use('/api/notifications', notificationsRouter(db));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Appli mobile (Expo) en version web : https://<serveur>/app
// Générée avec « npx expo export --platform web » depuis le dossier mobile.
const mobileWebPath = path.join(__dirname, 'app-web');
if (fs.existsSync(mobileWebPath)) {
  app.use('/app', express.static(mobileWebPath));
  app.get(['/app', '/app/*'], (req, res) => {
    res.sendFile(path.join(mobileWebPath, 'index.html'));
  });
}

// Servir les fichiers statiques
const clientBuildPath = path.join(__dirname, 'client', 'build');
const publicPath = path.join(__dirname, 'public');

if (fs.existsSync(clientBuildPath)) {
  // Application React compilée
  app.use(express.static(clientBuildPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientBuildPath, 'index.html'));
  });
} else if (fs.existsSync(publicPath)) {
  // Interface HTML simple de secours
  app.use(express.static(publicPath));
  app.get('/', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
  });
} else {
  // Fallback si aucun frontend n'est présent
  app.get('/', (req, res) => {
    res.json({
      message: '✅ API Backend actif',
      apiUrl: '/api/fuel',
      endpoints: {
        GET: '/api/fuel (tous les prix)',
        GET: '/api/fuel/latest (dernier prix)',
        POST: '/api/fuel/update (mise à jour manuelle)',
        GET: '/api/health (vérification)'
      }
    });
  });
}

// Démarrer le serveur si exécuté directement
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
    console.log(`📝 Mode: ${NODE_ENV}`);
    
    if (NODE_ENV === 'development') {
      console.log('💡 En développement: lancez "npm start" dans le dossier client/ pour l\'interface');
    }
    
    // Activer l'automatisation des mises à jour
    scheduleFuelUpdate(db);
    scheduleStationSync(db);
    console.log('⏰ Tâche de mise à jour planifiée (dès le 1er du mois)');
  });
}

module.exports = app;

