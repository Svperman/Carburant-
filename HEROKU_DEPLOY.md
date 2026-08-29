# 🚀 GUIDE DÉPLOIEMENT HEROKU - CARBURANT TRACKER

## ✅ Prérequis

- ✅ Git repo initialisé et commité (FAIT)
- ✅ Heroku CLI installé
- ✅ Compte Heroku (gratuit ou payant)

## 📋 Étapes de déploiement

### 1️⃣ Installer Heroku CLI

**Windows:**
```bash
# Télécharger depuis:
https://devcenter.heroku.com/articles/heroku-cli

# Ou avec Chocolatey:
choco install heroku-cli

# Ou avec Scoop:
scoop install heroku
```

Vérifier l'installation:
```bash
heroku --version
```

### 2️⃣ Se connecter à Heroku

```bash
heroku login
```

Cela ouvrira votre navigateur pour s'authentifier.

### 3️⃣ Créer l'app Heroku

```bash
cd C:\Users\samue\OneDrive\Documents\Carburant

# Créer une nouvelle app
heroku create carburant-reunion

# Ou avec un nom personnalisé:
heroku create votre-nom-app
```

### 4️⃣ Configurer les variables d'environnement

```bash
heroku config:set NODE_ENV=production
```

### 5️⃣ Déployer sur Heroku

```bash
git push heroku main
```

**Note:** Si votre branche s'appelle `master`, utilisez:
```bash
git push heroku master
```

### 6️⃣ Vérifier le déploiement

```bash
# Voir les logs en direct
heroku logs --tail

# Ou voir le dernier commit
heroku logs
```

### 7️⃣ Ouvrir l'application

```bash
heroku open
```

Ou manuellement: `https://carburant-reunion.herokuapp.com`

---

## 🔍 Vérifier que tout fonctionne

```bash
# Tester l'API
curl https://carburant-reunion.herokuapp.com/api/health

# Voir les logs
heroku logs --tail
```

---

## 📝 Commandes Heroku utiles

```bash
# Voir les logs en temps réel
heroku logs --tail

# Voir l'état de l'app
heroku status

# Redémarrer l'app
heroku restart

# Voir les variables d'environnement
heroku config

# Changer une variable
heroku config:set NODE_ENV=production

# Supprimer une variable
heroku config:unset NODE_ENV

# Accéder à la console de l'app
heroku ps:exec

# Supprimer l'app (attention!)
heroku apps:destroy --app carburant-reunion
```

---

## ⚠️ Important - Heroku Free Tier (gratuit)

### Limitations:
- ❌ L'app se met en veille après 30 min d'inactivité
- ⚠️ Max 550 heures/mois (utilisé 24/7 ~730h)
- ⚠️ Base de données SQLite ne persiste pas bien

### Solutions:
1. **Passer à Heroku Paid ($7/mois)** - Toujours actif
2. **Utiliser Heroku Postgres** - Base de données persistante
3. **Utiliser Railway** - Gratuit et illimité
4. **Utiliser Render** - Gratuit avec hébergement Web

---

## 🗄️ Persistance des données (Important!)

### Problème avec SQLite sur Heroku:
- SQLite utilise le système de fichiers
- Heroku utilise un système éphémère (les fichiers sont supprimés!)
- Les données sont perdues à chaque redémarrage

### Solutions:

#### Option 1: Passer à PostgreSQL (Recommandé)

```bash
# Ajouter PostgreSQL à Heroku
heroku addons:create heroku-postgresql:hobby-dev

# Voir la connexion
heroku config | grep DATABASE_URL
```

Puis modifier `db/database.js` pour utiliser PostgreSQL au lieu de SQLite.

#### Option 2: Utiliser Railway (Plus simple)

Railway gère la persistance automatiquement et offre plus d'espace gratuit.

#### Option 3: Utiliser une base de données Cloud

- MongoDB Atlas (gratuit)
- Firebase (gratuit)
- AWS RDS (gratuit 1 an)

---

## 🔧 Troubleshooting

### "Error: login required"
```bash
heroku login
```

### "App already exists"
Utiliser un autre nom:
```bash
heroku create carburant-reunion-2
```

### "error: src refspec main does not match any"
Vous êtes peut-être sur la branche `master`:
```bash
git push heroku master:main
```

### "Application error R10 (Boot timeout)"
L'app met trop de temps à démarrer. Vérifier les logs:
```bash
heroku logs --tail
```

### "Permission denied (publickey)"
Reconnecter Git à Heroku:
```bash
heroku auth:login
heroku git:remote --app carburant-reunion
git push heroku main
```

### Les données disparaissent à chaque redémarrage
C'est normal avec SQLite sur Heroku. Passer à PostgreSQL (voir ci-dessus).

---

## ✅ Checklist avant production

- [ ] `npm run build` fonctionne (compile React)
- [ ] `.env.example` contient toutes les variables nécessaires
- [ ] `.gitignore` exclut `node_modules`, `data/`, `.env`
- [ ] `package.json` contient `start` script
- [ ] `Procfile` créé (optionnel, généré auto par Heroku)
- [ ] Variables d'environnement définies sur Heroku
- [ ] Tester en local: `npm start`
- [ ] Git repo nettoyé et commité

---

## 📊 Monitoring après déploiement

### Logs en temps réel:
```bash
heroku logs --tail
```

### Vérifier l'état:
```bash
curl https://carburant-reunion.herokuapp.com/api/health
```

### Dashboard Heroku:
https://dashboard.heroku.com/apps

---

## 🚀 Alternative: Autres plateformes (Recommandé)

Si Heroku gratuit ne suffit pas:

### Railway (Recommandé - Plus simple)
1. Créer compte sur railway.app
2. Connecter votre repo GitHub
3. Railway déploie automatiquement
4. Gratuit avec 500h/mois

### Render.com
1. Créer compte sur render.com
2. Créer "Web Service"
3. Connecter GitHub
4. Déploie automatiquement
5. Gratuit avec redémarrages

### Vercel
1. Créer compte sur vercel.com
2. Importer le projet
3. Déploiement automatique
4. Gratuit

---

## 📞 Support Heroku

- Docs: https://devcenter.heroku.com/
- Status: https://status.heroku.com/
- Support: https://help.heroku.com/

---

**Prêt à déployer? Lancez `heroku login` !** 🚀
