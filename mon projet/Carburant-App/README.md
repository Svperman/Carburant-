# ⛽ Carburant Tracker - La Réunion

Application web moderne de suivi mensuel des prix de carburant et gaz à La Réunion. 

**Convertie de Google Apps Script en application web Node.js + React.**

## 🚀 Fonctionnalités

✅ **Suivi automatique des prix** - Mise à jour programmée chaque 2 du mois à 8h  
✅ **Interface moderne** - Dashboard intuitif avec React  
✅ **Historique complet** - Tableau de tous les enregistrements  
✅ **Variations de prix** - Suivi des hausses/baisses  
✅ **Base de données SQLite** - Stockage pérenne des données  
✅ **API REST** - Endpoints pour récupérer et mettre à jour les données  
✅ **Source officielle** - Données gouvernementales de transport.data.gouv.fr  

> La source gouvernementale instantanée recense les stations présentes dans son flux national.
> Si le flux ne contient pas de stations du département 974, la mise à jour est refusée plutôt
> que de mélanger des données d'une autre source.

## 📋 Prérequis

- **Node.js** v14+ et npm v6+
- **SQLite3** (inclus dans le package npm)

## 🛠️ Installation

### 1. Cloner/Télécharger le projet

```bash
cd Carburant
```

### 2. Installer les dépendances backend

```bash
npm install
```

### 3. Installer les dépendances frontend

```bash
cd client
npm install
cd ..
```

### 4. Créer le dossier données

```bash
mkdir -p data
```

## ▶️ Démarrage

### Mode développement (API + Frontend séparés)

**Terminal 1 - Serveur API (port 5000)**
```bash
npm run dev
```

**Terminal 2 - React Dev Server (port 3000)**
```bash
cd client
npm start
```

Accédez à l'app: `http://localhost:3000`

### Mode production

**Construire l'application React**
```bash
npm run build
```

**Démarrer le serveur** (sert la version compilée)
```bash
npm start
```

Accédez à l'app: `http://localhost:5000`

## 🔄 Mise à jour automatique

La tâche cron se déclenche automatiquement le **2 de chaque mois à 8h UTC**.

### Forcer une mise à jour manuelle

**Via l'interface web:** Cliquez sur "🔄 Mettre à jour maintenant"

**Via l'API:**
```bash
curl -X POST http://localhost:5000/api/fuel/update
```

## 📊 API Endpoints

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/fuel` | GET | Récupère tous les enregistrements de prix |
| `/api/fuel/latest` | GET | Récupère le dernier enregistrement |
| `/api/fuel/update` | POST | Déclenche une mise à jour immédiate |
| `/api/health` | GET | Vérifier l'état du serveur |

### Exemple de réponse `/api/fuel`

```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "date": "2024-08-02",
      "gazole": 1.85,
      "sp95": 1.92,
      "butane": 0.95,
      "gazole_prev": 1.83,
      "sp95_prev": 1.90,
      "butane_prev": 0.93,
      "variation_gazole": "▲ hausse",
      "variation_sp95": "▲ hausse",
      "variation_butane": "▲ hausse",
      "date_validity": "02/08/2024",
      "error_message": null,
      "created_at": "2024-08-02T08:00:00"
    }
  ]
}
```

## 📂 Structure du projet

```
Carburant/
├── server.js                 # Point d'entrée Express
├── package.json
├── db/
│   └── database.js          # Gestion SQLite
├── routes/
│   └── fuel.js              # Routes API
├── scheduler/
│   └── fuelScheduler.js     # Tâche cron automatique
├── utils/
│   └── fuelScraper.js       # Web scraping & parsing
├── data/
│   └── carburant.db         # Base de données (créée auto)
└── client/                   # Application React
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── index.js
    │   ├── App.js
    │   ├── pages/
    │   │   └── Dashboard.js
    │   └── components/
    │       ├── Header.js
    │       ├── PriceCard.js
    │       └── PriceHistory.js
    └── package.json
```

## 🔧 Configuration

Créez un fichier `.env` à la racine pour personnaliser:

```env
PORT=5000
NODE_ENV=production
OFFICIAL_FUEL_SOURCE_URL=https://donnees.roulez-eco.fr/opendata/instantane_ruptures
```

## 🐛 Dépannage

### "Cannot find module 'sqlite3'"
```bash
npm install sqlite3
```

### "Cannot find module 'express'"
```bash
npm install
```

### "Port 5000 already in use"
```bash
# Changer le port
PORT=8000 npm start
```

### Les prix ne se mettent pas à jour automatiquement

Vérifiez que le serveur fonctionne:
```bash
curl http://localhost:5000/api/health
```

La tâche cron s'exécute le 2 de chaque mois à 8h UTC. Vous pouvez :
- Forcer une mise à jour via le bouton "Mettre à jour maintenant"
- Consulter les logs du serveur pour les erreurs

## 📝 Logs

Les logs d'exécution (mises à jour, erreurs) sont affichés dans la console du serveur.

## 🚀 Déploiement

### Heroku

```bash
heroku login
heroku create nom-app
git push heroku main
```

### Railway / Render / Vercel

L'application est compatible avec ces plateformes. Assurez-vous que:
- `PORT` est défini par la plateforme
- `npm run build` fonctionne (pour React)
- Les dépendances sont listées dans `package.json`

## 📄 Licence

MIT

## 🤝 Support

Pour les problèmes:
1. Vérifiez les logs du serveur
2. Testez l'API avec `/api/health`
3. Consultez la source (prix-carburant.eu) manuellement

---

**Basé sur:** Google Apps Script "SUIVI MENSUEL PRIX CARBURANT + GAZ - LA RÉUNION (v3 - blindée)"

**Améliorations:**
- ✨ Interface web moderne
- 📱 Responsive design
- 🔄 API REST complète
- 💾 Base de données SQLite persistante
- 🚀 Production-ready
