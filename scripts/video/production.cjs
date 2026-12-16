/* Production des éléments vectoriels de la vidéo motion (9:16, 1080 × 1920).
   Utilisation (serveur de dev lancé : npx vite --port 5173, pdftocairo installé) :
     node scripts/video/production.cjs <dossier-sortie> <dossier-temporaire> brand

   Chaque élément est exporté en PDF (Chromium, vectoriel) sur un plan de
   travail commun de 405 × 720 px CSS, puis mis à 1080 × 1920 et converti
   en SVG (textes en tracés) par pdftocairo. */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SORTIE = process.argv[2];
const TMP = process.argv[3];
const W = 405, H = 720;
const BASE = 'http://localhost:5173/ctrl.app';
const POLICE = `@font-face { font-family: Satoshi; src: url(data:font/woff2;base64,${fs.readFileSync(path.join(process.argv[4], '..', 'public', 'fonts', 'Satoshi-Variable.woff2')).toString('base64')}) format('woff2'); font-weight: 300 900; }`;
const C = { fond: '#141415', surface: '#1E1E21', filet: '#26262A', texte: '#F4F0EA', texte2: '#8A857E', accent: '#E06D3B', sombre: '#1E1E20' };
const liste = [];
fs.mkdirSync(TMP, { recursive: true });

function convertir(tmpPdf, dossier, nom) {
  const d = path.join(SORTIE, dossier);
  fs.mkdirSync(d, { recursive: true });
  const pdf = path.join(d, nom + '.pdf');
  const svg = path.join(d, nom + '.svg');
  execFileSync('pdftocairo', ['-pdf', '-paperw', '1080', '-paperh', '1920', '-expand', tmpPdf, pdf]);
  execFileSync('pdftocairo', ['-svg', pdf, svg]);
  liste.push(`${dossier}/${nom}`);
}

const ISOLER = `:root{color-scheme:light!important} html,body{background:transparent!important} body *{visibility:hidden!important} .cible-video,.cible-video *{visibility:visible!important}`;

/** Exporte la page telle quelle (écran complet) ou seulement les cibles. */
async function exporter(p, dossier, nom, cibles, decalageImpose) {
  let style = null;
  let decalage = 0;
  if (cibles) {
    await p.evaluate((sel) => {
      document.querySelectorAll('.cible-video').forEach((e) => e.classList.remove('cible-video'));
      for (const s of sel) {
        const els = typeof s === 'string' ? document.querySelectorAll(s) : [];
        els.forEach((e) => e.classList.add('cible-video'));
      }
    }, cibles);
    style = await p.addStyleTag({ content: ISOLER });
    // Élément sous le pli : on remonte le contenu pour qu’il tienne dans le cadre.
    decalage = await p.evaluate(({ H, impose }) => {
      const el = document.querySelector('.cible-video');
      const main = document.querySelector('main');
      if (!el || !main || el.closest('[data-bloc], [data-lien]')) return 0;
      const r = el.getBoundingClientRect();
      // Seulement s’il est coupé par le bas de l’écran (sinon il garde sa place réelle).
      const d = impose ?? (r.bottom > H + 1 ? r.top - 300 : 0);
      if (d) main.style.transform = `translateY(${-d}px)`;
      return d;
    }, { H, impose: decalageImpose ?? null });
  }
  const t = path.join(TMP, `${dossier}-${nom}.pdf`);
  await p.pdf({ path: t, width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
  if (style) await style.evaluate((e) => e.remove());
  await p.evaluate(() => { const m = document.querySelector('main'); if (m) m.style.transform = ''; });
  await p.evaluate(() => document.querySelectorAll('.cible-video').forEach((e) => e.classList.remove('cible-video')));
  convertir(t, dossier, nom);
  return decalage;
}

/** Marque un élément par son texte pour pouvoir l’isoler. */
async function marquer(p, selecteur, texte, attribut) {
  await p.evaluate(({ selecteur, texte, attribut }) => {
    const el = [...document.querySelectorAll(selecteur)].find((e) => (texte ? e.textContent.includes(texte) : true));
    if (el) el.setAttribute('data-video', attribut);
  }, { selecteur, texte, attribut });
  return `[data-video="${attribut}"]`;
}

/** Page dessinée pour la vidéo (hors app), même plan de travail. */
async function pageLibre(b) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.emulateMedia({ media: 'screen' });
  return p;
}
async function dessiner(p, corps, css = '') {
  await p.setContent(`<html><head><style>${POLICE}
    html,body{margin:0;width:${W}px;height:${H}px;background:transparent;font-family:Satoshi;color:${C.texte};-webkit-font-smoothing:antialiased}
    *{box-sizing:border-box}
    .centre{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
    ${css}</style></head><body>${corps}</body></html>`);
  await p.evaluate(() => document.fonts.ready);
}
const fr = (t) => t.replace(/ ([?!:;%»])/g, ' $1').replace(/« /g, '« ').replace(/'/g, '’');

/* ---------- Éléments dessinés ---------- */

const iconeFichier = (largeur = 64) => `
  <svg width="${largeur}" height="${largeur * 1.25}" viewBox="0 0 64 80">
    <path d="M6 2h36l20 20v52a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" fill="#D9DCE0"/>
    <path d="M42 2v16a4 4 0 0 0 4 4h16z" fill="#AEB2B8"/>
    <g fill="${C.sombre}">${[8, 16, 26, 12, 20, 30, 14, 22, 10, 18].map((h, i) => `<rect x="${13 + i * 4}" y="${50 - h / 2}" width="2" height="${h}" rx="1"/>`).join('')}</g>
  </svg>`;

const fichier = (nom, largeur = 64) => `
  <div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:${largeur + 70}px">
    ${iconeFichier(largeur)}
    <span style="font:500 11px Satoshi;text-align:center;line-height:1.3;word-break:break-all;color:${C.texte}">${nom}</span>
  </div>`;

const notif = (app, lettre, titre, texte) => `
  <div style="width:330px;border-radius:18px;background:#2A2A2E;padding:12px 14px;display:flex;gap:12px;align-items:flex-start">
    <span style="flex:none;width:34px;height:34px;border-radius:9px;background:#3A3A3F;display:flex;align-items:center;justify-content:center;font:700 15px Satoshi">${lettre}</span>
    <span style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1">
      <span style="display:flex;justify-content:space-between;font:500 11px Satoshi;color:#B9B5AE"><span>${app}</span><span>maintenant</span></span>
      <span style="font:700 13px Satoshi">${fr(titre)}</span>
      <span style="font:500 12px Satoshi;color:#D6D2CB;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${fr(texte)}</span>
    </span>
  </div>`;

const onglets = (titres) => `
  <div style="width:390px;height:38px;border-radius:12px 12px 0 0;background:#2A2A2E;display:flex;align-items:flex-end;padding:0 6px;gap:2px">
    ${titres.map((t, i) => `<span style="height:30px;flex:1;min-width:0;border-radius:9px 9px 0 0;background:${i === titres.length - 1 ? C.surface : 'transparent'};display:flex;align-items:center;gap:6px;padding:0 8px;font:500 10.5px Satoshi;color:${i === titres.length - 1 ? C.texte : '#B9B5AE'}">
      <span style="flex:none;width:11px;height:11px;border-radius:3px;background:#55555B"></span>
      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1">${t}</span>
      <span style="flex:none">×</span></span>`).join('')}
  </div>`;

/** Touche ⌃ en 3D : profondeur, corps, dessus, symbole. */
const touche = (enfoncee, parties = ['profondeur', 'corps', 'dessus', 'symbole']) => {
  const d = enfoncee ? 10 : 28; // épaisseur visible
  const y = enfoncee ? 18 : 0; // la touche descend
  const s = 230;
  return `<svg width="${s + 40}" height="${s + 80}" viewBox="-20 -20 ${s + 40} ${s + 80}">
    ${parties.includes('profondeur') ? `<rect x="0" y="${y + d}" width="${s}" height="${s}" rx="44" fill="#0B0B0C"/>` : ''}
    ${parties.includes('corps') ? `<rect x="0" y="${y}" width="${s}" height="${s}" rx="44" fill="${C.surface}" stroke="#2E2E33" stroke-width="2"/>` : ''}
    ${parties.includes('dessus') ? `<rect x="22" y="${y + 14}" width="${s - 44}" height="${s - 52}" rx="30" fill="#26262A"/><path d="M52 ${y + 15} H${s - 52}" stroke="#34343A" stroke-width="2" stroke-linecap="round"/>` : ''}
    ${parties.includes('symbole') ? `<path d="M${s / 2 - 42} ${y + 112} L${s / 2} ${y + 70} L${s / 2 + 42} ${y + 112}" fill="none" stroke="${C.accent}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
  </svg>`;
};

const texteEcran = (t, taille = 30) => `<div class="centre" style="padding:0 34px"><p style="margin:0;text-align:center;text-wrap:balance;font:500 ${taille}px/1.12 Satoshi;letter-spacing:-0.03em">${fr(t)}</p></div>`;

(async () => {
  const b = await chromium.launch();

  /* ===== 00 Textes à l’écran ===== */
  const p0 = await pageLibre(b);
  const textes = [
    ['01-combien-de-sons', 't\'as combien de sons jamais sortis ?'],
    ['02-statistique', '76 % gardent des sons sans jamais les publier'],
    ['03-dis-nous-ou-t-en-es', 'Dis-nous où t\'en es.'],
    ['04-tous-tes-projets', 'Tous tes projets. Une seule vue.'],
    ['05-envoie-tes-sons', 'Envoie tes sons aux bonnes personnes.'],
    ['06-avance', 'Avance étape par étape.'],
    ['07-sors-le', 'Sors-le.'],
    ['08-reprends-le-ctrl', 'Reprends le ctrl.'],
    ['09-lien-en-bio', 'Lien en bio'],
  ];
  for (const [nom, t] of textes) {
    await dessiner(p0, texteEcran(t, nom === '07-sors-le' ? 52 : nom === '09-lien-en-bio' ? 18 : 30));
    await exporter(p0, '00-textes', nom);
  }

  /* ===== 01 Le fichier ===== */
  await dessiner(p0, `<div class="centre">${fichier('prod_final_v7_VRAI.wav', 96)}</div>`);
  await exporter(p0, '01-fichier', 'fichier-complet');
  await dessiner(p0, `<div class="centre" style="transform:translateY(-14px)">${iconeFichier(96)}</div>`);
  await exporter(p0, '01-fichier', 'icone');
  await dessiner(p0, `<div class="centre"><div style="margin-top:142px;font:500 11px Satoshi;color:${C.texte}">prod_final_v7_VRAI.wav</div></div>`);
  await exporter(p0, '01-fichier', 'nom');

  /* ===== 02 Le chaos ===== */
  const noms = ['maquette_nuit_02.wav', 'bounce_mix_v3.mp3', 'voix_refrain_take4.m4a', 'beat_92bpm_Am.wav', 'master_FINAL2.wav', 'idée_refrain.m4a', 'instru_sans_voix.wav', 'prod_final_v7_VRAI.wav'];
  for (const [i, n] of noms.entries()) {
    await dessiner(p0, `<div class="centre">${fichier(n)}</div>`);
    await exporter(p0, '02-chaos', `fichier-${String(i + 1).padStart(2, '0')}`);
  }
  await dessiner(p0, `<div class="centre">${onglets(['Distributeur : tarifs', 'Spotify for Artists', 'Instagram', 'Drive : prods 2026', 'Gmail : boîte de réception'])}</div>`);
  await exporter(p0, '02-chaos', 'onglets');
  const notifs = [
    ['Gmail', 'M', 'Lina · Re: ton son', 'Je t\'envoie mes retours ce soir, promis'],
    ['Instagram', 'I', 'kxrim.prod', 't\'as d\'autres prods dans ce style ?'],
    ['Gmail', 'M', 'Distributeur', 'Ta sortie n\'est pas encore planifiée'],
    ['Instagram', 'I', '3 nouveaux abonnés', 'Ils attendent ton prochain son'],
  ];
  for (const [i, n] of notifs.entries()) {
    await dessiner(p0, `<div class="centre">${notif(...n)}</div>`);
    await exporter(p0, '02-chaos', `notif-${String(i + 1).padStart(2, '0')}-${n[0].toLowerCase()}`);
  }
  await dessiner(p0, `<div class="centre"><div style="width:220px;border-radius:16px;background:#2A2A2E;padding:16px 18px;display:flex;flex-direction:column;gap:7px;font:500 13px Satoshi">
      <b style="font-weight:700;font-size:15px">À faire</b>
      <span style="text-decoration:line-through;color:#8A857E">finir le mix</span><span>cover ???</span><span>envoyer à Lina</span><span>date de sortie ?</span><span>poster un extrait</span></div></div>`);
  await exporter(p0, '02-chaos', 'note');
  const versions = ['prod_final.wav', 'prod_final_v2.wav', 'prod_final_v3_mix.wav', 'prod_final_v4.wav', 'prod_final_v5_OK.wav', 'prod_final_v6_vraiment.wav', 'prod_final_v7_VRAI.wav'];
  for (const [i, v] of versions.entries()) {
    await dessiner(p0, `<div class="centre"><div style="transform:translateY(${(i - 3) * 40}px);width:260px;height:34px;border-radius:10px;background:#2A2A2E;display:flex;align-items:center;gap:10px;padding:0 12px;font:500 12px Satoshi">
      <svg width="12" height="15" viewBox="0 0 64 80"><path d="M6 2h36l20 20v52a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" fill="#D9DCE0"/></svg>${v}<span style="margin-left:auto;color:#8A857E">v${i + 1}</span></div></div>`);
    await exporter(p0, '02-chaos', `version-v${i + 1}`);
  }
  await dessiner(p0, `<div class="centre" style="flex-direction:column;gap:4px"><span style="font:300 120px/0.9 Satoshi;letter-spacing:-0.04em">43</span><span style="font:500 15px Satoshi;color:${C.texte2}">sons jamais sortis</span></div>`);
  await exporter(p0, '02-chaos', 'compteur-43');

  /* ===== 03 La touche ⌃ ===== */
  for (const etat of ['repos', 'enfoncee']) {
    await dessiner(p0, `<div class="centre">${touche(etat === 'enfoncee')}</div>`);
    await exporter(p0, '03-touche', `touche-${etat}`);
    for (const partie of ['profondeur', 'corps', 'dessus', 'symbole']) {
      await dessiner(p0, `<div class="centre">${touche(etat === 'enfoncee', [partie])}</div>`);
      await exporter(p0, '03-touche', `${etat}-${partie}`);
    }
  }

  /* ===== 04 Le logo ===== */
  const logo = fs.readFileSync(path.join(process.argv[4], 'logo-sur-sombre.svg'), 'utf8');
  const chevron = logo.match(/<path d="M5\.75[^>]*\/>/)[0];
  const logotype = logo.match(/<path d="M143[^>]*\/>/)[0];
  const svgLogo = (contenu) => `<div class="centre"><svg width="300" viewBox="0 0 472 99">${contenu}</svg></div>`;
  await dessiner(p0, svgLogo(chevron + logotype)); await exporter(p0, '04-logo', 'logo-complet');
  await dessiner(p0, svgLogo(chevron)); await exporter(p0, '04-logo', 'chevron-trait');
  await dessiner(p0, svgLogo(logotype)); await exporter(p0, '04-logo', 'logotype');
  await dessiner(p0, `<div class="centre"><svg width="150" viewBox="0 0 110 64"><path d="M5.75 57.81 L55.15 8.41 L104.55 57.81" fill="none" stroke="${C.accent}" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`);
  await exporter(p0, '04-logo', 'chevron-seul-grand');

  /* ===== 09 Publier ===== */
  const pilule = (echelle) => `<div class="centre"><div style="transform:scale(${echelle});height:64px;padding:0 34px;border-radius:999px;background:${C.texte};color:${C.sombre};display:flex;align-items:center;gap:12px;font:500 22px Satoshi">
      <svg width="22" height="22" viewBox="0 0 24 24"><path d="M4.5 15.5 12 8l7.5 7.5" fill="none" stroke="${C.sombre}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Publier</div></div>`;
  await dessiner(p0, pilule(1)); await exporter(p0, '09-publier', 'bouton-repos');
  await dessiner(p0, pilule(0.93)); await exporter(p0, '09-publier', 'bouton-enfonce');
  await dessiner(p0, `<div style="position:absolute;inset:0;background:${C.accent}"></div>`); await exporter(p0, '09-publier', 'fond-orange');

  /* ===== 10 Fin ===== */
  await dessiner(p0, `<div class="centre" style="flex-direction:column;gap:46px;transform:translateY(-30px)">
      <div style="transform:scale(0.62)">${touche(false)}</div>
      <svg width="210" viewBox="0 0 472 99">${chevron + logotype}</svg>
      <p style="margin:0;font:500 30px Satoshi;letter-spacing:-0.03em">${fr('Reprends le ctrl.')}</p>
      <p style="margin:0;font:500 16px Satoshi;color:${C.texte2}">Lien en bio</p></div>`, `body{background:${C.fond}!important}`);
  await exporter(p0, '10-fin', 'composition-finale');

  /* ===== Écrans de l’app (vrai rendu, format téléphone) ===== */
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  await p.emulateMedia({ media: 'screen' });
  const aller = async (route, attente = 900) => {
    await p.goto(BASE + route);
    await p.waitForTimeout(attente);
    await p.evaluate(() => document.fonts.ready);
    // Pas de message passager (« Étape validée ») sur les captures.
    await p.addStyleTag({ content: 'div.fixed[role="status"]{display:none!important}' });
  };
  await aller('/', 1500);

  // 05 Onboarding
  await exporter(p, '05-onboarding', 'ecran-profil');
  const entete = await marquer(p, 'main > div', null, 'entete');
  await exporter(p, '05-onboarding', 'entete', [entete]);
  await exporter(p, '05-onboarding', 'titre-profil', ['main section h1']);
  for (const o of ['Artiste', 'Beatmaker', 'Les deux']) {
    const s = await marquer(p, '[role="radio"]', o, 'option-' + o);
    await exporter(p, '05-onboarding', 'option-' + o.toLowerCase().replace(' ', '-'), [s]);
  }
  await exporter(p, '05-onboarding', 'champ-nom', ['main section label']);
  const pied = await marquer(p, 'main > div:last-child', null, 'pied');
  await exporter(p, '05-onboarding', 'bouton-continuer-inactif', [pied]);
  await p.getByRole('radio', { name: /Beatmaker/ }).click(); await p.getByLabel('Ton nom d’artiste').fill('Nova'); await p.waitForTimeout(300);
  const sBeat = await marquer(p, '[role="radio"]', 'Beatmaker', 'option-beat-choisie');
  await exporter(p, '05-onboarding', 'option-beatmaker-choisie', [sBeat]);
  await exporter(p, '05-onboarding', 'champ-nom-rempli', ['main section label']);
  await exporter(p, '05-onboarding', 'bouton-continuer-actif', [await marquer(p, 'main > div:last-child', null, 'pied2')]);
  await exporter(p, '05-onboarding', 'ecran-profil-rempli');
  await p.getByRole('button', { name: 'Continuer' }).click(); await p.waitForTimeout(300);
  await p.getByRole('radio', { name: 'Nulle part' }).click(); await p.getByRole('radio', { name: 'Non' }).click(); await p.getByRole('button', { name: 'Instagram', exact: true }).click(); await p.waitForTimeout(300);
  await exporter(p, '05-onboarding', 'ecran-etat-des-lieux');
  await p.getByRole('button', { name: 'Continuer' }).click(); await p.waitForTimeout(300);
  await p.getByRole('checkbox', { name: /Sortir mes sons/ }).click(); await p.getByRole('checkbox', { name: /régulièrement/ }).click(); await p.waitForTimeout(300);
  await exporter(p, '05-onboarding', 'ecran-objectifs');
  await p.getByRole('button', { name: 'Continuer' }).click(); await p.getByRole('button', { name: 'Continuer' }).click();
  await p.getByRole('button', { name: 'Continuer sans compte' }).click(); await p.waitForTimeout(900);
  await exporter(p, '05-onboarding', 'ecran-parcours-genere');
  await p.getByRole('button', { name: 'Commencer' }).click(); await p.waitForTimeout(600);

  // Données de démo
  const ids = await p.evaluate(async () => {
    const m = await import('/ctrl.app/src/features/musique/actions.ts');
    const r = await import('/ctrl.app/src/features/reseau/actions.ts');
    const s = await import('/ctrl.app/src/features/sorties/actions.ts');
    const bo = await import('/ctrl.app/src/features/boards/actions.ts');
    const pa = await import('/ctrl.app/src/features/parcours/actions.ts');
    const { depots } = await import('/ctrl.app/src/data/index.ts');
    const titres = ['Après minuit', 'Jetlag', 'Orégami', 'Loin d’ici'];
    const morceaux = [];
    for (const t of titres) morceaux.push(await m.creerMorceau(t, t === 'Après minuit' ? 'finition' : t === 'Jetlag' ? 'maquette' : 'idee'));
    await depots.morceaux.modifier(morceaux[0].id, { bpm: 92, tonalite: 'La mineur' });
    const contacts = [];
    for (const [nom, role, mail] of [['Lina', 'inge-son', 'lina@studio.fr'], ['Kxrim', 'beatmaker', 'kxrim@prod.fr'], ['Maya', 'artiste', 'maya@mail.fr'], ['Studio Pluie', 'pro', 'contact@pluie.fr'], ['Sacha', 'graphiste', 'sacha@cover.fr']]) contacts.push(await r.creerContact(nom, role, mail));
    for (const [i, [c, objet]] of [[0, 'Après minuit : la version à mixer'], [1, 'Pack de prods : 5 sons'], [2, 'Jetlag : un couplet pour toi ?'], [3, 'Session studio en janvier']].entries()) {
      await r.envoyerMail({ contact: contacts[c], objet, corps: '', morceauIds: [morceaux[0].id], modeleId: null });
    }
    for (const e of await depots.envois.lister()) await depots.envois.modifier(e.id, { simule: false });
    const envois = await depots.envois.lister();
    await r.marquerOuvert(envois.find((e) => e.objet.startsWith('Pack')));
    const sortie = await s.creerSortie(morceaux[0], '2027-01-15');
    await pa.definirSonDuParcours(morceaux[0].id);
    // Board
    const board = await bo.boardParDefaut();
    const tl = await bo.creerBloc(board.id, 'tracklist', 330, 40, { titre: 'Orégami' });
    for (const mo of morceaux.slice(0, 3)) await bo.basculerMorceauTracklist(tl.id, mo.id);
    const n1 = await bo.creerBloc(board.id, 'morceau', 250, 330, { refId: morceaux[0].id });
    const n2 = await bo.creerBloc(board.id, 'morceau', 430, 520, { refId: morceaux[1].id });
    const no1 = await bo.creerBloc(board.id, 'note', 480, 230, { contenu: '<p>Refrain : « on avance la nuit »</p>', largeur: 200 });
    const no2 = await bo.creerBloc(board.id, 'note', 240, 650, { contenu: '<p>Mix : la basse est trop forte au refrain</p>', largeur: 210 });
    await bo.relierOuDelier(board.id, tl.id, n1.id);
    await bo.relierOuDelier(board.id, tl.id, no1.id);
    await bo.relierOuDelier(board.id, n1.id, n2.id);
    await bo.relierOuDelier(board.id, n1.id, no2.id);
    await depots.boards.modifier(board.id, { vue: { x: 0, y: 120, zoom: 0.66 }, titre: 'Projet Orégami' });
    return { board: board.id, sortie: sortie.id, contact: contacts[0].id };
  });

  // 06 Board
  await aller('/boards/' + ids.board, 1800);
  await exporter(p, '06-board', 'ecran-board');
  await exporter(p, '06-board', 'grille', ['.grille-board']);
  const blocs = await p.evaluate(() => [...document.querySelectorAll('[data-bloc]')].map((e) => ({ id: e.dataset.bloc, texte: e.textContent.slice(0, 24) })));
  for (const [i, bl] of blocs.entries()) {
    const nom = bl.texte.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20);
    await exporter(p, '06-board', `bloc-${String(i + 1).padStart(2, '0')}-${nom}`, [`[data-bloc="${bl.id}"] > :first-child`]);
  }
  const liens = await p.evaluate(() => [...document.querySelectorAll('[data-lien]')].map((e) => e.dataset.lien));
  for (const [i, l] of liens.entries()) await exporter(p, '06-board', `lien-${String(i + 1).padStart(2, '0')}`, [`[data-lien="${l}"]`]);
  const haut = await marquer(p, '.pointer-events-none.absolute.inset-x-0.top-0', null, 'barre-haut');
  const bas = await marquer(p, '[role="toolbar"][aria-label="Créer"]', null, 'barre-bas');
  await exporter(p, '06-board', 'interface', [haut, bas, '[role="toolbar"][aria-label="Créer"] ~ button', 'nav[aria-label="Navigation principale"]', 'div[class*="top-1/2"][class*="flex-col"]']);

  // 07 Réseau
  await aller('/reseau');
  await exporter(p, '07-reseau', 'ecran-contacts');
  const lignes = await p.evaluate(() => [...document.querySelectorAll('main li')].length);
  for (let i = 1; i <= lignes; i++) await exporter(p, '07-reseau', `contact-${String(i).padStart(2, '0')}`, [`main ul > li:nth-child(${i})`]);
  await aller('/reseau?vue=envois');
  await exporter(p, '07-reseau', 'ecran-envois');
  const nEnvois = await p.evaluate(() => document.querySelectorAll('main ul > li').length);
  for (let i = 1; i <= nEnvois; i++) {
    await exporter(p, '07-reseau', `envoi-${String(i).padStart(2, '0')}`, [`main ul > li:nth-child(${i}) a > span:first-child`]);
    await p.evaluate((i) => { document.querySelector(`main ul > li:nth-child(${i}) a > span:last-child`).textContent = 'Envoyé'; }, i);
    await exporter(p, '07-reseau', `envoi-${String(i).padStart(2, '0')}-statut-envoye`, [`main ul > li:nth-child(${i}) a > span:last-child`]);
    await p.evaluate((i) => { const s = document.querySelector(`main ul > li:nth-child(${i}) a > span:last-child`); s.dataset.avant = s.textContent; s.textContent = 'Écouté'; }, i);
    await exporter(p, '07-reseau', `envoi-${String(i).padStart(2, '0')}-statut-ecoute`, [`main ul > li:nth-child(${i}) a > span:last-child`]);
    await p.evaluate((i) => { const s = document.querySelector(`main ul > li:nth-child(${i}) a > span:last-child`); s.textContent = 'Envoyé'; }, i);
  }
  await aller('/reseau/' + ids.contact);
  await exporter(p, '07-reseau', 'ecran-contact-lina');

  // 08 Parcours et checklist
  await aller('/parcours');
  await exporter(p, '08-objectifs', 'parcours-debut');
  await p.evaluate(() => document.querySelectorAll('main [role="progressbar"] > span').forEach((s) => { s.dataset.cls = s.className; s.className = s.className.replace(/bg-(accent|texte)\b/, 'bg-filet'); }));
  await exporter(p, '08-objectifs', 'barre-vide', ['main [role="progressbar"]']);
  await p.evaluate(() => document.querySelectorAll('main [role="progressbar"] > span').forEach((s) => { s.className = s.dataset.cls; }));
  const nEtapes = await p.evaluate(() => document.querySelectorAll('main [role="progressbar"] > span').length);
  await p.evaluate(async () => {
    const pa = await import('/ctrl.app/src/features/parcours/actions.ts');
    for (const e of (await pa.lireParcours()).etapes) if (e.statut !== 'validee') await pa.validerEtape(e);
  });
  await p.waitForTimeout(600);
  for (let i = 1; i <= nEtapes; i++) await exporter(p, '08-objectifs', `segment-${String(i).padStart(2, '0')}`, [`main [role="progressbar"] > span:nth-child(${i})`]);
  await p.evaluate(async () => {
    const pa = await import('/ctrl.app/src/features/parcours/actions.ts');
    const { etapes } = await pa.lireParcours();
    for (const e of etapes.slice(4)) await pa.rouvrirEtape(e);
  });
  await p.waitForTimeout(600);
  await exporter(p, '08-objectifs', 'parcours-avance');
  const nLi = await p.evaluate(() => document.querySelectorAll('main ol > li').length);
  for (let i = 1; i <= Math.min(nLi, 6); i++) await exporter(p, '08-objectifs', `etape-${String(i).padStart(2, '0')}`, [`main ol > li:nth-child(${i})`]);
  await aller('/sorties/' + ids.sortie);
  await exporter(p, '08-objectifs', 'checklist-sortie-ecran');
  const cases = await p.evaluate(() => document.querySelectorAll('main [role="checkbox"]').length);
  for (let i = 0; i < Math.min(cases, 6); i++) {
    const sel = `main ul > li:nth-child(${i + 1})`;
    const etat = () => p.getAttribute(`${sel} [role="checkbox"]`, 'aria-checked');
    const auto = await p.getAttribute(`${sel} [role="checkbox"]`, 'disabled');
    let decalage;
    if ((await etat()) !== 'true') {
      decalage = await exporter(p, '08-objectifs', `checklist-${String(i + 1).padStart(2, '0')}-vide`, [sel]);
      if (auto === null) { await p.click(`${sel} [role="checkbox"]`); await p.waitForTimeout(400); }
    }
    // Même décalage que l’état vide : les deux versions se superposent exactement.
    if ((await etat()) === 'true') await exporter(p, '08-objectifs', `checklist-${String(i + 1).padStart(2, '0')}-cochee`, [sel], decalage);
  }
  await exporter(p, '08-objectifs', 'checklist-sortie-cochee');

  // 09 Publier : écran de la sortie
  await exporter(p, '09-publier', 'ecran-sortie');

  await b.close();
  fs.writeFileSync(path.join(SORTIE, 'liste.txt'), liste.join('\n') + '\n');
  console.log(liste.length, 'éléments');
})();
