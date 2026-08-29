#!/usr/bin/env pwsh

# Carburant Tracker - Script de démarrage (PowerShell)
# Lance le backend et le frontend

Write-Host ""
Write-Host "========================================"
Write-Host "  CARBURANT TRACKER - Application Web" -ForegroundColor Cyan
Write-Host "========================================"
Write-Host ""

# Aller au répertoire du script
Set-Location $PSScriptRoot

# Vérifier que node est installé
$nodeCheck = & where.exe node 2>$null
if ($null -eq $nodeCheck) {
    Write-Host "❌ Node.js n'est pas installé ou non trouvé dans le PATH" -ForegroundColor Red
    Write-Host "Téléchargez-le sur https://nodejs.org/"
    Read-Host "Appuyez sur Entrée..."
    exit 1
}

Write-Host "✅ Node.js détecté" -ForegroundColor Green

# Vérifier et installer les dépendances backend
if (-not (Test-Path "node_modules")) {
    Write-Host ""
    Write-Host "📦 Installation des dépendances backend..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors de l'installation backend" -ForegroundColor Red
        Read-Host "Appuyez sur Entrée..."
        exit 1
    }
}

# Vérifier et installer les dépendances frontend
if (-not (Test-Path "client\node_modules")) {
    Write-Host ""
    Write-Host "📦 Installation des dépendances frontend..." -ForegroundColor Yellow
    Push-Location client
    npm install
    Pop-Location
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Erreur lors de l'installation frontend" -ForegroundColor Red
        Read-Host "Appuyez sur Entrée..."
        exit 1
    }
}

Write-Host ""
Write-Host "========================================"
Write-Host "  Prêt à démarrer !" -ForegroundColor Green
Write-Host "========================================"
Write-Host ""
Write-Host "📋 Pour démarrer en développement:" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Terminal 1 - Backend (API sur port 5000):"
Write-Host "    npm run dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Terminal 2 - Frontend (UI sur port 3000):"
Write-Host "    cd client" -ForegroundColor Yellow
Write-Host "    npm start" -ForegroundColor Yellow
Write-Host ""
Write-Host "🌐 Ouvrez http://localhost:3000 dans votre navigateur"
Write-Host ""
Write-Host "📝 Pour la production:"
Write-Host "    npm run build" -ForegroundColor Yellow
Write-Host "    npm start" -ForegroundColor Yellow
Write-Host ""
Read-Host "Appuyez sur Entrée pour terminer..."
