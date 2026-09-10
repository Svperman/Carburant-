@echo off
REM Carburant Tracker - Script de démarrage
REM Lance le backend et le frontend automatiquement

echo.
echo ========================================
echo   CARBURANT TRACKER - Application Web
echo ========================================
echo.

cd /d "%~dp0"

REM Vérifier que node est installé
where node >nul 2>nul
if errorlevel 1 (
    echo ❌ Node.js n'est pas installé ou non trouvé dans le PATH
    echo Téléchargez-le sur https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js détecté

REM Vérifier que les dépendances sont installées
if not exist "node_modules" (
    echo.
    echo 📦 Installation des dépendances backend...
    call npm install
    if errorlevel 1 (
        echo ❌ Erreur lors de l'installation backend
        pause
        exit /b 1
    )
)

if not exist "client\node_modules" (
    echo.
    echo 📦 Installation des dépendances frontend...
    cd client
    call npm install
    cd ..
    if errorlevel 1 (
        echo ❌ Erreur lors de l'installation frontend
        pause
        exit /b 1
    )
)

echo.
echo ========================================
echo   Prêt à démarrer !
echo ========================================
echo.
echo 📋 Pour démarrer en développement:
echo.
echo  Terminal 1 - Backend (API sur port 5000):
echo    npm run dev
echo.
echo  Terminal 2 - Frontend (UI sur port 3000):
echo    cd client
echo    npm start
echo.
echo 🌐 Ouvrez http://localhost:3000 dans votre navigateur
echo.
echo 📝 Pour la production:
echo    npm run build
echo    npm start
echo.
pause
