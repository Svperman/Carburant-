// Carburant Réunion — service worker (appli installable + hors ligne)
// Change VERSION si tu modifies ce fichier pour forcer le rafraîchissement.
const VERSION = 'carburant-v4';

// Dossier de l'appli : « /Carburant-/ » sur GitHub Pages, « /app/ » en local
const BASE = new URL(self.registration.scope).pathname;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function mettreEnCache(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    const copie = res.clone();
    // Ne jamais garder en mémoire une liste de stations vide
    const url = new URL(typeof req === 'string' ? req : req.url, location.origin);
    const verif = url.pathname.startsWith(BASE + 'api/stations') && res.type !== 'opaque'
      ? copie.clone().text().then((t) => t.trim() !== '[]')
      : Promise.resolve(true);
    verif.then((ok) => ok && caches.open(VERSION).then((c) => c.put(req, copie)))
      .catch(() => {});
  }
  return res;
}

// Affiche tout de suite la dernière version connue, et met à jour en arrière-plan.
// L'appli s'ouvre tout de suite, même sans réseau.
function rapideEtFrais(e, cle) {
  const reseau = fetch(e.request).then((res) => mettreEnCache(cle || e.request, res));
  e.respondWith(
    caches.match(cle || e.request).then((hit) => {
      if (hit) { e.waitUntil(reseau.catch(() => {})); return hit; }
      return reseau;
    })
  );
}

// Prix : le réseau d'abord, pour ne jamais afficher l'ancien mois quand le
// serveur répond. S'il dort (réveil de 30 à 60 s), on affiche la dernière
// version connue au bout de 4 s, puis on prévient la page dès que les
// nouveaux prix arrivent pour qu'elle se rafraîchisse.
function prixFrais(e) {
  const req = e.request;
  const ancien = caches.match(req);
  let reseauArrive = false; // le réseau a répondu avant la version en cache
  let cacheAffiche = false; // la version en cache a été affichée faute de réseau
  let copie = null;

  const brut = fetch(req);
  const reseau = brut.then((res) => {
    if (!res || !res.ok) throw new Error('réponse ' + (res && res.status));
    if (!cacheAffiche) reseauArrive = true;
    copie = res.clone();
    return res;
  });

  // Mise en cache + alerte à la page, déclarée tout de suite (obligatoire)
  e.waitUntil(reseau.then(() => Promise.all([
    caches.match(req).then((hit) => (hit ? hit.text() : null)),
    copie.clone().text(),
  ])).then(([avant, nouveau]) => caches.open(VERSION)
    .then((c) => c.put(req, copie))
    .then(() => {
      if (cacheAffiche && avant !== null && avant !== nouveau) {
        return self.clients.matchAll({ type: 'window' })
          .then((cl) => cl.forEach((c) => c.postMessage({ type: 'prix-maj' })));
      }
    })).catch(() => {}));

  const secours = () => ancien.then((hit) => hit || brut);
  const attente = new Promise((ok) => setTimeout(ok, 4000))
    .then(() => ancien)
    .then((hit) => {
      if (hit && !reseauArrive) { cacheAffiche = true; return hit; }
      return reseau.catch(secours);
    });

  e.respondWith(Promise.race([reseau.catch(() => attente), attente]).catch(secours));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page de l'appli
  if (req.mode === 'navigate' && url.origin === location.origin && url.pathname.startsWith(BASE.slice(0, -1))) {
    rapideEtFrais(e, BASE);
    return;
  }

  // Prix officiels : toujours les plus récents possible
  if (url.origin === location.origin && url.pathname.startsWith(BASE + 'api/fuel')) {
    prixFrais(e);
    return;
  }

  // Autres données (stations…)
  if (url.origin === location.origin && url.pathname.startsWith(BASE + 'api/')) {
    rapideEtFrais(e);
    return;
  }

  // Fichiers de l'appli (noms uniques à chaque build) : cache d'abord
  if (url.origin === location.origin && url.pathname.startsWith(BASE)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => mettreEnCache(req, res))));
  }
});
