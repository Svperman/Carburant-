# Déploiement Heroku - script PowerShell
# Usage: Ouvrir PowerShell en tant qu'utilisateur, puis exécuter ce script après avoir installé Heroku CLI

param(
  [string]$appName = "carburant-reunion",
  [switch]$createPostgres
)

function Check-HerokuCLI {
  $h = Get-Command heroku -ErrorAction SilentlyContinue
  if (-not $h) {
    Write-Host "Heroku CLI n'est pas installé. Téléchargez-le: https://devcenter.heroku.com/articles/heroku-cli" -ForegroundColor Red
    return $false
  }
  return $true
}

if (-not (Check-HerokuCLI)) { exit 1 }

Write-Host "Connexion à Heroku (ouvre le navigateur)..." -ForegroundColor Cyan
heroku login || { Write-Host "Échec login" -ForegroundColor Red; exit 1 }

# Créer l'app si elle n'existe pas
Write-Host "Création ou récupération de l'application Heroku: $appName" -ForegroundColor Cyan
$existing = heroku apps:info -a $appName 2>$null
if ($LASTEXITCODE -ne 0) {
  heroku create $appName || { Write-Host "Erreur création app" -ForegroundColor Red; exit 1 }
} else {
  Write-Host "App $appName déjà existante sur Heroku." -ForegroundColor Yellow
}

# Ajouter remote heroku si pas présent
$remotes = git remote
if (-not ($remotes -contains 'heroku')) {
  heroku git:remote -a $appName || { Write-Host "Impossible d'ajouter le remote heroku" -ForegroundColor Red; exit 1 }
  Write-Host "Remote 'heroku' ajouté au repo git." -ForegroundColor Green
} else {
  Write-Host "Remote 'heroku' existant." -ForegroundColor Yellow
}

# Préparer la base de données si demandé
if ($createPostgres) {
  Write-Host "Ajout d'Heroku Postgres (hobby-dev)..." -ForegroundColor Cyan
  heroku addons:create heroku-postgresql:hobby-dev --app $appName || { Write-Host "Erreur création addon Postgres" -ForegroundColor Red; exit 1 }
}

# Pusher vers Heroku
Write-Host "Pousser la branche actuelle vers Heroku (main)..." -ForegroundColor Cyan
$branch = git rev-parse --abbrev-ref HEAD
if ($branch -ne 'main') {
  Write-Host "Votre branche actuelle est '$branch'. Je vais pousser la branche vers heroku:main." -ForegroundColor Yellow
  git push heroku $branch:main
} else {
  git push heroku main
}

if ($LASTEXITCODE -ne 0) {
  Write-Host "Erreur lors du push vers Heroku." -ForegroundColor Red
  exit 1
}

Write-Host "Déploiement déclenché. Suivez les logs: heroku logs --tail --app $appName" -ForegroundColor Green
Write-Host "Ouvrir l'app: heroku open --app $appName" -ForegroundColor Green
