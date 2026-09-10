# 📦 GUIDE DE DÉPLOIEMENT

## Options de déploiement

### 1. 🟠 Heroku (Recommandé - Gratuit avec limites)

#### Installation

```bash
# Installer Heroku CLI
# Télécharger de https://devcenter.heroku.com/articles/heroku-cli

heroku login
cd C:\Users\samue\OneDrive\Documents\Carburant
heroku create carburant-reunion
```

#### Configuration

```bash
# Définir les variables d'environnement
heroku config:set NODE_ENV=production
```

#### Déploiement

```bash
# Ajouter et commiter les fichiers
git add .
git commit -m "Initial commit: Carburant Tracker app"

# Déployer
git push heroku main
```

#### Vérifier le déploiement

```bash
heroku logs --tail
```

Votre app sera à: `https://carburant-reunion.herokuapp.com`

---

### 2. 🔵 Railway.app (Moderne - Très simple)

#### Installation

1. Créer un compte sur [railway.app](https://railway.app)
2. Connecter votre repo GitHub
3. Railway construit automatiquement depuis `package.json`

#### Configuration

Cliquer sur "Add Plugin" → "PostgreSQL" (ou utiliser SQLite)

Variables d'environnement:
```
NODE_ENV=production
PORT=5000
```

#### Déploiement

Push vers main → Railway déploie automatiquement

---

### 3. 🟣 Render.com (Fiable - Serveur dédié)

#### Installation

1. Créer un compte sur [render.com](https://render.com)
2. Nouveau "Web Service"
3. Connecter GitHub

#### Configuration Build Command

```bash
npm install && npm run build && npm install --prefix client
```

#### Variables d'environnement

```
NODE_ENV=production
PORT=5000
```

#### Déploiement

Sauvegarder → Render déploie automatiquement

---

### 4. 🖥️ VPS Personnel (Complet - Plus de contrôle)

#### Prérequis

- VPS Linux (Ubuntu 20.04+)
- SSH access
- Domaine (optionnel)

#### Installation Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

#### Déploiement

```bash
# SSH vers votre VPS
ssh user@your-vps-ip

# Cloner le repo
git clone <your-repo-url> carburant
cd carburant

# Installer dépendances
npm install
cd client && npm install && npm run build && cd ..

# Démarrer
npm start
```

#### Avec PM2 (Pour garder l'app active)

```bash
npm install -g pm2
pm2 start server.js --name "carburant"
pm2 startup
pm2 save
```

#### Avec Nginx (Reverse Proxy)

```bash
sudo apt-get install nginx

# Créer config
sudo nano /etc/nginx/sites-available/carburant
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/carburant /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### SSL (HTTPS avec Let's Encrypt)

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

### 5. 🐳 Docker (Containerisé - Production avancée)

#### Créer Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Backend
COPY package*.json ./
RUN npm ci --only=production

# Frontend
COPY client/package*.json ./client/
RUN cd client && npm ci

COPY . .

# Build React
RUN cd client && npm run build && cd ..

EXPOSE 5000

CMD ["npm", "start"]
```

#### Créer .dockerignore

```
node_modules
client/node_modules
.git
.gitignore
README.md
data/
.env
```

#### Build et Deploy

```bash
docker build -t carburant .
docker run -p 5000:5000 carburant
```

Sur Heroku:

```bash
heroku container:login
heroku container:push web
heroku container:release web
```

---

## 🔒 Checklist de sécurité avant déploiement

- [ ] Créer `.env` avec variables confidentielles
- [ ] Ajouter `.env` dans `.gitignore`
- [ ] Vérifier `NODE_ENV=production` en production
- [ ] Activer HTTPS/SSL
- [ ] Configurer CORS correctement si besoin
- [ ] Mettre à jour dépendances: `npm audit fix`
- [ ] Créer base de données backup régulière
- [ ] Configurer logs et monitoring
- [ ] Tester l'auto-update cron en production

---

## 📊 Monitoring en production

### Logs

```bash
# Sur Heroku
heroku logs --tail

# Sur Railway
railway logs

# Sur Render
Visiter dashboard.render.com
```

### Health Check

```bash
curl https://your-app.com/api/health
```

Doit retourner:
```json
{"status":"OK","timestamp":"..."}
```

---

## 🔄 Mises à jour automatiques

La tâche cron s'exécute **le 2 de chaque mois à 8h UTC**.

Pour vérifier les logs dans le serveur:
```bash
# Sur votre VPS/serveur
pm2 logs carburant

# Sur Heroku
heroku logs --tail
```

---

## 📈 Scaling

Pour gérer plus de traffic:

- **Heroku**: Augmenter les "dynos"
- **Railway**: Augmenter les "credits"
- **Render**: Upgrader le plan
- **VPS**: Ajouter un load balancer (Nginx/HAProxy)

---

## 🚨 Troubleshooting déploiement

### "Build failed on Heroku"

```bash
heroku logs --tail
# Vérifier les erreurs
# Souvent: dépendances manquantes
npm install
git push heroku main
```

### "Port 5000 déjà utilisé"

```bash
# VPS: vérifier les processus
lsof -i :5000

# Tuer l'ancien
kill -9 <PID>
```

### "Database locked" (SQLite)

SQLite ne supporte qu'un writer à la fois. Pour production, considérez:
- PostgreSQL (Railway, Render, Heroku)
- MongoDB (Atlas)
- MySQL

---

## 💾 Backup de données

### SQLite

```bash
# Télécharger localement
scp user@vps:/app/data/carburant.db ./backup_$(date +%Y%m%d).db
```

### Automatiser

```bash
# Ajouter à cron
0 2 * * * tar -czf /backups/carburant_$(date +\%Y\%m\%d).tar.gz /app/data/
```

---

Besoin d'aide? Consultez la doc spécifique à votre plateforme.
