import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Bouton } from "@/components/Bouton";
import { Icone } from "@/components/Icone";
import { Interrupteur } from "@/components/Interrupteur";
import { Modale } from "@/components/Modale";
import { depots, useRequete } from "@/data";
import { adresseEcoute, publierMorceau, rendrePrive } from "@/data/remote/partage";
import { fr } from "@/content/typo";
import { useCompte } from "@/stores/compte";
import type { Morceau } from "@/types";
import { Vignette, versionAEcouter } from "./communs";

/** Le navigateur sait-il envoyer un fichier (menu de partage du système) ? */
const peutEnvoyer = typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [new File([""], "son.wav", { type: "audio/wav" })] });

/** Le fichier audio du morceau, nommé d’après son titre. */
async function fichierDe(morceau: Morceau) {
  const version = versionAEcouter(morceau, await depots.versions.trouver("morceauId", morceau.id));
  const f = version && (await depots.fichiers.obtenir(version.fichierId));
  if (!f) return null;
  const extension = f.nom.match(/\.[^.]+$/)?.[0] ?? "";
  return new File([f.blob], `${morceau.titre}${extension}`, { type: f.type });
}

/** « Télécharger » enregistre le fichier sur l’appareil ; « Envoyer » ouvre le
    menu de partage du système (AirDrop, Messages, Instagram…). */
export async function exporterFichier(morceau: Morceau, mode: "telecharger" | "envoyer") {
  const fichier = await fichierDe(morceau);
  if (!fichier) return;
  if (mode === "envoyer" && peutEnvoyer) return void (await navigator.share({ files: [fichier], title: morceau.titre }).catch(() => {}));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(fichier);
  a.download = fichier.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Boutons d’export, sans compte comme avec. */
function Export({ morceau }: { morceau: Morceau }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Bouton variante="contour" icone="telecharger" onClick={() => void exporterFichier(morceau, "telecharger")}>
        Télécharger le fichier
      </Bouton>
      {peutEnvoyer && (
        <Bouton variante="contour" icone="partager" onClick={() => void exporterFichier(morceau, "envoyer")}>
          Envoyer…
        </Bouton>
      )}
    </div>
  );
}

/** Partager un morceau, comme Untitled : un lien d’écoute public (avec ou sans
    téléchargement), qu’on peut renouveler ou couper. Sans compte : le fichier. */
export function PartageMorceau({ morceau: initial, ouverte, onFermer }: { morceau: Morceau; ouverte: boolean; onFermer(): void }) {
  // Toujours la version à jour (le lien change pendant que la fenêtre est ouverte).
  const { donnees: aJour } = useRequete(() => depots.morceaux.obtenir(initial.id), [initial.id]);
  const morceau = aJour ?? initial;
  const session = useCompte((c) => c.session);
  const [attente, setAttente] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const lien = morceau.partage ? adresseEcoute(morceau.partage.id) : null;

  async function agir(action: () => Promise<unknown>, reussite?: string) {
    setAttente(true);
    setErreur(null);
    try {
      await action();
      if (reussite) setMessage(reussite);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Le partage n’a pas marché.");
    } finally {
      setAttente(false);
    }
  }

  // À l’ouverture, le lien prend la dernière version, le titre et la cover.
  useEffect(() => {
    setMessage(null);
    setErreur(null);
    if (ouverte && session && morceau.partage) void publierMorceau(morceau).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouverte]);

  const copier = async () => {
    if (!lien) return;
    await navigator.clipboard.writeText(lien).catch(() => {});
    setMessage("Lien copié.");
  };
  const partager = navigator.share ? () => void navigator.share({ title: morceau.titre, url: lien ?? undefined }).catch(() => {}) : null;

  return (
    <Modale
      ouverte={ouverte}
      titre="Partager"
      onFermer={onFermer}
      actions={
        lien ? (
          <>
            {partager && (
              <Bouton variante="contour" icone="partager" onClick={partager}>
                Partager
              </Bouton>
            )}
            <Bouton icone="lien" onClick={() => void copier()}>
              Copier le lien
            </Bouton>
          </>
        ) : session ? (
          <Bouton icone="lien" disabled={attente} onClick={() => void agir(() => publierMorceau(morceau), "Lien créé.")}>
            {attente ? "Mise en ligne…" : "Créer un lien d’écoute"}
          </Bouton>
        ) : undefined
      }
    >
      <div className="flex items-center gap-4">
        <Vignette fichierId={morceau.coverFichierId} taille={56} arrondi="rounded-12" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-[18px]">{morceau.titre}</span>
          <span className="flex items-center gap-1.5 text-libelle text-texte-2">
            <Icone nom={lien ? "public" : "prive"} taille={14} />
            {lien ? "Lien public : toute personne qui a le lien peut écouter" : "Privé"}
          </span>
        </div>
      </div>

      {!session && (
        <div className="flex flex-col gap-4">
          <p className="text-texte-2">
            {fr("Pour un lien d’écoute, ton son doit être en ligne : connecte-toi dans ")}
            <Link to="/reglages" onClick={onFermer} className="text-texte underline-offset-4 hover:underline">
              Réglages
            </Link>
            .
          </p>
          <Export morceau={morceau} />
        </div>
      )}

      {session && lien && (
        <div className="flex flex-col gap-3">
          <p className="truncate rounded-12 bg-fond px-4 py-3 text-libelle text-texte-2 select-all">{lien}</p>
          <Interrupteur
            libelle="Autoriser le téléchargement"
            detail="La personne peut récupérer le fichier audio"
            actif={!!morceau.partage?.telechargement}
            desactive={attente}
            onChange={(telechargement) => void agir(() => publierMorceau(morceau, { telechargement }))}
          />
          <div className="flex flex-col rounded-18 border border-filet">
            <button
              type="button"
              disabled={attente}
              onClick={() => void agir(() => publierMorceau(morceau, { nouveauLien: true }), "Nouveau lien créé : l’ancien ne marche plus.")}
              className="flex items-center gap-3 px-5 py-4 text-left hover:bg-fond disabled:opacity-40"
            >
              <Icone nom="nouveauLien" taille={18} className="text-texte-2" />
              Nouveau lien
            </button>
            <button
              type="button"
              onClick={() => void exporterFichier(morceau, "telecharger")}
              className="flex items-center gap-3 border-t border-filet px-5 py-4 text-left hover:bg-fond"
            >
              <Icone nom="telecharger" taille={18} className="text-texte-2" />
              Télécharger le fichier
            </button>
            <button
              type="button"
              disabled={attente}
              onClick={() => void agir(() => rendrePrive(morceau), "Le morceau est privé : le lien ne marche plus.")}
              className="flex items-center gap-3 border-t border-filet px-5 py-4 text-left hover:bg-fond disabled:opacity-40"
            >
              <Icone nom="prive" taille={18} className="text-texte-2" />
              Rendre privé
            </button>
          </div>
        </div>
      )}

      {session && !lien && (
        <div className="flex flex-col gap-4">
          <p className="text-texte-2">{fr("Crée un lien : la personne écoute dans son navigateur, sans compte.")}</p>
          <Export morceau={morceau} />
        </div>
      )}
      {erreur && <p role="alert" className="text-libelle text-texte-2">{fr(erreur)}</p>}
      {message && <p role="status" className="text-libelle text-texte-2">{fr(message)}</p>}
    </Modale>
  );
}
