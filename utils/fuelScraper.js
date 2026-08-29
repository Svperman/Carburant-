const axios = require('axios');

const FUEL_SOURCE_URL = 'https://prix-carburant.eu/departement/reunion/974';

// Décode les entités HTML courantes
function decodeHtmlEntities(str) {
  return str
    .replace(/&euro;/gi, '€')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&#8364;/g, '€')
    .replace(/&#x20AC;/gi, '€');
}

// Récupère et parse les prix de carburant depuis la page source
async function getFuelPrices() {
  try {
    const response = await axios.get(FUEL_SOURCE_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });

    const rawHtml = decodeHtmlEntities(response.data);
    const text = rawHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

    const startIdx = text.indexOf('Prix plafonnés');
    const endIdx = text.indexOf('En vigueur depuis', startIdx);

    if (startIdx === -1 || endIdx === -1) {
      console.error('Section "Prix plafonnés" introuvable');
      return null;
    }

    const section = text.substring(startIdx, endIdx);
    const result = {};

    const regex = /(Gazole|SP95|Butane)\D{0,15}?([\d]+[.,][\d]+)\s*(?:€|EUR)\s*\/?\s*L\D{0,15}?([\d]+[.,][\d]+)\s*(?:€|EUR)\s*\/?\s*L/g;
    let match;

    while ((match = regex.exec(section)) !== null) {
      const actuel = parseFloat(match[2].replace(',', '.'));
      const precedent = parseFloat(match[3].replace(',', '.'));
      result[match[1]] = {
        actuel: isNaN(actuel) ? null : actuel,
        precedent: isNaN(precedent) ? null : precedent
      };
    }

    const dateMatch = text.substring(endIdx, endIdx + 60).match(/(\d{2}\/\d{2}\/\d{4})/);
    result._dateVigueur = dateMatch ? dateMatch[1] : '';

    if (!result.Gazole || !result.SP95) {
      console.error('Aucune correspondance trouvée pour les prix');
      return null;
    }

    return result;
  } catch (error) {
    console.error('Erreur lors de la récupération des prix:', error.message);
    return null;
  }
}

// Sécurise une valeur numérique (jamais NaN)
function safe(value) {
  if (value === null || value === undefined || (typeof value === 'number' && isNaN(value))) {
    return 'N/D';
  }
  return value;
}

// Détermine hausse/baisse/stable
function getVariation(newValue, previousLoggedValue) {
  if (newValue === null || newValue === undefined || isNaN(newValue)) return '';
  if (previousLoggedValue === null || previousLoggedValue === undefined || previousLoggedValue === '' || isNaN(previousLoggedValue)) return '';
  if (newValue > previousLoggedValue) return '▲ hausse';
  if (newValue < previousLoggedValue) return '▼ baisse';
  return '= stable';
}

module.exports = {
  getFuelPrices,
  safe,
  getVariation,
  decodeHtmlEntities
};
