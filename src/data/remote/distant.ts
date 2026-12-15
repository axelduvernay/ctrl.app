/* Ce que la synchronisation attend d’un serveur. L’implémentation réelle est
   Supabase (supabase.ts) ; les tests en fournissent une fausse. */

export interface LigneDistante {
  owner_id?: string;
  id: string;
  collection: string;
  donnees: Record<string, unknown> | null;
  supprime: boolean;
  modifie_le: string;
  recu_le?: string;
}

/** Lien d’écoute public d’un morceau (table « partages »). */
export interface PartageDistant {
  id: string;
  actif: boolean;
  telechargement: boolean;
  titre: string;
  artiste: string | null;
  /** Chemin du son, puis de la cover, dans le stockage. */
  audio: string;
  cover: string | null;
  duree: number | null;
  pics: number[] | null;
}

export interface Session {
  uid: string;
  email: string;
}

export interface Distant {
  session(): Promise<Session | null>;
  surSession(rappel: (s: Session | null) => void): void;
  envoyerCode(email: string): Promise<void>;
  verifierCode(email: string, code: string): Promise<Session>;
  deconnecter(): Promise<void>;
  /** Écrit des lignes (création, modification ou suppression). */
  envoyer(lignes: LigneDistante[]): Promise<void>;
  /** Lignes reçues par le serveur après cette date (toutes si null). */
  recevoir(depuis: string | null): Promise<LigneDistante[]>;
  compter(collection: string): Promise<number>;
  deposerFichier(chemin: string, blob: Blob): Promise<void>;
  lireFichier(chemin: string): Promise<Blob>;
  /** Crée ou met à jour un lien (compte connecté). */
  publierPartage(p: PartageDistant): Promise<void>;
  /** Lit un lien actif, sans compte. Null s’il n’existe pas ou plus. */
  lirePartage(id: string): Promise<PartageDistant | null>;
}
