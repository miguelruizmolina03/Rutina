-- Rutina · esquema de Supabase (fase 2).
-- Se ejecuta una vez en el SQL Editor del proyecto. Es idempotente: se puede volver a lanzar sin romper nada.
--
-- Modelo: los datos (personas, sesiones y series) pertenecen a un «espacio». Cada cuenta entra en un espacio
-- (crea uno o se une con su código) y es una persona de ese espacio: todos ven lo de todos y cada uno
-- solo cambia lo suyo.
-- Row Level Security en todas las tablas: solo los miembros del espacio leen y escriben sus filas.
-- Nada se borra de verdad: deleted_at marca el borrado para que llegue también al otro móvil.

-- ---------------------------------------------------------------- Espacios y miembros

create table if not exists public.spaces (
  id uuid primary key default gen_random_uuid(),
  join_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  created_at timestamptz not null default now()
);

create table if not exists public.space_members (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id)
);

create index if not exists space_members_user_idx on public.space_members (user_id);

-- ---------------------------------------------------------------- Datos

create table if not exists public.profiles (
  space_id uuid not null references public.spaces (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 24),
  color text not null,
  photo text,
  position int not null default 0 check (position between 0 and 9),
  server_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (space_id, id)
);

create table if not exists public.sessions (
  space_id uuid not null references public.spaces (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  profile_id text not null check (char_length(profile_id) between 1 and 64),
  day_id text not null check (char_length(day_id) between 1 and 64),
  date date not null,
  started_at timestamptz not null,
  finished_at timestamptz,
  source text not null check (source in ('app', 'legacy')),
  server_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (space_id, id)
);

create table if not exists public.set_logs (
  space_id uuid not null references public.spaces (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 64),
  session_id text not null check (char_length(session_id) between 1 and 64),
  exercise_id text not null check (char_length(exercise_id) between 1 and 64),
  variant_id text not null check (char_length(variant_id) between 1 and 64),
  ord int not null check (ord between 0 and 999),
  type text not null check (type in ('warmup', 'working')),
  kg numeric(5, 2) check (kg between 0 and 999 and mod(kg * 4, 1) = 0),
  reps int check (reps between 0 and 999),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  server_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (space_id, id)
);

-- Reacciones a los entrenos de los demás (💪🔥👏🏆😮). id = «sesión~persona~tipo»: una de cada tipo por persona.
create table if not exists public.reactions (
  space_id uuid not null references public.spaces (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 160),
  session_id text not null check (char_length(session_id) between 1 and 64),
  profile_id text not null check (char_length(profile_id) between 1 and 64),
  kind text not null check (kind in ('strong', 'fire', 'clap', 'trophy', 'wow')),
  created_at timestamptz not null,
  server_updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (space_id, id)
);

-- Colores y foto de perfil (añadidos después: también se aplican a tablas ya creadas).
-- La foto es la imagen ya recortada a 256 px que genera la app, en base64.
alter table public.profiles add column if not exists photo text;
alter table public.profiles drop constraint if exists profiles_color_check;
alter table public.profiles add constraint profiles_color_check check (color in (
  'lime', 'mint', 'teal', 'sky', 'blue', 'violet', 'pink', 'coral', 'orange', 'yellow', 'sand', 'stone',
  'copper', 'silver', 'gold', 'platinum', 'rose-gold', 'ocean', 'aurora', 'emerald', 'holo', 'obsidian', 'sunset', 'galaxy'
));
-- Marco alrededor de la foto (se desbloquean con logros, que calcula la app).
alter table public.profiles add column if not exists frame text;
alter table public.profiles drop constraint if exists profiles_frame_check;
alter table public.profiles add constraint profiles_frame_check check (frame is null or frame in (
  'ring', 'dotted', 'double', 'hex', 'gear', 'neon', 'shield', 'pixel', 'laurel', 'flames', 'crown', 'aurora', 'diamond', 'galaxy', 'holo'
));
alter table public.profiles drop constraint if exists profiles_photo_check;
alter table public.profiles add constraint profiles_photo_check check (
  photo is null or (char_length(photo) <= 150000 and photo ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$')
);

-- La sincronización pide «lo cambiado desde la última vez» por espacio.
create index if not exists profiles_sync_idx on public.profiles (space_id, server_updated_at);
create index if not exists sessions_sync_idx on public.sessions (space_id, server_updated_at);
create index if not exists set_logs_sync_idx on public.set_logs (space_id, server_updated_at);
create index if not exists reactions_sync_idx on public.reactions (space_id, server_updated_at);
-- Para las consultas del dashboard (fase 3).
create index if not exists sessions_profile_idx on public.sessions (space_id, profile_id, date);
create index if not exists set_logs_session_idx on public.set_logs (space_id, session_id);

-- La hora del servidor manda para saber qué ha cambiado: el reloj de cada móvil no es fiable.
create or replace function public.touch_server_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.server_updated_at := now();
  return new;
end $$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before insert or update on public.profiles
  for each row execute function public.touch_server_updated_at();
drop trigger if exists sessions_touch on public.sessions;
create trigger sessions_touch before insert or update on public.sessions
  for each row execute function public.touch_server_updated_at();
drop trigger if exists set_logs_touch on public.set_logs;
create trigger set_logs_touch before insert or update on public.set_logs
  for each row execute function public.touch_server_updated_at();
drop trigger if exists reactions_touch on public.reactions;
create trigger reactions_touch before insert or update on public.reactions
  for each row execute function public.touch_server_updated_at();

-- ---------------------------------------------------------------- Permisos

-- ¿Es la cuenta actual miembro del espacio? security definer para que las políticas no se llamen a sí mismas.
create or replace function public.is_space_member(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.space_members m where m.space_id = s and m.user_id = auth.uid());
$$;

alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.set_logs enable row level security;
alter table public.reactions enable row level security;

-- Sin acceso para visitantes sin cuenta. Las cuentas solo pueden leer, crear y modificar (no borrar):
-- espacios y miembros se crean únicamente con las funciones de abajo.
revoke all on public.spaces, public.space_members, public.profiles, public.sessions, public.set_logs, public.reactions from anon;
revoke all on public.spaces, public.space_members from authenticated;
grant select on public.spaces, public.space_members to authenticated;
revoke all on public.profiles, public.sessions, public.set_logs, public.reactions from authenticated;
grant select, insert, update on public.profiles, public.sessions, public.set_logs, public.reactions to authenticated;

drop policy if exists "miembros leen su espacio" on public.spaces;
create policy "miembros leen su espacio" on public.spaces
  for select to authenticated using (public.is_space_member(id));

drop policy if exists "miembros ven a los miembros" on public.space_members;
create policy "miembros ven a los miembros" on public.space_members
  for select to authenticated using (public.is_space_member(space_id));

-- ¿Es de la cuenta actual esta sesión? (para las series). security definer por la misma razón.
create or replace function public.owns_session(s uuid, sid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.sessions x
    where x.space_id = s and x.id = sid and x.profile_id = auth.uid()::text
  );
$$;

-- Cada cuenta es una persona del espacio (profiles.id = id de la cuenta).
-- Todos los miembros leen todo; cada uno solo crea y modifica lo suyo: su persona, sus sesiones y sus series.
do $$
declare t text;
begin
  foreach t in array array['profiles', 'sessions', 'set_logs', 'reactions'] loop
    execute format('drop policy if exists "miembros leen" on public.%I', t);
    execute format('create policy "miembros leen" on public.%I for select to authenticated using (public.is_space_member(space_id))', t);
    execute format('drop policy if exists "miembros crean" on public.%I', t);
    execute format('drop policy if exists "miembros modifican" on public.%I', t);
    execute format('drop policy if exists "cada uno crea lo suyo" on public.%I', t);
    execute format('drop policy if exists "cada uno modifica lo suyo" on public.%I', t);
  end loop;
end $$;

create policy "cada uno crea lo suyo" on public.profiles for insert to authenticated
  with check (public.is_space_member(space_id) and id = auth.uid()::text);
create policy "cada uno modifica lo suyo" on public.profiles for update to authenticated
  using (public.is_space_member(space_id) and id = auth.uid()::text)
  with check (public.is_space_member(space_id) and id = auth.uid()::text);

create policy "cada uno crea lo suyo" on public.sessions for insert to authenticated
  with check (public.is_space_member(space_id) and profile_id = auth.uid()::text);
create policy "cada uno modifica lo suyo" on public.sessions for update to authenticated
  using (public.is_space_member(space_id) and profile_id = auth.uid()::text)
  with check (public.is_space_member(space_id) and profile_id = auth.uid()::text);

create policy "cada uno crea lo suyo" on public.set_logs for insert to authenticated
  with check (public.is_space_member(space_id) and public.owns_session(space_id, session_id));
create policy "cada uno modifica lo suyo" on public.set_logs for update to authenticated
  using (public.is_space_member(space_id) and public.owns_session(space_id, session_id))
  with check (public.is_space_member(space_id) and public.owns_session(space_id, session_id));

-- Las reacciones: cada uno pone y quita las suyas (en entrenos de cualquiera del espacio).
create policy "cada uno crea lo suyo" on public.reactions for insert to authenticated
  with check (public.is_space_member(space_id) and profile_id = auth.uid()::text);
create policy "cada uno modifica lo suyo" on public.reactions for update to authenticated
  using (public.is_space_member(space_id) and profile_id = auth.uid()::text)
  with check (public.is_space_member(space_id) and profile_id = auth.uid()::text);

-- ---------------------------------------------------------------- Funciones que llama la app

-- La persona de una cuenta en un espacio: se crea con el nombre del email y el primer color libre,
-- o se recupera si estaba marcada como borrada. Solo la usan las funciones de abajo.
create or replace function public.ensure_profile(s uuid, u uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  nm text;
  col text;
  pos int;
begin
  -- «miguel.ruiz@…» → «Miguel». Cada uno puede cambiarlo luego en Ajustes.
  select left(nullif(initcap(regexp_replace(split_part(a.email, '@', 1), '[._+-].*$', '')), ''), 24) into nm
    from auth.users a where a.id = u;
  select c into col from unnest(array['lime', 'sky', 'coral', 'violet', 'orange', 'mint', 'pink', 'blue', 'yellow', 'teal', 'sand', 'stone']) with ordinality as l(c, n)
   where c not in (select p.color from public.profiles p where p.space_id = s and p.deleted_at is null and p.id <> u::text)
   order by n limit 1;
  select coalesce(min(g), 9) into pos from generate_series(0, 9) g
   where g not in (select p.position from public.profiles p where p.space_id = s and p.deleted_at is null and p.id <> u::text);
  insert into public.profiles (space_id, id, name, color, position)
    values (s, u::text, coalesce(nm, 'Persona'), coalesce(col, 'lime'), pos)
  on conflict (space_id, id) do update set deleted_at = null where public.profiles.deleted_at is not null;
end $$;

-- Espacio de la cuenta: el que ya tiene o uno nuevo. Siempre con su persona.
create or replace function public.create_space() returns uuid
language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  select m.space_id into s from public.space_members m where m.user_id = auth.uid() order by m.joined_at limit 1;
  if s is null then
    insert into public.spaces default values returning id into s;
    insert into public.space_members (space_id, user_id) values (s, auth.uid());
  end if;
  perform public.ensure_profile(s, auth.uid());
  return s;
end $$;

-- Unirse al espacio de la otra persona con su código. Una cuenta solo está en un espacio:
-- si ya estaba en otro, lo deja y su persona de allí se marca como borrada (sus entrenos siguen allí).
create or replace function public.join_space(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  select sp.id into s from public.spaces sp where sp.join_code = upper(trim(code));
  if s is null then raise exception 'Código no válido' using errcode = 'P0002'; end if;
  update public.profiles p set deleted_at = now()
   where p.id = auth.uid()::text and p.space_id <> s and p.deleted_at is null;
  delete from public.space_members m where m.user_id = auth.uid() and m.space_id <> s;
  insert into public.space_members (space_id, user_id) values (s, auth.uid()) on conflict do nothing;
  perform public.ensure_profile(s, auth.uid());
  return s;
end $$;

revoke all on function public.create_space() from public, anon;
revoke all on function public.join_space(text) from public, anon;
revoke all on function public.is_space_member(uuid) from public, anon;
revoke all on function public.owns_session(uuid, text) from public, anon;
revoke all on function public.ensure_profile(uuid, uuid) from public, anon, authenticated;
grant execute on function public.create_space() to authenticated;
grant execute on function public.join_space(text) to authenticated;
grant execute on function public.is_space_member(uuid) to authenticated;
grant execute on function public.owns_session(uuid, text) to authenticated;

-- ---------------------------------------------------------------- Personas = cuentas del espacio

-- Lo que no es de ningún miembro (personas de antes de este cambio, o de quien dejó el espacio)
-- se marca como borrado, con sus sesiones y series, para que desaparezca también de los móviles.
update public.set_logs x set deleted_at = now()
 where x.deleted_at is null and not exists (
   select 1 from public.sessions s join public.space_members m on m.space_id = s.space_id and m.user_id::text = s.profile_id
    where s.space_id = x.space_id and s.id = x.session_id);
update public.sessions s set deleted_at = now()
 where s.deleted_at is null and not exists (
   select 1 from public.space_members m where m.space_id = s.space_id and m.user_id::text = s.profile_id);
update public.reactions r set deleted_at = now()
 where r.deleted_at is null and not exists (
   select 1 from public.space_members m where m.space_id = r.space_id and m.user_id::text = r.profile_id);
update public.profiles p set deleted_at = now()
 where p.deleted_at is null and not exists (
   select 1 from public.space_members m where m.space_id = p.space_id and m.user_id::text = p.id);

-- Cada miembro tiene su persona.
do $$
declare m record;
begin
  for m in select space_id, user_id from public.space_members loop
    perform public.ensure_profile(m.space_id, m.user_id);
  end loop;
end $$;

