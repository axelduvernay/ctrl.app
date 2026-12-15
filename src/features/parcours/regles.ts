/* Règles de génération du parcours : simples, lisibles, sans IA.
   Entrée : toutes les réponses au questionnaire. Sortie : le cas (A ou B),
   le titre et les étapes, chacune avec la raison de sa présence quand elle
   vient d’une réponse précise. */

import { parcoursParCas, type CleEtape } from "@/content/parcours";
import type { CasParcours, DejaPublie, Etape, Profil } from "@/types";

export type Reponses = Pick<Profil, "role" | "sonsEnStock" | "dejaPublie" | "distributeur" | "reseaux" | "objectifs">;

export interface EtapeGeneree {
  cle: CleEtape;
  /** Pourquoi elle est là (null pour les étapes de base du parcours). */
  raison: string | null;
  /** Déjà faite d’après les réponses (ex. distributeur déjà choisi). */
  faite: boolean;
}

/** Cas B dès que l’artiste publie déjà en streaming ; sinon cas A. */
export function casDepuis(dejaPublie: DejaPublie): CasParcours {
  return dejaPublie === "streaming" ? "B" : "A";
}

export function genererParcours(r: Reponses): { cas: CasParcours; titre: string; etapes: EtapeGeneree[] } {
  const cas = casDepuis(r.dejaPublie);
  const beatmaker = r.role === "beatmaker";
  const veut = (o: Reponses["objectifs"][number]) => r.objectifs.includes(o);
  const liste: EtapeGeneree[] = parcoursParCas[cas].etapes.map((cle) => ({ cle, raison: null, faite: false }));
  const indice = (cle: CleEtape) => liste.findIndex((e) => e.cle === cle);
  // Ajoute l’étape ; si elle est déjà dans le parcours de base, elle prend la raison.
  const inserer = (cle: CleEtape, raison: string, position: number) => {
    const i = indice(cle);
    if (i === -1) liste.splice(Math.max(0, Math.min(position, liste.length)), 0, { cle, raison, faite: false });
    else liste[i]!.raison ??= raison;
  };
  const ajouter = (cle: CleEtape, raison: string) => inserer(cle, raison, liste.length);

  // Rien en stock : d’abord un son à sortir.
  if (r.sonsEnStock === 0) inserer(cas === "A" ? "premiere-maquette" : "prochain-son", "Tu n’as pas encore de son en stock", 0);

  // Pas encore de réseau : en choisir un, à la place de la planification de posts.
  const iContenu = indice("contenu-reseaux");
  if (r.reseaux.length === 0 && iContenu !== -1) liste[iContenu] = { cle: "ouvrir-reseau", raison: "Tu n’es encore sur aucun réseau", faite: false };

  // Beatmaker, ou envie de développer son réseau : envoyer ses prods tôt.
  if (beatmaker) inserer("envoyer-prods", "Tu es beatmaker : tes prods circulent par les artistes", cas === "A" ? indice("mix-master") + 1 : 1);
  else if (r.role === "les-deux" && veut("developper-reseau")) ajouter("envoyer-prods", "Tu fais aussi des prods et tu veux développer ton réseau");

  // Objectifs choisis.
  if (veut("grandir-reseaux")) ajouter("poster-regulier", "Tu veux faire grandir tes réseaux");
  if (veut("sortir-regulierement")) ajouter("rythme-regulier", "Tu veux sortir plus régulièrement");
  if (veut("developper-reseau")) ajouter("developper-reseau", "Tu veux développer ton réseau");

  // Réponses qui valent une étape déjà faite.
  for (const e of liste) {
    if (e.cle === "distributeur" && r.distributeur === "oui") {
      e.faite = true;
      e.raison = "Tu as déjà un distributeur";
    }
  }

  const titre =
    cas === "B" ? parcoursParCas.B.titre : r.dejaPublie === "soundcloud-youtube" ? "Passer au streaming" : beatmaker ? "Sortir ta première prod" : parcoursParCas.A.titre;
  return { cas, titre, etapes: liste };
}

/** Le niveau est le numéro de l’étape en cours (1 au départ). Il monte d’un
    cran à chaque étape validée ; parcours terminé = nombre d’étapes + 1. */
export function niveauDepuis(etapes: Pick<Etape, "statut">[]): number {
  return etapes.filter((e) => e.statut === "validee").length + 1;
}

/** Numéro sur deux chiffres, comme « 02 ». */
export function deuxChiffres(n: number): string {
  return String(n).padStart(2, "0");
}
