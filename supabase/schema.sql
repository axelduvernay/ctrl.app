-- ctrl.app : base de données et stockage pour les comptes et la synchronisation.
-- À coller une seule fois dans Supabase → SQL Editor → New query → Run.
-- Le script peut être relancé sans risque.

-- 1. Une seule table : chaque objet de l’app (morceau, contact, board…) est
--    une ligne, rangée par collection. L’app est « local d’abord » : elle
--    envoie ses changements et récupère ceux des autres appareils.
create table if not exists public.objets (
  owner_id   uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  collection text        not null,
  id         uuid        not null,
  donnees    jsonb,
  supprime   boolean     not null default false,
  modifie_le timestamptz not null,
  recu_le    timestamptz not null default now(),
  primary key (owner_id, collection, id)
);

create index if not exists objets_reception on public.objets (owner_id, recu_le);

-- « recu_le » est l’heure du serveur : c’est le repère pour savoir ce qui a
-- changé depuis la dernière synchronisation.
create or replace function public.objets_recu_le() returns trigger
language plpgsql as $$
begin
  new.recu_le := now();
  return new;
end $$;

drop trigger if exists objets_recu_le on public.objets;
create trigger objets_recu_le before insert or update on public.objets
for each row execute function public.objets_recu_le();

-- 2. Sécurité (Row Level Security) : chaque compte ne voit et ne modifie que
--    ses propres lignes. La clé publique de l’app n’ouvre rien d’autre.
alter table public.objets enable row level security;

drop policy if exists "objets : lire les siens" on public.objets;
create policy "objets : lire les siens" on public.objets
  for select using (owner_id = auth.uid());

drop policy if exists "objets : créer les siens" on public.objets;
create policy "objets : créer les siens" on public.objets
  for insert with check (owner_id = auth.uid());

drop policy if exists "objets : modifier les siens" on public.objets;
create policy "objets : modifier les siens" on public.objets
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "objets : supprimer les siens" on public.objets;
create policy "objets : supprimer les siens" on public.objets
  for delete using (owner_id = auth.uid());

-- 3. Stockage des fichiers (audio, covers, images), privé : chaque compte a
--    son dossier, nommé par son identifiant.
insert into storage.buckets (id, name, public)
values ('fichiers', 'fichiers', false)
on conflict (id) do nothing;

drop policy if exists "fichiers : lire les siens" on storage.objects;
create policy "fichiers : lire les siens" on storage.objects
  for select using (bucket_id = 'fichiers' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fichiers : ajouter les siens" on storage.objects;
create policy "fichiers : ajouter les siens" on storage.objects
  for insert with check (bucket_id = 'fichiers' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fichiers : modifier les siens" on storage.objects;
create policy "fichiers : modifier les siens" on storage.objects
  for update using (bucket_id = 'fichiers' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fichiers : supprimer les siens" on storage.objects;
create policy "fichiers : supprimer les siens" on storage.objects
  for delete using (bucket_id = 'fichiers' and (storage.foldername(name))[1] = auth.uid()::text);

-- 4. Partage d’un morceau par lien (comme Untitled). Une ligne par lien.
--    Personne ne peut lister les partages : on lit un lien seulement en
--    connaissant son identifiant, par la fonction lire_partage.
create table if not exists public.partages (
  id             uuid        primary key,
  owner_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  actif          boolean     not null default true,
  telechargement boolean     not null default false,
  titre          text        not null,
  artiste        text,
  audio          text        not null, -- chemin du son dans le stockage « fichiers »
  cover          text,                 -- chemin de la cover, s’il y en a une
  duree          real,
  pics           jsonb,
  modifie_le     timestamptz not null default now()
);

alter table public.partages enable row level security;

drop policy if exists "partages : gérer les siens" on public.partages;
create policy "partages : gérer les siens" on public.partages
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create or replace function public.lire_partage(lien uuid)
returns setof public.partages
language sql stable security definer set search_path = public as $$
  select * from public.partages where id = lien and actif;
$$;
grant execute on function public.lire_partage(uuid) to anon, authenticated;

-- Un fichier se lit sans compte seulement s’il est le son ou la cover d’un
-- lien actif. Les autres fichiers restent privés.
create or replace function public.fichier_partage(chemin text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.partages p where p.actif and (p.audio = chemin or p.cover = chemin));
$$;
grant execute on function public.fichier_partage(text) to anon, authenticated;

drop policy if exists "fichiers : lire ceux partagés" on storage.objects;
create policy "fichiers : lire ceux partagés" on storage.objects
  for select using (bucket_id = 'fichiers' and public.fichier_partage(name));
