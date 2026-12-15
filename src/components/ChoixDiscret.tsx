import { Icone } from "./Icone";
import { MenuDeroulant } from "./MenuDeroulant";

interface Props<T extends string> {
  /** Ce qu’on règle (« Type », « Statut ») : lu par les lecteurs d’écran. */
  libelle: string;
  valeur: T;
  options: readonly { valeur: T; libelle: string; couleur?: string }[];
  onChange(valeur: T): void;
}

/** Réglage secondaire affiché comme un petit détail : la valeur en texte gris
    (avec sa pastille de couleur s’il y en a une), un menu au clic. */
export function ChoixDiscret<T extends string>({ libelle, valeur, options, onChange }: Props<T>) {
  const actuel = options.find((o) => o.valeur === valeur) ?? options[0]!;
  return (
    <MenuDeroulant
      libelle={libelle}
      elements={options.map((o) => ({ libelle: o.libelle, couleur: o.couleur, actif: o.valeur === valeur, onClick: () => onChange(o.valeur) }))}
      declencheur={(ouvert, basculer) => (
        <button
          type="button"
          onClick={basculer}
          aria-expanded={ouvert}
          aria-label={`${libelle} : ${actuel.libelle}`}
          className="-ml-2 inline-flex h-8 items-center gap-2 rounded-full px-2 text-libelle text-texte-2 transition-colors duration-150 hover:bg-surface hover:text-texte"
        >
          {actuel.couleur && <span aria-hidden className="size-2 rounded-full" style={{ background: actuel.couleur }} />}
          {actuel.libelle}
          <Icone nom="chevronBas" taille={14} />
        </button>
      )}
    />
  );
}
