import { useEffect } from "react";
import { depots } from "@/data";
import { verifierParcours } from "@/features/parcours/auto";
import { useUi } from "@/stores/ui";

/** Ce qui peut faire avancer le parcours. Les étapes en font partie (choix
    du son) : une vérification qui ne valide rien n’écrit rien, donc pas de boucle. */
const SURVEILLEES = new Set(["morceaux", "versions", "sorties", "postsReseaux", "envois", "contacts", "etapes"]);

/** Sans écran : vérifie le parcours après chaque changement utile et
    annonce les étapes validées par l’app. */
export function SuiviParcours() {
  useEffect(() => {
    let minuteur: ReturnType<typeof setTimeout> | undefined;
    const verifier = () =>
      void verifierParcours().then((titres) => {
        if (!titres.length) return;
        const texte = titres.length === 1 ? `Étape validée : ${titres[0]}` : `${titres.length} étapes validées`;
        useUi.getState().annoncer(texte, { vers: "/parcours", libelle: "Voir" });
      });
    verifier();
    const desabonner = depots.abonner((collection) => {
      if (!SURVEILLEES.has(collection)) return;
      clearTimeout(minuteur);
      minuteur = setTimeout(verifier, 400);
    });
    return () => {
      clearTimeout(minuteur);
      desabonner();
    };
  }, []);
  return null;
}
