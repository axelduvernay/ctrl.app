/* Partage d’un morceau par lien (comme Untitled). Le son doit être en ligne :
   il passe par la synchronisation, puis le lien est publié dans la table
   « partages ». La page /ecoute/<id> le lit sans compte. */

import { depots } from "@/data/depots";
import { useCompte } from "@/stores/compte";
import type { Fichier, Morceau } from "@/types";
import type { PartageDistant } from "./distant";
import { serveur, synchroniser } from "./sync";

export const adresseEcoute = (id: string) => `${location.origin}${import.meta.env.BASE_URL}ecoute/${id}`;

/** La version validée si elle existe, sinon la plus récente. */
async function versionPartagee(morceau: Morceau) {
  const versions = (await depots.versions.trouver("morceauId", morceau.id)).sort((a, b) => b.numero - a.numero);
  return versions.find((v) => v.id === morceau.versionValideeId) ?? versions[0];
}

const chemin = (f: Fichier | undefined) => (f as (Fichier & { chemin?: string }) | undefined)?.chemin ?? null;

/** Crée le lien, ou le met à jour (nouvelle version, téléchargement…).
    « nouveauLien » coupe l’ancien lien et en crée un autre. */
export async function publierMorceau(morceau: Morceau, options: { telechargement?: boolean; nouveauLien?: boolean } = {}) {
  if (!useCompte.getState().session) throw new Error("Connecte-toi pour partager un lien.");
  const version = await versionPartagee(morceau);
  if (!version) throw new Error("Ce morceau n’a pas encore de son.");
  await synchroniser(); // le son et la cover partent en ligne
  const son = await depots.fichiers.obtenir(version.fichierId);
  const cover = morceau.coverFichierId ? await depots.fichiers.obtenir(morceau.coverFichierId) : undefined;
  if (!chemin(son)) throw new Error("Le son n’est pas encore en ligne. Vérifie ta connexion et réessaie.");

  const d = await serveur();
  const telechargement = options.telechargement ?? morceau.partage?.telechargement ?? false;
  if (options.nouveauLien && morceau.partage) await couper(morceau.partage.id);
  const id = !morceau.partage || options.nouveauLien ? crypto.randomUUID() : morceau.partage.id;
  const [profil] = await depots.profils.lister();
  const lien: PartageDistant = {
    id,
    actif: true,
    telechargement,
    titre: morceau.titre,
    artiste: profil?.nomArtiste ?? null,
    audio: chemin(son)!,
    cover: chemin(cover),
    duree: son?.duree ?? null,
    pics: son?.pics ?? null,
  };
  await d.publierPartage(lien);
  await depots.morceaux.modifier(morceau.id, { partage: { id, telechargement } });
  return adresseEcoute(id);
}

/** Coupe le lien : la page d’écoute et les fichiers ne sont plus lisibles. */
async function couper(id: string) {
  const d = await serveur();
  const ancien = await d.lirePartage(id).catch(() => null);
  if (ancien) await d.publierPartage({ ...ancien, actif: false });
}

export async function rendrePrive(morceau: Morceau) {
  if (morceau.partage) await couper(morceau.partage.id);
  await depots.morceaux.modifier(morceau.id, { partage: null });
}

/** Page d’écoute : le lien et ses fichiers, lus sans compte. */
export async function lireEcoute(id: string) {
  const d = await serveur();
  const lien = await d.lirePartage(id);
  if (!lien) return null;
  const [son, cover] = await Promise.all([d.lireFichier(lien.audio), lien.cover ? d.lireFichier(lien.cover).catch(() => null) : null]);
  return { lien, son, cover };
}
