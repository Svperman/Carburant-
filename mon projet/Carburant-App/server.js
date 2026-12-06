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

// L'appli lit des fichiers .json (site statique GitHub Pages) : en local,
// /api/fuel/latest.json et /app/api/... répondent comme /api/fuel/latest
app.use((req, res, next) => {
  if (/^\/(app\/)?api\//.test(req.path)) {
    req.url = req.url.replace(/^\/app\/api\//, '/api/').replace(/\.json(?=$|\?)/, '');
  }
  next();
});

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
// Le dossier pwa/ (manifeste, service worker, icônes) la rend installable
// sur l'écran d'accueil et convertible en APK avec PWABuilder.
const mobileWebPath = path.join(__dirname, 'app-web');
const pwaPath = path.join(__dirname, 'pwa');
if (fs.existsSync(mobileWebPath)) {
  const PWA_TAGS = [
    '<link rel="manifest" href="/app/manifest.webmanifest">',
    '<meta name="theme-color" content="#F2F0E6">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-title" content="Carburant 974">',
    '<link rel="apple-touch-icon" href="/app/apple-touch-icon.png">',
    // Recharge la page quand de nouveaux prix arrivent après le réveil du
    // serveur, ou quand une nouvelle version du service worker prend la main.
    '<script>if("serviceWorker" in navigator){var sw=navigator.serviceWorker,avait=!!sw.controller,fait=false,recharger=function(){if(!fait){fait=true;location.reload();}};sw.addEventListener("message",function(e){if(e.data&&e.data.type==="prix-maj")recharger();});sw.addEventListener("controllerchange",function(){if(avait)recharger();});window.addEventListener("load",function(){sw.register("/app/sw.js",{scope:"/app/"}).catch(function(){});});}</script>'
  ].join('');
  let appHtml = null;
  const appIndex = () => {
    if (appHtml === null) {
      const html = fs.readFileSync(path.join(mobileWebPath, 'index.html'), 'utf8');
      appHtml = fs.existsSync(pwaPath) ? html.replace('</head>', PWA_TAGS + '</head>') : html;
    }
    return appHtml;
  };
  const sendApp = (req, res) => res.type('html').set('Cache-Control', 'no-cache').send(appIndex());

  if (fs.existsSync(pwaPath)) {
    app.use('/app', express.static(pwaPath, {
      index: false,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('sw.js')) res.set('Cache-Control', 'no-cache');
        if (filePath.endsWith('.webmanifest')) res.type('application/manifest+json');
      }
    }));
  }
  // Adresses par défaut que Safari (iPhone) essaie pour l'icône d'écran d'accueil
  app.get(['/apple-touch-icon.png', '/apple-touch-icon-precomposed.png'], (req, res) => {
    res.sendFile(path.join(pwaPath, 'apple-touch-icon.png'));
  });
  app.get(['/app', '/app/', '/app/index.html'], sendApp);
  app.use('/app', express.static(mobileWebPath, { index: false }));
  app.get('/app/*', sendApp);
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
      endpoints: [
        'GET /api/fuel (tous les relevés)',
        'GET /api/fuel/latest (dernier prix)',
        'GET /api/fuel/history (évolution mensuelle)',
        'GET /api/stations (stations-service)',
        'POST /api/fuel/update (mise à jour manuelle)',
        'GET /api/health (vérification)'
      ]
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

