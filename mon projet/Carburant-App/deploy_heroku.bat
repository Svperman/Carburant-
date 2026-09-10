@echo off
REM Script de déploiement Heroku (Windows batch)
REM Utilisation: Ouvrir une invite de commande puis exécuter deploy_heroku.bat [appname]

SET APP_NAME=%1
IF "%APP_NAME%"=="" SET APP_NAME=carburant-reunion

REM Vérifier si heroku est installé
where heroku >nul 2>&1
IF ERRORLEVEL 1 (
  echo Heroku CLI n'est pas installé. Installez-le depuis: https://devcenter.heroku.com/articles/heroku-cli
  pause
  exit /b 1
)

echo Connexion à Heroku...
heroku login
if ERRORLEVEL 1 (
  echo Echec connexion heroku
  pause
  exit /b 1
)

echo Creation ou récupération de l'app %APP_NAME%...
heroku apps:info -a %APP_NAME% >nul 2>&1
if ERRORLEVEL 1 (
  heroku create %APP_NAME%
)

REM Ajouter remote heroku
for /f "delims=" %%r in ('git remote') do (
  set remote=%%r
)
heroku git:remote -a %APP_NAME%

REM Pousser la branche courante vers heroku main
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set BRANCH=%%b
if NOT "%BRANCH%"=="main" (
  git push heroku %BRANCH%:main
) else (
  git push heroku main
)

echo Deploiement declenche. Utilisez: heroku logs --tail --app %APP_NAME%
pause
