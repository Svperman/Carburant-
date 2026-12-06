/**
 * Prépare le site statique publié sur GitHub Pages (plus de serveur Render).
 *
 * Usage : node scripts/build-github-pages.js <dossier du site>
 *
 * Le dossier contient déjà l'appli web exportée par Expo
 * (« npx expo export --platform web »). Ce script y ajoute :
 *   - api/fuel/latest.json   (prix du mois, même format que GET /api/fuel/latest)
 *   - api/fuel/history.json  (évolution mensuelle, comme GET /api/fuel/history)
 *   - api/fuel.json          (relevés, comme GET /api/fuel)
 *   - api/stations.json      (stations, comme GET /api/stations)
 *   - sw.js, manifest.webmanifest, icônes (appli installable)
 *   - le logo affiché à l'ouverture de l'appli, le temps qu'elle se charge
 *   - 404.html (copie de index.html, pour les liens directs)
 *
 * Les prix viennent de data/price-history.json (tenu à jour par l'Action
 * « Prix mensuels »), les stations d'OpenStreetMap et des fichiers de data/.
 * STATIONS_OFFLINE=1 : stations depuis les seuls fichiers du dépôt.
 * PAGES_BASE : chemin du site (par défaut « /Carburant-/ »).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const Database = require('../db/database');
const { formatLatest, FALLBACK } = require('../routes/fuel');
const { syncStations } = require('../utils/osmStations');

const ROOT = path.join(__dirname, '..');
const SITE = path.resolve(process.argv[2] || '_site');
const BASE = (process.env.PAGES_BASE || '/Carburant-/').replace(/\/?$/, '/');

function writeJson(relPath, data) {
  const file = path.join(SITE, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data));
  console.log(`📝 ${relPath}`);
}

function check(condition, message) {
  if (!condition) {
    console.error(`❌ ${message}`);
    process.exit(1);
  }
}

async function buildApi() {
  // Base temporaire : jamais data/carburant.db
  const db = new Database();
  db.dbPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'carburant-')), 'site.db');
  db.init();
  await db.pricesReady;

  const latest = await db.getLatestPrice();
  const latestJson = formatLatest(latest || FALLBACK, Boolean(latest));
  const history = await db.getPriceHistory();
  const prices = await db.getPrices();

  // Vérifications : le site ne doit jamais publier de prix incohérents
  const p = latestJson.prices;
  check(p.gazole > 0.5 && p.gazole < 4 && p.supercarburant > 0.5 && p.supercarburant < 4,
    `prix invraisemblables : ${JSON.stringify(p)}`);
  check(p.butane === null || (p.butane > 19 && p.butane < 60),
    `butane ${p.butane} € : il faut le prix AVANT l'aide de la Région`);
  check(history.length > 0, 'historique des prix vide');

  writeJson('api/fuel/latest.json', latestJson);
  writeJson('api/fuel/history.json', { success: true, data: history });
  writeJson('api/fuel.json', { success: true, data: prices });
  console.log(`✅ Prix publiés : ${latestJson.date_validity} — gazole ${p.gazole}, SP95 ${p.supercarburant}, gaz ${p.butane}`);

  const result = await syncStations(db, { online: !process.env.STATIONS_OFFLINE });
  const stations = await db.getStations();
  if (!result.success) console.warn(`⚠️ Stations : ${result.message}`);
  check(stations.length > 50, `seulement ${stations.length} stations : publication annulée`);
  writeJson('api/stations.json', stations);
  console.log(`✅ ${stations.length} stations publiées`);
}

function buildPwa() {
  const pwa = path.join(ROOT, 'pwa');
  const index = path.join(SITE, 'index.html');
  check(fs.existsSync(index), `${index} introuvable : lancer d'abord l'export web d'Expo`);

  for (const name of fs.readdirSync(pwa)) {
    if (name === 'sw.js' || name === 'manifest.webmanifest') continue;
    fs.copyFileSync(path.join(pwa, name), path.join(SITE, name));
  }

  // Le service worker et le manifeste sont écrits pour /app/ (serveur local) :
  // on les adapte au chemin du site GitHub Pages
  const manifest = fs.readFileSync(path.join(pwa, 'manifest.webmanifest'), 'utf8')
    .split('"/app/').join(`"${BASE}`);
  fs.writeFileSync(path.join(SITE, 'manifest.webmanifest'), manifest);
  fs.copyFileSync(path.join(pwa, 'sw.js'), path.join(SITE, 'sw.js'));

  const tags = [
    `<link rel="manifest" href="${BASE}manifest.webmanifest">`,
    '<meta name="theme-color" content="#F2F0E6">',
    '<meta name="apple-mobile-web-app-capable" content="yes">',
    '<meta name="mobile-web-app-capable" content="yes">',
    '<meta name="apple-mobile-web-app-title" content="Carburant 974">',
    `<link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png">`,
    // Recharge la page quand de nouveaux prix arrivent, ou quand une nouvelle
    // version du service worker prend la main
    `<script>if("serviceWorker" in navigator){var sw=navigator.serviceWorker,avait=!!sw.controller,fait=false,recharger=function(){if(!fait){fait=true;location.reload();}};sw.addEventListener("message",function(e){if(e.data&&e.data.type==="prix-maj")recharger();});sw.addEventListener("controllerchange",function(){if(avait)recharger();});window.addEventListener("load",function(){sw.register("${BASE}sw.js",{scope:"${BASE}"}).catch(function(){});});}</script>`,
  ].join('');

  // Écran d'accueil : le logo s'affiche dès l'ouverture, le temps que l'appli
  // se charge, puis s'efface en fondu (au moins 0,8 s, au plus 10 s)
  fs.copyFileSync(path.join(ROOT, '..', '..', 'mobile', 'assets', 'images', 'splash-icon.png'),
    path.join(SITE, 'logo.png'));
  const splash = [
    '<div id="accueil-logo" style="position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;background:#F2F0E6;transition:opacity .4s ease">',
    `<img src="${BASE}logo.png" width="180" height="180" alt="">`,
    '<div style="margin-top:4px;font:700 22px/1.2 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#171717">Carburant Réunion</div>',
    '</div>',
    '<script>(function(){var d=Date.now(),a=document.getElementById("accueil-logo"),r=document.getElementById("root"),f=false;',
    'function fin(){if(f)return;f=true;setTimeout(function(){a.style.opacity="0";a.style.pointerEvents="none";',
    'setTimeout(function(){a.remove();},450);},Math.max(0,800-(Date.now()-d)));}',
    'if(window.MutationObserver&&r){new MutationObserver(function(m,o){if(r.childElementCount){o.disconnect();fin();}}).observe(r,{childList:true});}',
    'setTimeout(fin,10000);})();</script>',
  ].join('');

  const html = fs.readFileSync(index, 'utf8');
  check(html.includes(`${BASE}_expo/`), `index.html n'utilise pas le chemin ${BASE} (baseUrl d'Expo ?)`);
  check(html.includes('<div id="root"></div>'), 'index.html : <div id="root"></div> introuvable');
  let withTags = html.includes('rel="manifest"') ? html : html.replace('</head>', tags + '</head>');
  if (!withTags.includes('accueil-logo')) {
    withTags = withTags.replace('<div id="root"></div>', '<div id="root"></div>' + splash);
  }
  fs.writeFileSync(index, withTags);
  fs.writeFileSync(path.join(SITE, '404.html'), withTags);
  // Pas de traitement Jekyll : le dossier _expo doit être publié tel quel
  fs.writeFileSync(path.join(SITE, '.nojekyll'), '');
  console.log(`✅ Appli web installable sur ${BASE}`);
}

(async () => {
  fs.mkdirSync(SITE, { recursive: true });
  if (!process.argv.includes('--api-only')) buildPwa();
  await buildApi();
  process.exit(0);
})().catch(error => {
  console.error('❌', error);
  process.exit(1);
});
