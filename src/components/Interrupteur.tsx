/** Interrupteur oui / non, avec son libellé et une précision. */
export function Interrupteur({ libelle, detail, actif, onChange, desactive = false }: { libelle: string; detail?: string; actif: boolean; onChange(v: boolean): void; desactive?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      disabled={desactive}
      onClick={() => onChange(!actif)}
      className="flex w-full items-center justify-between gap-4 rounded-18 border border-filet px-5 py-4 text-left transition-colors duration-150 hover:bg-fond disabled:opacity-40"
    >
      <span className="flex flex-col">
        <span>{libelle}</span>
        {detail && <span className="text-libelle text-texte-2">{detail}</span>}
      </span>
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-150 ${actif ? "bg-inverse" : "bg-filet"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full transition-all duration-150 ${actif ? "left-[18px] bg-sur-inverse" : "left-0.5 bg-texte-2"}`} />
      </span>
    </button>
  );
}
