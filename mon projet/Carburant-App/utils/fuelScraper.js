const axios = require('axios');

/**
 * Récupération des prix plafonnés des carburants à La Réunion (974).
 *
 * À La Réunion, les prix sont fixés chaque mois par arrêté préfectoral.
 * Plusieurs sources sont essayées dans l'ordre : la première qui renvoie
 * des prix COHÉRENTS (mois en cours ou à venir) est retenue.
 *
 * Pourquoi plusieurs sources ? En novembre 2026, prix-carburant.eu affichait
 * encore les prix de janvier 2026 comme « en vigueur » : l'appli enregistrait
 * alors de vieux prix sans le voir. Désormais, des prix d'un mois passé sont
 * rejetés au lieu d'être enregistrés.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const GUIDE_REUNION_URL =
  process.env.GUIDE_REUNION_URL || 'https://guide-reunion.fr/prix-du-carburant/';

const PRIX_CARBURANT_EU_URL =
  process.env.FUEL_SOURCE_URL || 'https://prix-carburant.eu/departement/reunion/974';

const MONTHS_FR = [
  'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre',
];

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
    .replace(/&#8217;/g, "'")
    .replace(/&rsquo;/gi, "'")
    .replace(/&eacute;/gi, 'é')
    .replace(/&egrave;/gi, 'è')
    .replace(/&ucirc;/gi, 'û')
    .replace(/&apos;/gi, "'");
}

/**
 * HTML → texte brut sur une seule ligne (espaces normalisés).
 */
function htmlToText(html) {
  return decodeHtmlEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\s  ]+/g, ' ');
}

/**
 * Supprime les accents ("Février" → "fevrier").
 */
function normalize(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function toNumber(str) {
  if (str === undefined || str === null) return null;
  const value = parseFloat(String(str).replace(',', '.'));
  return isNaN(value) ? null : Number(value.toFixed(3));
}

async function fetchText(url) {
  const response = await axios.get(url, {
    timeout: 20000,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
    },
  });
  return htmlToText(response.data);
}

/**
 * Mois en cours à La Réunion, au format "2026-11".
 */
function currentMonthKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Indian/Reunion',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = parts.find(p => p.type === 'year').value;
  const month = parts.find(p => p.type === 'month').value;
  return `${year}-${month}`;
}

/**
 * "01/11/2026" → "2026-11"
 */
function monthKeyFromDate(date) {
  const match = String(date || '').match(/^\d{2}\/(\d{2})\/(\d{4})$/);
  return match ? `${match[2]}-${match[1]}` : null;
}

/* ------------------------------------------------------------------ */
/* Source 1 : guide-reunion.fr                                          */
/* ------------------------------------------------------------------ */

/**
 * Exemple de texte sur la page :
 *   "Les prix du carburant et du Gaz à La Réunion en Novembre 2026
 *    Supercaburant : 2,11 € / litre  Gazole :1,69 € / litre
 *    Gaz : 21,87 € la bouteille de 12,5 kg (18€ grâce aux aides)"
 * puis un tableau "Produits | Octobre 2026 | Novembre 2026 | Évolution".
 *
 * Le gazole affiché est le prix payé à la pompe (aide de l'État incluse).
 * Le gaz est le prix avant l'aide de la Région (comme dans price-history.json).
 */
function parseGuideReunion(text) {
  const plain = normalize(text);

  const header = plain.match(
    // "prix du carburant et du gaz" (jusqu'en nov. 2026) ou "prix des carburants et du gaz"
    /prix (?:du|des) carburants? et du gaz a la reunion en ([a-z]+) (\d{4})/
  );
  if (!header) {
    throw new Error('guide-reunion.fr : titre « Les prix du carburant et du Gaz » introuvable');
  }

  const monthIndex = MONTHS_FR.indexOf(header[1]);
  if (monthIndex === -1) {
    throw new Error(`guide-reunion.fr : mois inconnu « ${header[1]} »`);
  }
  const month = String(monthIndex + 1).padStart(2, '0');
  const year = header[2];

  // Bloc de la liste juste après le titre
  const block = plain.substring(header.index, header.index + 600);
  const sp95 = toNumber((block.match(/super\w*\s*:\s*(\d+[.,]\d+)/) || [])[1]);
  const gazole = toNumber((block.match(/gazole\s*:\s*(\d+[.,]\d+)/) || [])[1]);
  const butane = toNumber((block.match(/\bgaz\s*:\s*(\d+[.,]\d+)/) || [])[1]);

  if (!sp95 || !gazole) {
    throw new Error('guide-reunion.fr : prix Supercarburant / Gazole introuvables');
  }

  // Prix du mois précédent : première valeur de chaque ligne du tableau
  const table = plain.substring(header.index);
  const previousOf = (pattern) => {
    const match = table.match(pattern);
    return match ? toNumber(match[1]) : null;
  };

  const result = {
    SP95: {
      actuel: sp95,
      precedent: previousOf(/supercarburant \(€\/litre\)\s*(\d+[.,]\d+)/),
    },
    Gazole: {
      actuel: gazole,
      precedent: previousOf(/gazole \(€\/litre\)\s*(\d+[.,]\d+)/),
    },
    _dateVigueur: `01/${month}/${year}`,
    _source: GUIDE_REUNION_URL,
  };

  if (butane) {
    // Ligne "Gaz (…) 18,00 € (au lieu de 21,87 €) …" : on veut le prix avant aide
    // (celui entre parenthèses), comme dans price-history.json.
    const gaz = table.match(
      /\bgaz \([^)]*\)\s*(\d+[.,]\d+)\s*€?\s*(?:\(au lieu de (\d+[.,]\d+))?/
    );
    result.Butane = {
      actuel: butane,
      precedent: gaz ? toNumber(gaz[2] || gaz[1]) : null,
    };
  }

  return result;
}

/* ------------------------------------------------------------------ */
/* Source 2 (secours) : prix-carburant.eu                               */
/* ------------------------------------------------------------------ */

function parsePrixCarburantEu(text) {
  const startIdx = text.indexOf('Prix plafonné');
  const endIdx = text.indexOf('En vigueur depuis', startIdx);

  if (startIdx === -1 || endIdx === -1) {
    throw new Error('prix-carburant.eu : section « Prix plafonnés » introuvable');
  }

  const section = text.substring(startIdx, endIdx);
  const result = {};

  // Carburant + prix actuel + prix du mois précédent
  const regex = /(Gazole|SP95|Butane)\D{0,30}?([\d]+[.,][\d]+)\s*(?:€|EUR)\s*(?:\/|\b)\s*(?:L|bouteille)?\D{0,30}?([\d]+[.,][\d]+)\s*(?:€|EUR)/gi;
  let match;

  while ((match = regex.exec(section)) !== null) {
    const name = match[1].toUpperCase() === 'SP95'
      ? 'SP95'
      : match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
    result[name] = {
      actuel: toNumber(match[2]),
      precedent: toNumber(match[3]),
    };
  }

  // Le butane de ce site n'est pas fiable : il donne tantôt le prix avant l'aide
  // de la Région (21,87 € en novembre 2026), tantôt après (18 € en décembre 2026).
  // On l'ignore ; l'historique garde le prix avant aide déjà enregistré.
  delete result.Butane;

  const dateMatch = text.substring(endIdx, endIdx + 80).match(/(\d{2}\/\d{2}\/\d{4})/);
  result._dateVigueur = dateMatch ? dateMatch[1] : '';
  result._source = PRIX_CARBURANT_EU_URL;

  if (!result.Gazole || !result.SP95) {
    throw new Error('prix-carburant.eu : Gazole ou SP95 introuvables');
  }

  return result;
}

/* ------------------------------------------------------------------ */

const SOURCES = [
  { name: 'guide-reunion.fr', url: GUIDE_REUNION_URL, parse: parseGuideReunion },
  { name: 'prix-carburant.eu', url: PRIX_CARBURANT_EU_URL, parse: parsePrixCarburantEu },
];

/**
 * Vérifie que les prix sont plausibles et qu'ils concernent le mois en cours
 * (ou le mois suivant, quand l'arrêté est publié quelques jours avant).
 */
function validate(prices, now = new Date()) {
  const month = monthKeyFromDate(prices._dateVigueur);
  if (!month) {
    throw new Error(`date d'entrée en vigueur illisible (« ${prices._dateVigueur} »)`);
  }

  const current = currentMonthKey(now);
  if (month < current) {
    throw new Error(
      `prix périmés : en vigueur depuis le ${prices._dateVigueur} alors qu'on est en ${current}`
    );
  }

  const plausible = (value, min, max) => typeof value === 'number' && value >= min && value <= max;
  if (!plausible(prices.Gazole.actuel, 0.5, 4) || !plausible(prices.SP95.actuel, 0.5, 4)) {
    throw new Error(
      `prix invraisemblables (gazole ${prices.Gazole.actuel}, SP95 ${prices.SP95.actuel})`
    );
  }
  if (prices.Butane && !plausible(prices.Butane.actuel, 5, 60)) {
    delete prices.Butane;
  }

  return prices;
}

/**
 * Récupère les prix plafonnés en vigueur.
 * Renvoie null si aucune source ne donne des prix à jour.
 *
 * Format : { Gazole: {actuel, precedent}, SP95: {...}, Butane: {...},
 *            _dateVigueur: "01/11/2026", _source: "https://..." }
 */
async function getFuelPrices() {
  const errors = [];

  for (const source of SOURCES) {
    try {
      const text = await fetchText(source.url);
      const prices = validate(source.parse(text));
      console.log(
        `✅ Prix récupérés sur ${source.name} (en vigueur depuis le ${prices._dateVigueur})`
      );
      return prices;
    } catch (error) {
      const message = `${source.name} : ${error.message}`;
      errors.push(message);
      console.warn(`⚠️ ${message}`);
    }
  }

  console.error(`❌ Aucune source ne donne des prix à jour.\n   - ${errors.join('\n   - ')}`);
  return null;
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
  decodeHtmlEntities,
  // Exportés pour les tests
  parseGuideReunion,
  parsePrixCarburantEu,
  validate,
  htmlToText,
};
