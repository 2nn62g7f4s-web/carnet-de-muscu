-- Carnet de muscu : tables, règles d'accès, invitations et code de secours.
-- Tout le contenu arrive déjà chiffré par l'app : la base ne voit que des textes illisibles.
-- À lancer une seule fois. Peut être relancé sans perte de données.

create schema if not exists prive;
revoke all on schema prive from public, anon;
grant usage on schema prive to authenticated;

create table if not exists public.membres (
  uid uuid primary key references auth.users (id) on delete cascade,
  fondateur boolean not null default false,
  cree timestamptz not null default now()
);

-- Clés de chaque athlète, enveloppées par son mot de passe et par son code de secours
create table if not exists public.cles (
  uid uuid primary key references auth.users (id) on delete cascade,
  par_mdp text not null,
  par_secours text not null,
  preuve_secours text not null,
  groupe text not null
);

create table if not exists public.docs (
  auteur uuid not null references public.membres (uid) on delete cascade,
  chemin text not null check (chemin ~ '^[pg]/[A-Za-z0-9_-]{20,64}$'),
  contenu text check (length(contenu) <= 400000),
  maj timestamptz not null default now(),
  primary key (auteur, chemin)
);
create index if not exists docs_maj on public.docs (maj);

create table if not exists public.invitations (
  jeton text primary key,
  fondateur boolean not null default false,
  cle text,
  cree_par uuid references auth.users (id) on delete cascade,
  expire timestamptz not null,
  utilisee boolean not null default false
);

alter table public.membres enable row level security;
alter table public.cles enable row level security;
alter table public.docs enable row level security;
alter table public.invitations enable row level security;

create or replace function prive.est_membre() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.membres where uid = auth.uid()) $$;
create or replace function prive.est_fondateur() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.membres where uid = auth.uid() and fondateur) $$;
revoke all on function prive.est_membre(), prive.est_fondateur() from public;
grant execute on function prive.est_membre(), prive.est_fondateur() to authenticated;

-- La date vient toujours du serveur, c'est elle qui guide la synchronisation
create or replace function prive.dater() returns trigger language plpgsql set search_path = '' as
$$ begin new.maj := clock_timestamp(); return new; end $$;
drop trigger if exists dater on public.docs;
create trigger dater before insert or update on public.docs for each row execute function prive.dater();

revoke all on public.membres, public.cles, public.docs, public.invitations from anon, authenticated;
grant select on public.membres, public.cles, public.docs to authenticated;
grant insert, update on public.docs to authenticated;

drop policy if exists lire on public.membres;
create policy lire on public.membres for select to authenticated using ((select prive.est_membre()));
drop policy if exists lire on public.cles;
create policy lire on public.cles for select to authenticated using (uid = (select auth.uid()));
drop policy if exists lire on public.docs;
create policy lire on public.docs for select to authenticated
  using ((select prive.est_membre()) and (auteur = (select auth.uid()) or chemin like 'g/%'));
drop policy if exists ajouter on public.docs;
create policy ajouter on public.docs for insert to authenticated
  with check ((select prive.est_membre()) and auteur = (select auth.uid()));
drop policy if exists modifier on public.docs;
create policy modifier on public.docs for update to authenticated
  using ((select prive.est_membre()) and auteur = (select auth.uid()))
  with check (auteur = (select auth.uid()));

-- ---------- Invitations ----------
create or replace function prive.empreinte(t text) returns text
language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(coalesce(t, ''), 'UTF8')), 'hex') $$;

-- Sans invitation valable, impossible de créer un compte
create or replace function prive.verifier_inscription() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.invitations
    where jeton = prive.empreinte(new.raw_user_meta_data ->> 'jeton') and not utilisee and expire > now())
  then raise exception 'invitation_invalide'; end if;
  return new;
end $$;
drop trigger if exists carnet_inscription on auth.users;
create trigger carnet_inscription before insert on auth.users
  for each row execute function prive.verifier_inscription();

create or replace function public.lire_invitation(p_jeton text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('fondateur', fondateur, 'cle', cle) from public.invitations
  where jeton = prive.empreinte(p_jeton) and not utilisee and expire > now()
$$;

create or replace function public.rejoindre(p_jeton text, p_par_mdp text, p_par_secours text, p_preuve text, p_groupe text)
returns void language plpgsql security definer set search_path = '' as $$
declare i public.invitations;
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  select * into i from public.invitations where jeton = prive.empreinte(p_jeton) and not utilisee and expire > now() for update;
  if not found then raise exception 'invitation_invalide'; end if;
  insert into public.membres (uid, fondateur) values (auth.uid(), i.fondateur);
  insert into public.cles values (auth.uid(), p_par_mdp, p_par_secours, prive.empreinte(p_preuve), p_groupe);
  update public.invitations set utilisee = true, cle = null where jeton = i.jeton;
end $$;

create or replace function public.inviter(p_empreinte text, p_cle text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.est_fondateur() then raise exception 'reserve_au_fondateur'; end if;
  if p_empreinte !~ '^[0-9a-f]{64}$' or length(p_cle) > 500 then raise exception 'invalide'; end if;
  delete from public.invitations where cree_par = auth.uid() and (utilisee or expire < now());
  insert into public.invitations (jeton, cle, cree_par, expire) values (p_empreinte, p_cle, auth.uid(), now() + interval '7 days');
end $$;

create or replace function public.retirer(p_uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not prive.est_fondateur() or p_uid = auth.uid() then raise exception 'refuse'; end if;
  delete from auth.users where id = p_uid;
end $$;

-- ---------- Mot de passe et code de secours ----------
create or replace function prive.poser_mdp(p_uid uuid, p_mdp text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if length(p_mdp) < 40 or length(p_mdp) > 72 then raise exception 'invalide'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_mdp, extensions.gen_salt('bf', 10)), updated_at = now() where id = p_uid;
end $$;
revoke all on function prive.poser_mdp(uuid, text), prive.empreinte(text), prive.verifier_inscription(), prive.dater() from public;

create or replace function public.changer_mdp(p_mdp text, p_par_mdp text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  update public.cles set par_mdp = p_par_mdp where uid = auth.uid();
  if not found then raise exception 'inconnu'; end if;
  perform prive.poser_mdp(auth.uid(), p_mdp);
end $$;

create or replace function public.changer_secours(p_par_secours text, p_preuve text) returns void
language sql security definer set search_path = '' as $$
  update public.cles set par_secours = p_par_secours, preuve_secours = prive.empreinte(p_preuve) where uid = auth.uid()
$$;

-- Mot de passe oublié : le code de secours (160 bits, jamais envoyé) donne une preuve, vérifiée ici
create or replace function public.secours_lire(p_email text, p_preuve text) returns text
language sql stable security definer set search_path = '' as $$
  select c.par_secours from public.cles c join auth.users u on u.id = c.uid
  where u.email = lower(p_email) and c.preuve_secours = prive.empreinte(p_preuve)
$$;
create or replace function public.secours_changer(p_email text, p_preuve text, p_mdp text, p_par_mdp text) returns void
language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin
  select c.uid into u from public.cles c join auth.users a on a.id = c.uid
    where a.email = lower(p_email) and c.preuve_secours = prive.empreinte(p_preuve);
  if u is null then raise exception 'code_invalide'; end if;
  update public.cles set par_mdp = p_par_mdp where uid = u;
  perform prive.poser_mdp(u, p_mdp);
  delete from auth.sessions where user_id = u;
end $$;

revoke all on function public.lire_invitation(text), public.rejoindre(text, text, text, text, text), public.inviter(text, text),
  public.retirer(uuid), public.changer_mdp(text, text), public.changer_secours(text, text),
  public.secours_lire(text, text), public.secours_changer(text, text, text, text) from public, anon, authenticated;
grant execute on function public.lire_invitation(text), public.secours_lire(text, text), public.secours_changer(text, text, text, text) to anon, authenticated;
grant execute on function public.rejoindre(text, text, text, text, text), public.inviter(text, text), public.retirer(uuid),
  public.changer_mdp(text, text), public.changer_secours(text, text) to authenticated;

-- ---------- Images (chiffrées elles aussi) ----------
insert into storage.buckets (id, name, public, file_size_limit) values ('images', 'images', false, 3000000), ('corps', 'corps', false, 3000000)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "carnet lire images" on storage.objects;
create policy "carnet lire images" on storage.objects for select to authenticated
  using (bucket_id = 'images' and (select prive.est_membre()));
drop policy if exists "carnet lire corps" on storage.objects;
create policy "carnet lire corps" on storage.objects for select to authenticated
  using (bucket_id = 'corps' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "carnet ajouter" on storage.objects;
create policy "carnet ajouter" on storage.objects for insert to authenticated
  with check (bucket_id in ('images', 'corps') and (select prive.est_membre()) and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "carnet modifier" on storage.objects;
create policy "carnet modifier" on storage.objects for update to authenticated
  using (bucket_id in ('images', 'corps') and (select prive.est_membre()) and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "carnet supprimer" on storage.objects;
create policy "carnet supprimer" on storage.objects for delete to authenticated
  using (bucket_id in ('images', 'corps') and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------- Mises à jour en direct ----------
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'docs')
  then alter publication supabase_realtime add table public.docs; end if;
end $$;
