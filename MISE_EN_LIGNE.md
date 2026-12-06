# Mettre Carburant Réunion en ligne (gratuit, sans carte bancaire)

> **Depuis décembre 2026, l'appli est publiée sur GitHub Pages, plus sur Render.**
> Adresse : **https://svperman.github.io/Carburant-/**
>
> Réglages à faire une seule fois :
> 1. Dépôt public : GitHub → dépôt → **Settings → General → Danger Zone → Change visibility → Public**
>    (GitHub Pages est gratuit seulement pour les dépôts publics).
> 2. **Settings → Pages → Build and deployment → Source : « GitHub Actions »**.
> 3. Onglet **Actions → « Site GitHub Pages » → Run workflow** pour la première publication.
>
> Ensuite tout est automatique : l'Action « Prix mensuels » (8 h et 16 h à La Réunion)
> met à jour les prix puis republie le site. Il n'y a plus de serveur : les données sont des
> fichiers (`api/fuel/latest.json`, `api/fuel/history.json`, `api/stations.json`), donc plus
> de réveil de 30 à 60 s, mais plus de notifications push envoyées par un serveur (l'appli
> prévient toujours, à son ouverture, quand les prix ont changé).
> Le service Render peut être supprimé (tableau de bord Render → service → Settings → Delete).
> Les sections 1 et 3 ci-dessous ne servent plus que pour l'historique ; le serveur Express
> reste utilisable en local (`npm start`).

## 1. Le serveur sur Render

1. Crée un compte sur https://render.com avec **« Sign in with GitHub »**.
2. Tableau de bord → **New +** → **Blueprint**.
3. Autorise Render à lire le dépôt **Svperman/carburant-**, puis choisis-le.
4. Render lit `render.yaml` et propose le service **carburant-reunion** (offre *Free*) → **Apply**.
5. Attends la fin du premier déploiement (2-3 minutes), puis ouvre
   `https://carburant-reunion.onrender.com/api/health` : tu dois voir `{"status":"OK",...}`.
   La page d'accueil `https://carburant-reunion.onrender.com/` affiche la version web.

> Si le nom `carburant-reunion` est déjà pris, Render ajoute un suffixe :
> utilise l'adresse exacte affichée dans le tableau de bord.

**À savoir sur l'offre gratuite**
- Le serveur **s'endort après 15 minutes** sans visite. La première ouverture
  de l'appli prend alors **30 à 60 secondes**, ensuite c'est instantané.
- La base SQLite est **effacée à chaque redémarrage**. Ce n'est pas grave :
  au démarrage, le serveur recharge l'historique des prix (`data/price-history.json`)
  et les stations (`reunion_stations.json` + `data/station-places.json`), qui sont dans Git.

## 2. Les prix de chaque mois (GitHub Actions)

Le workflow **Prix mensuels** tourne tout seul les 1er, 2 et 3 du mois à 8h (heure de La Réunion).
S'il trouve de nouveaux prix, il les ajoute à `data/price-history.json` et les enregistre
dans le dépôt : Render redéploie alors automatiquement le serveur avec les nouveaux prix.

Pour le lancer à la main : GitHub → onglet **Actions** → **Prix mensuels** → **Run workflow**.
En cas d'échec, GitHub t'envoie un e-mail.

## 3. L'appli mobile

Dans `mobile/.env.local`, remplace l'adresse locale par celle de Render :

```
EXPO_PUBLIC_API_URL=https://carburant-reunion.onrender.com
```

Relance `npm run start:go` : l'appli fonctionne maintenant partout, même en 4G et PC éteint.

## 4. Alertes e-mail (optionnel)

Le serveur peut envoyer un e-mail quand les prix changent. Il faut un **mot de passe
d'application Gmail** (Compte Google → Sécurité → Validation en deux étapes → Mots de passe
des applications). Puis, dans Render → service **carburant-reunion** → **Environment**, ajoute :

| Variable | Exemple |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | ton adresse Gmail |
| `SMTP_PASS` | le mot de passe d'application (16 lettres) |
| `ALERT_EMAIL_TO` | les destinataires, séparés par des virgules |
| `ALERT_EMAIL_FROM` | ton adresse Gmail |

## 5. Installer l'appli sans Expo Go (build EAS)

- **Android** : gratuit. `npm install -g eas-cli`, puis dans `mobile/` :
  `eas build -p android --profile preview` → un lien pour télécharger l'APK.
- **iPhone** : Apple exige un compte développeur payant (99 €/an) pour installer une appli
  hors App Store et pour les notifications push envoyées par le serveur.
  Sans ce compte, garde **Expo Go** : tout fonctionne, sauf les notifications push distantes
  (les notifications locales, déclenchées à l'ouverture de l'appli quand les prix changent,
  marchent).

## 6. Installer l'appli depuis le site (le plus simple, Android et iPhone)

La version web `https://carburant-reunion.onrender.com/app/` est installable comme une appli
(fichiers dans `mon projet/Carburant-App/pwa/`) :

- **Android** : ouvrir le lien dans Chrome → **Installer l'application**.
- **iPhone** : ouvrir le lien dans **Safari** → **Partager** → **Sur l'écran d'accueil**.
- **APK sans EAS** : sur https://pwabuilder.com, coller `https://carburant-reunion.onrender.com/app/`
  → **Package for stores** → **Android** → télécharger, puis installer le fichier `.apk`.
  Garder `signing.keystore` et `signing-key-info.txt` du zip pour les futures mises à jour.

L'appli affiche tout de suite les derniers prix connus, même pendant le réveil du serveur gratuit,
puis se met à jour toute seule. Les mises à jour poussées sur GitHub arrivent sans réinstaller.
