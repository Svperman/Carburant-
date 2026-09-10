/**
 * Script de test autonome pour valider le scraper et la base de données.
 * Exécution : node test-scraper.js
 */
const { getFuelPrices, getVariation } = require('./utils/fuelScraper');
const Database = require('./db/database');

async function test() {
  console.log('--- 1. TEST DU SCRAPER (La Réunion 974) ---');
  try {
    const prices = await getFuelPrices();
    console.log('✅ Données récupérées avec succès :');
    console.log(JSON.stringify(prices, null, 2));

    console.log('\n--- 2. TEST CALCUL DES VARIATIONS ---');
    const varGazole = getVariation(prices.Gazole.actuel, prices.Gazole.precedent);
    const varSp95 = getVariation(prices.SP95.actuel, prices.SP95.precedent);
    const varButane = prices.Butane ? getVariation(prices.Butane.actuel, prices.Butane.precedent) : 'N/D';
    console.log(`Variation Gazole (${prices.Gazole.precedent} -> ${prices.Gazole.actuel}): ${varGazole}`);
    console.log(`Variation SP95 (${prices.SP95.precedent} -> ${prices.SP95.actuel}): ${varSp95}`);
    console.log(`Variation Butane (${prices.Butane?.precedent} -> ${prices.Butane?.actuel}): ${varButane}`);

    console.log('\n--- 3. TEST BASE DE DONNÉES ---');
    const db = new Database();
    db.init();

    // Attendre l'initialisation SQLite
    await new Promise(r => setTimeout(r, 500));

    const latest = await db.getLatestPrice();
    console.log('Dernier enregistrement en base :', latest ? `ID ${latest.id}, date ${latest.date}, validité ${latest.date_validity}` : 'Aucun');

    const total = await db.getPrices();
    console.log(`Nombre total d'enregistrements en base : ${total.length}`);

    await db.close();
    console.log('\n🎉 TOUS LES TESTS SONT AU VERT !');
  } catch (err) {
    console.error('❌ Erreur lors du test :', err);
    process.exit(1);
  }
}

test();

