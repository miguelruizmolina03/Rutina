-- Rutina · esquema de Supabase (fase 2).
-- Se ejecuta una vez en el SQL Editor del proyecto. Es idempotente: se puede volver a lanzar sin romper nada.
--
-- Modelo: los datos (personas, sesiones y series) pertenecen a un «espacio». Cada cuenta entra en un espacio
-- (crea uno o se une con su código), así dos cuentas comparten la misma rutina e historial.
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

-- Colores y foto de perfil (añadidos después: también se aplican a tablas ya creadas).
-- La foto es la imagen ya recortada a 256 px que genera la app, en base64.
alter table public.profiles add column if not exists photo text;
alter table public.profiles drop constraint if exists profiles_color_check;
alter table public.profiles add constraint profiles_color_check check (color in (
  'lime', 'mint', 'teal', 'sky', 'blue', 'violet', 'pink', 'coral', 'orange', 'yellow', 'sand', 'stone'
));
alter table public.profiles drop constraint if exists profiles_photo_check;
alter table public.profiles add constraint profiles_photo_check check (
  photo is null or (char_length(photo) <= 150000 and photo ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$')
);

-- La sincronización pide «lo cambiado desde la última vez» por espacio.
create index if not exists profiles_sync_idx on public.profiles (space_id, server_updated_at);
create index if not exists sessions_sync_idx on public.sessions (space_id, server_updated_at);
create index if not exists set_logs_sync_idx on public.set_logs (space_id, server_updated_at);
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

-- Sin acceso para visitantes sin cuenta. Las cuentas solo pueden leer, crear y modificar (no borrar):
-- espacios y miembros se crean únicamente con las funciones de abajo.
revoke all on public.spaces, public.space_members, public.profiles, public.sessions, public.set_logs from anon;
revoke all on public.spaces, public.space_members from authenticated;
grant select on public.spaces, public.space_members to authenticated;
revoke all on public.profiles, public.sessions, public.set_logs from authenticated;
grant select, insert, update on public.profiles, public.sessions, public.set_logs to authenticated;

drop policy if exists "miembros leen su espacio" on public.spaces;
create policy "miembros leen su espacio" on public.spaces
  for select to authenticated using (public.is_space_member(id));

drop policy if exists "miembros ven a los miembros" on public.space_members;
create policy "miembros ven a los miembros" on public.space_members
  for select to authenticated using (public.is_space_member(space_id));

do $$
declare t text;
begin
  foreach t in array array['profiles', 'sessions', 'set_logs'] loop
    execute format('drop policy if exists "miembros leen" on public.%I', t);
    execute format('create policy "miembros leen" on public.%I for select to authenticated using (public.is_space_member(space_id))', t);
    execute format('drop policy if exists "miembros crean" on public.%I', t);
    execute format('create policy "miembros crean" on public.%I for insert to authenticated with check (public.is_space_member(space_id))', t);
    execute format('drop policy if exists "miembros modifican" on public.%I', t);
    execute format('create policy "miembros modifican" on public.%I for update to authenticated using (public.is_space_member(space_id)) with check (public.is_space_member(space_id))', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- Funciones que llama la app

-- Espacio de la cuenta: el que ya tiene o uno nuevo.
create or replace function public.create_space() returns uuid
language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  select m.space_id into s from public.space_members m where m.user_id = auth.uid() order by m.joined_at limit 1;
  if s is not null then return s; end if;
  insert into public.spaces default values returning id into s;
  insert into public.space_members (space_id, user_id) values (s, auth.uid());
  return s;
end $$;

-- Unirse al espacio de la otra persona con su código. Una cuenta solo está en un espacio:
-- si ya estaba en otro, lo deja (sus datos siguen allí).
create or replace function public.join_space(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión'; end if;
  select sp.id into s from public.spaces sp where sp.join_code = upper(trim(code));
  if s is null then raise exception 'Código no válido' using errcode = 'P0002'; end if;
  delete from public.space_members m where m.user_id = auth.uid() and m.space_id <> s;
  insert into public.space_members (space_id, user_id) values (s, auth.uid()) on conflict do nothing;
  return s;
end $$;

revoke all on function public.create_space() from public, anon;
revoke all on function public.join_space(text) from public, anon;
revoke all on function public.is_space_member(uuid) from public, anon;
grant execute on function public.create_space() to authenticated;
grant execute on function public.join_space(text) to authenticated;
grant execute on function public.is_space_member(uuid) to authenticated;
