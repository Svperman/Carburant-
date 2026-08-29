# 🚀 GUIDE DE DÉMARRAGE RAPIDE

## ✅ Installation complétée

L'application web **Carburant Tracker** a été créée avec succès !

### 📊 Qu'est-ce qui a été converti ?

Votre code **Google Apps Script** a été transformé en une **application web complète**:

```
Apps Script          →    Application Web
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
getFuelPrices()      →    Node.js Scraper
Feuille Google       →    SQLite Database
Triggers (Apps)      →    Node Cron Scheduler
Pas d'interface UI   →    React Dashboard
```

### 🎯 Ce que vous obtenez

1. **Backend Express** (Node.js)
   - API REST complète `/api/fuel/*`
   - Scraping du site prix-carburant.eu
   - Tâche cron automatique (le 2 du mois à 8h)
   - Base de données SQLite

2. **Frontend React**
   - Dashboard moderne et responsive
   - Affichage des prix actuels en temps réel
   - Historique complet des enregistrements
   - Bouton de mise à jour manuelle
   - Graphiques et variations de prix

3. **Base de Données SQLite**
   - Stockage pérenne de tous les enregistrements
   - Historique complet accessible
   - Requêtes optimisées

### ⚙️ Installation des dépendances

✅ Backend: **COMPLÉTÉ**
⏳ Frontend: **EN COURS** (peut prendre 2-3 minutes)

Une fois terminé, vous aurez une structure complète prête à démarrer.

### ▶️ Démarrage en développement

Quand l'installation du frontend sera terminée:

**Terminal 1 - API**
```bash
cd C:\Users\samue\OneDrive\Documents\Carburant
npm run dev
```

**Terminal 2 - Interface Web**
```bash
cd C:\Users\samue\OneDrive\Documents\Carburant\client
npm start
```

Puis ouvrez: **http://localhost:3000**

### 🔄 Automatisation

La mise à jour des prix s'exécutera **automatiquement**:
- **Chaque 2 du mois à 8h UTC**
- Via la tâche cron de `node-cron`
- Sans besoin de Google Apps Script

### 📱 Déploiement

L'application est prête pour:
- **Heroku** (`heroku create` + `git push`)
- **Railway** (connecter le repo)
- **Render** (compatible)
- **VPS/Serveur personnel** (Node.js suffisant)

### 📁 Fichiers clés

| Fichier | Rôle |
|---------|------|
| `server.js` | Point d'entrée backend |
| `db/database.js` | Gestion SQLite |
| `utils/fuelScraper.js` | Scraping & parsing |
| `scheduler/fuelScheduler.js` | Automatisation |
| `routes/fuel.js` | API endpoints |
| `client/src/pages/Dashboard.js` | Interface principale |

### 🎨 Personnalisation

- **Couleurs**: Modifiez les gradients dans les fichiers `.css`
- **Fréquence de mise à jour**: Changez la cron dans `fuelScheduler.js`
- **Port**: Défini via `PORT` en env (5000 par défaut)
- **Source de données**: Modifiez `FUEL_SOURCE_URL` dans `.env`

### ❓ Questions fréquentes

**Q: Comment arrêter l'auto-update?**
A: Changez la ligne `cron.schedule('0 8 2 * *'...` en `cron.schedule('0 0 31 12 *'...)` pour jamais

**Q: Comment accéder à l'historique?**
A: Via le tableau "📊 Historique des Prix" dans l'interface, ou `/api/fuel` en API

**Q: Peut-on changer l'heure de mise à jour?**
A: Oui, modifiez `'0 8 2 * *'` dans `fuelScheduler.js` (format cron standard)

**Q: Comment exporter les données?**
A: L'app SQLite est stockée dans `data/carburant.db`, téléchargez-la ou utilisez SQL

### 🎉 Prochaines étapes

1. ✅ Attendre fin installation frontend
2. ▶️ Démarrer les deux serveurs
3. 🌐 Ouvrir http://localhost:3000
4. 🔄 Tester le bouton "Mettre à jour maintenant"
5. 📊 Consulter l'historique
6. 🚀 Déployer en production

---

**Besoin d'aide?** Consultez [README.md](README.md) pour la documentation complète.
