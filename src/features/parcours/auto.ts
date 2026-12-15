/* Validation automatique : l’app regarde ce que l’artiste a fait (cover
   importée, date fixée, posts planifiés…) et valide l’étape correspondante.
   Elle ne dévalide jamais, et ne revalide pas une étape rouverte à la main. */

import { depots } from "@/data";
import { contenuDe } from "@/content/parcours";
import { jourIso } from "@/lib/format";
import { estFait, pointsAutomatiques } from "@/features/sorties/actions";
import type { CleChecklist } from "@/types";
import { lireParcours, recalculer } from "./actions";

/** Ce qui valide chaque étape, dit à l’artiste (« Elle se validera toute seule … »). */
export const CONDITIONS_AUTO: Record<string, string> = {
  "premiere-maquette": "dès que tu importes un son",
  "prochain-son": "dès que tu importes un nouveau son",
  "choisir-son": "quand tu choisis le son sur l’Accueil",
  "mix-master": "quand tu valides la version finale du son",
  cover: "quand tu importes la cover du son",
  distributeur: "quand tu le coches dans la checklist de ta sortie",
  metadonnees: "quand les métadonnées de ta sortie sont remplies",
  "date-sortie": "quand ta sortie a une date",
  "contenu-reseaux": "quand tu planifies un post pour ta sortie",
  "ouvrir-reseau": "quand tu planifies ton premier post",
  "poster-regulier": "quand trois posts sont planifiés",
  "publier-stats": "quand le son passe au statut Sorti",
  "envoyer-prods": "quand tu envoies un mail avec des prods",
  "developper-reseau": "quand tu as trois contacts",
  "rythme-regulier": "quand deux prochaines sorties sont datées",
};

/** Ce que l’app constate, étape par étape (texte affiché, ou false). */
async function constats(): Promise<Record<string, string | false>> {
  const { parcours, etapes } = await lireParcours();
  if (!parcours) return {};
  const [morceaux, versions, sorties, posts, envois, contacts] = await Promise.all([
    depots.morceaux.lister(),
    depots.versions.lister(),
    depots.sorties.lister(),
    depots.postsReseaux.lister(),
    depots.envois.lister(),
    depots.contacts.lister(),
  ]);
  const son = morceaux.find((m) => m.id === etapes.find((e) => e.morceauId)?.morceauId);
  const sortie = son && sorties.find((s) => s.morceauId === son.id);
  const auto = sortie ? pointsAutomatiques(sortie, son, posts) : {};
  const coche = (cle: CleChecklist) => !!sortie && estFait(sortie, cle, auto);
  const depuis = parcours.createdAt;
  const aujourdHui = jourIso();

  return {
    "premiere-maquette": versions.length > 0 && "Un son importé",
    "prochain-son": versions.some((v) => v.createdAt > depuis) && "Un nouveau son importé",
    "choisir-son": !!son && `Son choisi : ${son.titre}`,
    "mix-master": (!!son?.versionValideeId || coche("mix-master") || son?.statut === "pret" || son?.statut === "sorti") && "Version finale validée",
    cover: (!!son?.coverFichierId || coche("cover")) && "Cover importée",
    distributeur: coche("distributeur") && "Distributeur coché dans ta sortie",
    metadonnees: coche("metadonnees") && "Métadonnées remplies",
    "date-sortie": !!sortie?.date && "Date de sortie fixée",
    "contenu-reseaux": coche("contenus-reseaux") && "Posts planifiés pour la sortie",
    "ouvrir-reseau": posts.length > 0 && "Premier post planifié",
    "poster-regulier": posts.filter((p) => p.createdAt > depuis).length >= 3 && "Trois posts planifiés",
    "publier-stats": son?.statut === "sorti" && "Morceau sorti",
    "envoyer-prods": envois.some((e) => e.morceauIds.length > 0) && "Prods envoyées",
    "developper-reseau": contacts.length >= 3 && "Trois contacts dans ton réseau",
    "rythme-regulier": sorties.filter((s) => s.date && s.date >= aujourdHui).length >= 2 && "Deux prochaines sorties datées",
  };
}

let enCours: Promise<string[]> | null = null;

/** Valide les étapes dont l’app constate qu’elles sont faites. Renvoie les
    titres des étapes validées à l’instant. */
export function verifierParcours(): Promise<string[]> {
  enCours ??= (async () => {
    const { parcours, etapes } = await lireParcours();
    if (!parcours) return [];
    const vu = await constats();
    const validees: string[] = [];
    const maintenant = new Date().toISOString();
    for (const e of etapes) {
      const constat = vu[e.cle];
      if (e.statut === "validee" || e.autoIgnoree || !constat) continue;
      await depots.etapes.modifier(e.id, { statut: "validee", valideeAt: maintenant, valideeAuto: constat });
      validees.push(contenuDe(e).titre);
    }
    if (validees.length) await recalculer(parcours.id);
    return validees;
  })().finally(() => (enCours = null));
  return enCours;
}
