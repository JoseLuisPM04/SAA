-- OmniSense · Esquema mínimo para guardar los activos en Supabase
-- Ejecuta este script en el SQL Editor de tu proyecto de Supabase.
--
-- Variables que debe tener tu .env.local (cópialas de Supabase > Project Settings > API):
--   VITE_SUPABASE_URL=https://<proyecto>.supabase.co
--   VITE_SUPABASE_PUBLISHABLE_KEY=<publishable/anon key>
--
-- Nota sobre el registro: si en Authentication > Providers > Email tienes activada
-- la opción "Confirm email", el usuario deberá confirmar su correo antes de entrar.
-- La aplicación ya muestra un aviso en ese caso.

create table if not exists public.assets (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists assets_user_id_idx on public.assets (user_id);

alter table public.assets enable row level security;

drop policy if exists "assets_select_own" on public.assets;
drop policy if exists "assets_insert_own" on public.assets;
drop policy if exists "assets_update_own" on public.assets;
drop policy if exists "assets_delete_own" on public.assets;

create policy "assets_select_own"
  on public.assets for select
  using (auth.uid() = user_id);

create policy "assets_insert_own"
  on public.assets for insert
  with check (auth.uid() = user_id);

create policy "assets_update_own"
  on public.assets for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "assets_delete_own"
  on public.assets for delete
  using (auth.uid() = user_id);

-- Permisos a nivel de tabla (las políticas RLS no bastan por sí solas).
-- Sin estos GRANT, la API devuelve: "permission denied for table assets" (42501).
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.assets to authenticated;

-- Lectura pública del activo de vista previa para la landing (sin iniciar sesión).
-- Solo expone las filas cuyo data.preview sea true; el resto sigue protegido por user_id.
drop policy if exists "assets_select_preview" on public.assets;
create policy "assets_select_preview"
  on public.assets for select
  to anon, authenticated
  using ((data->>'preview') = 'true');

grant select on table public.assets to anon;

-- Mensajes del formulario de contacto.
-- Inserción pública (visitantes sin sesión); lectura reservada al panel de Supabase.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  company text,
  subject text,
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.contact_messages enable row level security;

drop policy if exists "contact_messages_insert_public" on public.contact_messages;

create policy "contact_messages_insert_public"
  on public.contact_messages for insert
  to anon, authenticated
  with check (true);

grant usage on schema public to anon;
grant insert on table public.contact_messages to anon, authenticated;

