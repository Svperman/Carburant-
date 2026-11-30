/**
 * Ajoute les prix plafonds du mois en cours à data/price-history.json.
 *
 *   node scripts/update-price-history.js
 *
 * Lancé automatiquement chaque début de mois par GitHub Actions
 * (.github/workflows/prix-mensuels.yml), qui enregistre le fichier dans le dépôt.
 * Comme le fichier est dans Git, l'historique ne se perd jamais, même si
 * la base SQLite de l'hébergeur est effacée à chaque redémarrage.
 */
const fs = require('fs');
const path = require('path');
const { getFuelPrices } = require('../utils/fuelScraper');

const HISTORY_FILE = path.join(__dirname, '..', 'data', 'price-history.json');

// "01/10/2026" → "2026-10"
function monthFromDate(date) {
  const match = String(date || '').match(/^\d{2}\/(\d{2})\/(\d{4})$/);
  return match ? `${match[2]}-${match[1]}` : null;
}

// "2026-10" → "2026-09"
function previousMonth(month) {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 2, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function samePrices(a, b) {
  return a.gazole === b.gazole && a.sp95 === b.sp95 && a.butane === b.butane;
}

async function main() {
  const prices = await getFuelPrices();

  if (!prices || !prices.Gazole || !prices.SP95) {
    console.error('❌ Impossible de récupérer les prix plafonds.');
    process.exit(1);
  }

  const month = monthFromDate(prices._dateVigueur);
  if (!month) {
    console.error(`❌ Date d'entrée en vigueur illisible : "${prices._dateVigueur}"`);
    process.exit(1);
  }

  const file = JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
  const history = file.prices || [];
  const byMonth = new Map(history.map(entry => [entry.month, entry]));

  const current = {
    month,
    gazole: prices.Gazole.actuel,
    sp95: prices.SP95.actuel,
    // Source sans butane fiable : on garde la valeur déjà enregistrée pour ce mois.
    butane: prices.Butane
      ? prices.Butane.actuel
      : (byMonth.get(month) ? byMonth.get(month).butane : null),
  };

  const changes = [];

  // Mois précédent manquant ? La page donne aussi ses prix : on comble le trou.
  const prev = previousMonth(month);
  if (!byMonth.has(prev) && prices.Gazole.precedent && prices.SP95.precedent) {
    byMonth.set(prev, {
      month: prev,
      gazole: prices.Gazole.precedent,
      sp95: prices.SP95.precedent,
      butane: prices.Butane ? prices.Butane.precedent : null,
    });
    changes.push(`${prev} ajouté (mois précédent)`);
  }

  const existing = byMonth.get(month);
  if (!existing) {
    byMonth.set(month, current);
    changes.push(`${month} ajouté`);
  } else if (!samePrices(existing, current)) {
    byMonth.set(month, current);
    changes.push(`${month} corrigé`);
  }

  if (changes.length === 0) {
    console.log(`ℹ️ Historique déjà à jour (${month} : gazole ${current.gazole}, SP95 ${current.sp95}).`);
    return;
  }

  file.prices = [...byMonth.values()].sort((a, b) => a.month.localeCompare(b.month));
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(file, null, 2) + '\n');

  console.log(`✅ ${changes.join(', ')} — gazole ${current.gazole}, SP95 ${current.sp95}, butane ${current.butane}`);
}

main().catch(error => {
  console.error('❌ Erreur :', error.message);
  process.exit(1);
});
