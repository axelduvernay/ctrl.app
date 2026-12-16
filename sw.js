self.__PRECACHE__ = ["/ctrl.app/","/ctrl.app/assets/ActionsEnTete-CanJyo3i.js","/ctrl.app/assets/BoardPage-CggEy7kn.js","/ctrl.app/assets/BoardsPage-C880IZ5l.js","/ctrl.app/assets/ChoixDiscret-B3ARuJkm.js","/ctrl.app/assets/ContactPage-CYnTJybf.js","/ctrl.app/assets/DistributionPage-O8j3Ggza.js","/ctrl.app/assets/EcoutePage-DbvNwZ2l.js","/ctrl.app/assets/EnTete-CRuevvLN.js","/ctrl.app/assets/EnvoiPage-BCRSk8vi.js","/ctrl.app/assets/EtatVide-BsMy-Fa3.js","/ctrl.app/assets/FicheMorceau-DQ865U56.js","/ctrl.app/assets/FilAriane-DaLFHUS8.js","/ctrl.app/assets/Icone-BHz7hAIL.js","/ctrl.app/assets/MusiquePage-Byx4JeTT.js","/ctrl.app/assets/ParcoursPage-BD-wwrK4.js","/ctrl.app/assets/PartageMorceau-BRHrhZ-b.js","/ctrl.app/assets/ProjetPage-Xb1fKrlc.js","/ctrl.app/assets/ReglagesPage-Bmk-15B1.js","/ctrl.app/assets/ReseauPage-DjGhfTvB.js","/ctrl.app/assets/SortiePage-CRvxkraN.js","/ctrl.app/assets/SortiesPage-BnMT1av7.js","/ctrl.app/assets/TachesPage-BDHjvBq9.js","/ctrl.app/assets/actions-Bq4b23N4.js","/ctrl.app/assets/analyse-CmPDRb-v.js","/ctrl.app/assets/analyse.worker-CqtoE2Zk.js","/ctrl.app/assets/format-BwpnR64x.js","/ctrl.app/assets/index-Cn_8ZAQx.js","/ctrl.app/assets/index-p-_lrVIM.css","/ctrl.app/assets/partage-BBscYelk.js","/ctrl.app/assets/supabase-Dd_vu7_b.js","/ctrl.app/favicon.svg","/ctrl.app/fonts/Satoshi-Variable.woff2","/ctrl.app/fonts/Satoshi-VariableItalic.woff2","/ctrl.app/icones/apple-touch-icon.png","/ctrl.app/icones/icone-192.png","/ctrl.app/icones/icone-512.png","/ctrl.app/icones/icone-masquable-512.png","/ctrl.app/index.html","/ctrl.app/manifest.webmanifest"];
self.__VERSION__ = "377b87a76a";
/* Service worker de ctrl.app : l’app démarre et fonctionne hors ligne.

   - À l’installation, il met en cache toute l’app construite (la liste des
     fichiers est injectée par scripts/apres-build.mjs).
   - Pages : réseau d’abord, cache si le réseau manque.
   - Fichiers de l’app (noms avec empreinte) : cache d’abord.
   - Il efface aussi les caches de l’ancienne app qui vivait à cette adresse
     (ctrl.mind, ex-ctrl.app : caches « ctrl-app-… »). Ne pas supprimer.
   Les données de l’utilisateur ne passent jamais par ici : elles sont dans
   IndexedDB. */

const FICHIERS = self.__PRECACHE__ || [];
const CACHE = "ctrlapp-" + (self.__VERSION__ || "dev");

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FICHIERS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cles = await caches.keys();
      await Promise.all(cles.filter((c) => c !== CACHE && (c.startsWith("ctrl-app-") || c.startsWith("ctrlapp-"))).map((c) => caches.delete(c)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  const portee = new URL(self.registration.scope).pathname;
  if (!new URL(req.url).pathname.startsWith(portee)) return;

  if (req.mode === "navigate") {
    // Réseau d’abord ; hors ligne, l’app (index.html) gère la route.
    event.respondWith(
      fetch(req).catch(async () => (await caches.match(req, { ignoreVary: true })) || (await caches.match(portee + "index.html", { ignoreVary: true })) || Response.error()),
    );
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreVary: true }).then(
      (enCache) =>
        enCache ||
        fetch(req).then((rep) => {
          if (rep.ok && new URL(req.url).pathname.startsWith(portee + "assets/")) {
            const copie = rep.clone();
            void caches.open(CACHE).then((c) => c.put(req, copie));
          }
          return rep;
        }),
    ),
  );
});
