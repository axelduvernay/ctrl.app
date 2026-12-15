/* Textes du parcours : à relire et modifier librement.
   Chaque étape = un titre, une explication courte (2-3 phrases) et un bouton
   vers l’action concernée dans l’app. Le suivi porte sur les étapes de
   publication, jamais sur la qualité du son.

   Règles d’écriture : tutoiement, apostrophes ’, guillemets « », pas de tiret
   long. */

import type { CasParcours } from "@/types";
import { fr } from "./typo";

export interface ContenuEtape {
  titre: string;
  explication: string;
  /** Absent pour une étape ajoutée à la main. */
  action?: { libelle: string; vers: string };
}

export const etapes = {
  /* ---------- Étapes ajoutées selon les réponses ---------- */

  "premiere-maquette": {
    titre: "Finir une première maquette",
    explication: "Pas besoin d’un morceau fini : une maquette qui tient debout suffit pour démarrer. Importe-la dans Musique.",
    action: { libelle: "Importer un son", vers: "/musique" },
  },
  "prochain-son": {
    titre: "Préparer ton prochain son",
    explication: "Avance un nouveau morceau jusqu’à la maquette : c’est lui qui portera ta prochaine sortie. Importe-le dans Musique.",
    action: { libelle: "Importer un son", vers: "/musique" },
  },
  "envoyer-prods": {
    titre: "Envoyer tes prods à des artistes",
    explication: "Choisis trois à cinq prods et envoie-les à des artistes avec qui tu aimerais bosser, avec un mail court. Relance une semaine après.",
    action: { libelle: "Écrire un mail", vers: "/reseau/envoi" },
  },
  "ouvrir-reseau": {
    titre: "Choisir un réseau pour parler de tes sons",
    explication: "Un seul suffit pour commencer : celui où tu passes déjà du temps. Tu y posteras l’extrait et la cover avant la sortie.",
    action: { libelle: "Voir le calendrier", vers: "/sorties" },
  },
  "poster-regulier": {
    titre: "Poster chaque semaine",
    explication: "Un post par semaine, même court : un extrait, une session, une cover. Planifie les trois prochains dans le calendrier.",
    action: { libelle: "Planifier des posts", vers: "/sorties" },
  },

  /* ---------- Cas A : jamais publié en streaming ---------- */

  "choisir-son": {
    titre: "Choisir le son à sortir",
    explication:
      "Choisis celui qui te ressemble le plus aujourd’hui, même s’il n’est pas parfait. Tout le parcours se fera avec lui.",
    action: { libelle: "Choisir le son", vers: "/musique" },
  },
  "mix-master": {
    titre: "Finaliser le mix et le master",
    explication:
      "Le mix équilibre les pistes, le master règle le volume et le rendu pour les plateformes. Toi-même ou un ingé son. Ajoute ensuite la version finale au morceau.",
    action: { libelle: "Ajouter la version finale", vers: "/musique" },
  },
  cover: {
    titre: "Créer la cover",
    explication:
      "Image carrée d’au moins 3000 × 3000 pixels, sans lien ni logo de marque. Elle sera souvent vue en tout petit : fais simple.",
    action: { libelle: "Importer la cover", vers: "/musique" },
  },
  distributeur: {
    titre: "Choisir un distributeur",
    explication:
      "Le distributeur envoie ton morceau sur Spotify, Deezer, Apple Music… et te reverse tes revenus. Les plus courants : DistroKid, TuneCore, Amuse, LANDR. Compare le prix (à l’année ou par sortie) et la part qu’ils gardent.",
    action: { libelle: "Voir la checklist de sortie", vers: "/sorties" },
  },
  metadonnees: {
    titre: "Renseigner les métadonnées",
    explication:
      "Titre, artistes, crédits, genre et code ISRC. Elles servent à te retrouver et à te payer : vérifie-les. Pas d’ISRC ? Ton distributeur te le fournit.",
    action: { libelle: "Renseigner les métadonnées", vers: "/sorties" },
  },
  "date-sortie": {
    titre: "Fixer la date de sortie",
    explication:
      "Prévois trois à quatre semaines entre l’envoi au distributeur et la sortie : c’est le délai pour être proposé aux playlists.",
    action: { libelle: "Fixer la date", vers: "/sorties" },
  },
  "contenu-reseaux": {
    titre: "Planifier le contenu réseaux",
    explication:
      "Quelques posts avant la sortie (extrait, cover, coulisses) et quelques-uns après. Planifie-les dans le calendrier, sur les réseaux où tu es déjà.",
    action: { libelle: "Planifier un post", vers: "/sorties" },
  },
  "publier-stats": {
    titre: "Publier et suivre les stats",
    explication:
      "Le jour J, partage le lien autour de toi et sur tes réseaux. Ensuite, regarde les écoutes et les abonnés pour voir ce qui a marché. Spotify for Artists s’ouvre après ta première sortie.",
    action: { libelle: "Connecter tes comptes", vers: "/reglages" },
  },

  /* ---------- Cas B : publie déjà ---------- */

  "rythme-regulier": {
    titre: "Sortir à un rythme régulier",
    explication:
      "Fixe-toi un rythme tenable, par exemple un son toutes les six à huit semaines, et pose les prochaines dates dans le calendrier.",
    action: { libelle: "Ouvrir le calendrier", vers: "/sorties" },
  },
  playlists: {
    titre: "Proposer ses morceaux aux playlists",
    explication:
      "Propose ton morceau aux playlists éditoriales depuis Spotify for Artists, au moins sept jours avant la sortie. Pour les playlists indépendantes : un mail court au curateur, avec un lien d’écoute.",
    action: { libelle: "Préparer un envoi", vers: "/reseau" },
  },
  "stats-sorties": {
    titre: "Suivre les stats après chaque sortie",
    explication:
      "Une semaine puis un mois après chaque sortie : écoutes, sauvegardes, nouveaux abonnés. Compare tes sorties entre elles.",
    action: { libelle: "Connecter tes comptes", vers: "/reglages" },
  },
  "developper-reseau": {
    titre: "Développer son réseau : collabs, envois",
    explication:
      "Note tes contacts, ce que tu leur as envoyé, et relance.",
    action: { libelle: "Voir tes contacts", vers: "/reseau" },
  },
} satisfies Record<string, ContenuEtape>;

export type CleEtape = keyof typeof etapes;

/** Ordre des étapes et titre du parcours selon le point de départ. */
export const parcoursParCas: Record<CasParcours, { titre: string; etapes: CleEtape[] }> = {
  A: {
    titre: "Sortir ton premier son",
    etapes: [
      "choisir-son",
      "mix-master",
      "cover",
      "distributeur",
      "metadonnees",
      "date-sortie",
      "contenu-reseaux",
      "publier-stats",
    ],
  },
  B: {
    titre: "Installer ton rythme",
    etapes: ["rythme-regulier", "playlists", "stats-sorties", "developper-reseau"],
  },
};

/** Contenu affiché d’une étape : le texte proposé, ou celui réécrit par
    l’artiste s’il l’a modifié. */
export function contenuDe(etape: { cle: string; titrePerso?: string | null; explicationPerso?: string | null }): ContenuEtape {
  const base = contenuEtape(etape.cle);
  return {
    titre: fr(etape.titrePerso?.trim() || base?.titre || "Étape"),
    explication: fr(etape.explicationPerso?.trim() || base?.explication || ""),
    action: base?.action,
  };
}

export function contenuEtape(cle: string): ContenuEtape | undefined {
  const c = (etapes as Record<string, ContenuEtape>)[cle];
  return c && { ...c, titre: fr(c.titre), explication: fr(c.explication) };
}
