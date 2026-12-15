import { Link } from "react-router";
import { EnTete } from "@/components/EnTete";
import { fr } from "@/content/typo";

/** Distribution depuis l’app : prévue, pas encore là. Aucune fausse
    fonctionnalité : on explique et on renvoie vers la checklist. */
export function DistributionPage() {
  return (
    <div className="flex flex-col gap-12">
      <EnTete surtitre="Bientôt" titre="Distribution" retour={[{ libelle: "Sorties", vers: "/sorties" }]} />
      <div className="flex max-w-[640px] flex-col gap-6 text-texte-2">
        <p className="text-[22px] leading-snug text-texte">
          {fr("À terme, tu pourras envoyer ton morceau sur les plateformes sans quitter ctrl.app.")}
        </p>
        <p>
          {fr(
            "Pour l’instant, la sortie passe par un distributeur (DistroKid, TuneCore, Amuse, LANDR…) : il envoie ton morceau sur les plateformes et te reverse tes revenus.",
          )}
        </p>
        <Link to="/sorties" className="self-start text-texte underline-offset-4 hover:underline">
          Voir mes sorties
        </Link>
      </div>
    </div>
  );
}
