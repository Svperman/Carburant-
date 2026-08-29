const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const Database = require('./db/database');
const fuelRouter = require('./routes/fuel');
const scheduleFuelUpdate = require('./scheduler/fuelScheduler');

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

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Servir les fichiers statiques (HTML/CSS/JS)
const publicPath = path.join(__dirname, 'public');
if (fs.existsSync(publicPath)) {
  app.use(express.static(publicPath));
  app.get('/', (req, res) => {
    res.sendFile(path.join(publicPath, 'index.html'));
  });
} else {
  // Fallback si public n'existe pas
  app.get('/', (req, res) => {
    res.json({
      message: '✅ API Backend actif',
      apiUrl: 'http://localhost:5000/api/fuel',
      endpoints: {
        GET: '/api/fuel (tous les prix)',
        GET: '/api/fuel/latest (dernier prix)',
        POST: '/api/fuel/update (mise à jour manuelle)',
        GET: '/api/health (vérification)'
      }
    });
  });
}

// Démarrer le serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📝 Mode: ${NODE_ENV}`);
  
  if (NODE_ENV === 'development') {
    console.log('💡 En développement: lancez "npm start" dans le dossier client/ pour l\'interface');
  }
  
  // Activer l'automatisation des mises à jour
  scheduleFuelUpdate(db);
  console.log('⏰ Tâche de mise à jour planifiée (le 2 de chaque mois à 8h)');
});

module.exports = app;
