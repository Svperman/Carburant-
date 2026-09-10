
const axios = require('axios');

const FUEL_SOURCE_URL =
  process.env.FUEL_SOURCE_URL ||
  'https://prix-carburant.eu/departement/reunion/974';

/**
 * Décode les entités HTML courantes.
 */
function decodeHtmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/&euro;/gi, '€')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#8364;/g, '€')
    .replace(/&#x20AC;/gi, '€')
    .replace(/&apos;/gi, "'");
}

/**
 * Récupère et parse les prix réglementés de carburant pour La Réunion (974).
 * À La Réunion, les prix sont fixés mensuellement par arrêté préfectoral.
 */
async function getFuelPrices() {
  try {
    const response = await axios.get(FUEL_SOURCE_URL, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8'
      }
    });

    const rawHtml = decodeHtmlEntities(response.data);
    const text = rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

    const startIdx = text.indexOf('Prix plafonné');
    const endIdx = text.indexOf('En vigueur depuis', startIdx);

    if (startIdx === -1 || endIdx === -1) {
      console.error('❌ Section "Prix plafonnés" introuvable sur la page source.');
      return null;
    }

    const section = text.substring(startIdx, endIdx);
    const result = {};

    // Regex pour extraire Carburant + Prix actuel + Prix mois précédent
    const regex = /(Gazole|SP95|Butane)\D{0,30}?([\d]+[.,][\d]+)\s*(?:€|EUR)\s*(?:\/|\b)\s*(?:L|bouteille)?\D{0,30}?([\d]+[.,][\d]+)\s*(?:€|EUR)/gi;
    let match;

    while ((match = regex.exec(section)) !== null) {
      const fuelName = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
      const actualKey = fuelName === 'Sp95' ? 'SP95' : fuelName;
      const actuel = parseFloat(match[2].replace(',', '.'));
      const precedent = parseFloat(match[3].replace(',', '.'));

      result[actualKey] = {
        actuel: isNaN(actuel) ? null : Number(actuel.toFixed(3)),
        precedent: isNaN(precedent) ? null : Number(precedent.toFixed(3))
      };
    }

    // Récupérer la date d'entrée en vigueur de l'arrêté préfectoral
    const dateMatch = text.substring(endIdx, endIdx + 80).match(/(\d{2}\/\d{2}\/\d{4})/);
    result._dateVigueur = dateMatch ? dateMatch[1] : '';

    if (!result.Gazole || !result.SP95) {
      console.error('❌ Données Gazole ou SP95 introuvables dans la section extraite.');
      return null;
    }

    return result;
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des prix:', error.message);
    throw error;
  }
}

/**
 * Sécurise une valeur numérique (jamais NaN).
 */
function safe(value) {
  if (value === null || value === undefined || (typeof value === 'number' && isNaN(value))) {
    return 'N/D';
  }
  return value;
}

/**
 * Détermine hausse / baisse / stable entre deux valeurs numériques.
 */
function getVariation(newValue, previousValue) {
  if (newValue === null || newValue === undefined || isNaN(Number(newValue))) {
    return '';
  }
  if (previousValue === null || previousValue === undefined || previousValue === '' || isNaN(Number(previousValue))) {
    return '';
  }

  const diff = Number(newValue) - Number(previousValue);
  // Tolérance pour les arrondis flottants
  if (diff > 0.001) {
    return '▲ hausse';
  }
  if (diff < -0.001) {
    return '▼ baisse';
  }
  return '= stable';
}

module.exports = {
  getFuelPrices,
  safe,
  getVariation,
  decodeHtmlEntities
};

