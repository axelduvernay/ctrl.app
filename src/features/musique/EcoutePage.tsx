import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { Bouton } from "@/components/Bouton";
import { FormeOnde } from "@/components/FormeOnde";
import { Icone } from "@/components/Icone";
import { Logo } from "@/components/Logo";
import { lireEcoute } from "@/data/remote/partage";
import { duree } from "@/lib/format";

type Etat =
  | { type: "chargement" }
  | { type: "introuvable" }
  | { type: "pret"; titre: string; artiste: string | null; son: string; cover: string | null; pics: number[] | null; total: number; telechargement: boolean; nomFichier: string };

/** Page d’écoute d’un lien partagé : ouverte par n’importe qui, sans compte. */
export function EcoutePage() {
  const { id = "" } = useParams();
  const [etat, setEtat] = useState<Etat>({ type: "chargement" });
  const audio = useRef<HTMLAudioElement>(null);
  const [lecture, setLecture] = useState(false);
  const [position, setPosition] = useState(0);

  useEffect(() => {
    let urls: string[] = [];
    void lireEcoute(id)
      .then((r) => {
        if (!r) return setEtat({ type: "introuvable" });
        const son = URL.createObjectURL(r.son);
        const cover = r.cover ? URL.createObjectURL(r.cover) : null;
        urls = [son, ...(cover ? [cover] : [])];
        const extension = r.son.type.includes("wav") ? ".wav" : r.son.type.includes("mpeg") ? ".mp3" : "";
        setEtat({
          type: "pret",
          titre: r.lien.titre,
          artiste: r.lien.artiste,
          son,
          cover,
          pics: r.lien.pics,
          total: r.lien.duree ?? 0,
          telechargement: r.lien.telechargement,
          nomFichier: `${r.lien.titre}${extension}`,
        });
        document.title = `${r.lien.titre} · ctrl.app`;
      })
      .catch(() => setEtat({ type: "introuvable" }));
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [id]);

  const total = etat.type === "pret" ? etat.total || audio.current?.duration || 0 : 0;

  return (
    <main className="flex min-h-dvh flex-col bg-fond px-5 pt-[calc(24px+env(safe-area-inset-top))] pb-10 md:px-8 md:pt-10">
      <a href={import.meta.env.BASE_URL} aria-label="ctrl.app">
        <Logo taille={20} />
      </a>
      <div className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center gap-8 py-12">
        {etat.type === "chargement" && <p className="text-texte-2">Chargement…</p>}
        {etat.type === "introuvable" && (
          <div className="flex flex-col gap-2">
            <p className="text-[22px]">Ce lien ne marche plus.</p>
            <p className="text-texte-2">Le morceau a été rendu privé, ou le lien a été changé.</p>
          </div>
        )}
        {etat.type === "pret" && (
          <>
            <div className="aspect-square w-full max-w-[320px] self-center overflow-hidden rounded-28 border border-filet bg-surface">
              {etat.cover ? (
                <img src={etat.cover} alt="" className="size-full object-cover" />
              ) : (
                <span className="flex size-full items-center justify-center text-texte-2">
                  <Icone nom="musique" taille={48} />
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1 text-center">
              <h1 className="text-page">{etat.titre}</h1>
              {etat.artiste && <p className="text-texte-2">{etat.artiste}</p>}
            </div>
            <audio
              ref={audio}
              src={etat.son}
              preload="metadata"
              onPlay={() => setLecture(true)}
              onPause={() => setLecture(false)}
              onEnded={() => setLecture(false)}
              onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
            />
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => (audio.current?.paused ? void audio.current.play() : audio.current?.pause())}
                aria-label={lecture ? "Pause" : "Écouter"}
                className="flex size-14 shrink-0 items-center justify-center rounded-full bg-inverse text-sur-inverse"
              >
                <Icone nom={lecture ? "pause" : "lecture"} taille={22} />
              </button>
              <FormeOnde
                pics={etat.pics}
                avance={total ? position / total : 0}
                hauteur={56}
                libelle={etat.titre}
                onAller={(r) => {
                  if (!audio.current || !total) return;
                  audio.current.currentTime = r * total;
                  setPosition(r * total);
                }}
              />
            </div>
            <div className="flex items-center justify-between text-libelle text-texte-2 tabular-nums">
              <span>
                {duree(position)} / {duree(total)}
              </span>
              {etat.telechargement && (
                <a href={etat.son} download={etat.nomFichier}>
                  <Bouton variante="lien" icone="telecharger" tabIndex={-1}>
                    Télécharger
                  </Bouton>
                </a>
              )}
            </div>
          </>
        )}
      </div>
      <p className="text-center text-libelle text-texte-2">
        Partagé avec{" "}
        <a href={import.meta.env.BASE_URL} className="text-texte underline-offset-4 hover:underline">
          ctrl.app
        </a>
      </p>
    </main>
  );
}
