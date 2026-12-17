# Diseño Técnico: Migración a Supabase

## Arquitectura general

```
┌─────────────────────────────────────────────────────────────────┐
│                      Navegador (Cliente)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  index.html  │  │ admin-dash   │  │  contact-form.js     │  │
│  │  (navbar,    │  │  board.js    │  │  (validación +       │  │
│  │   login,     │  │  (tabla,     │  │   supabase insert)   │  │
│  │   signup)    │  │   modal)     │  │                      │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                     │              │
│         ▼                 ▼                     ▼              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    scripts/supabase-client.js             │  │
│  │  import { createClient } from '@supabase/supabase-js'    │  │
│  │  export const supabase = createClient(URL, ANON_KEY)     │  │
│  └──────────────────────────────────────────────────────────┘  │
│         │                 │                     │              │
│         ▼                 ▼                     ▼              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  auth.js     │  │  api.js      │  │  (signup form)       │  │
│  │  (login,     │  │  (fetch,     │  │  (supabase.auth      │  │
│  │   signup,    │  │   update)    │  │   .signUp)           │  │
│  │   checkAuth, │  │              │  │                      │  │
│  │   logout)    │  │              │  │                      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼ HTTPS
┌─────────────────────────────────────────────────────────────────┐
│                         Supabase Backend                          │
│  ┌──────────────────┐  ┌────────────────────────────────────┐  │
│  │  Auth (GoTrue)   │  │  Postgres (public schema)          │  │
│  │  - signUp        │  │  ┌─────────┐  ┌─────────────────┐  │  │
│  │  - signIn        │  │  │ users   │  │ contacts        │  │  │
│  │  - signOut       │  │  ├─────────┤  ├─────────────────┤  │  │
│  │  - session       │  │  │ id (uuid│  │ id (uuid, PK)   │  │  │
│  │  - onAuthState   │  │  │ email   │  │ name, email     │  │  │
│  └──────────────────┘  │  │ role    │  │ subject, message│  │  │
│                        │  │created_at│  │ date, status    │  │  │
│                        │  └─────────┘  │ created_at      │  │  │
│                        │     ▲        └────────┬────────┘  │  │
│                        │     │                 │            │  │
│                        │     │ RLS Policies    │            │  │
│                        │     │                 ▼            │  │
│                        │     │  ┌────────────────────────┐  │  │
│                        │     │  │ users: SELECT own row  │  │  │
│                        │     │  │ contacts:              │  │  │
│                        │     │  │  - INSERT: anon allowed│  │  │
│                        │     │  │  - SELECT: role=admin  │  │  │
│                        │     │  │  - UPDATE: role=admin  │  │  │
│                        │     │  └────────────────────────┘  │  │
│                        └────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Archivos a crear/modificar

### 1. `scripts/supabase-client.js` (NUEVO)
```js
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://TU_PROJECT.supabase.co'; // Se inyecta via build o config
const SUPABASE_ANON_KEY = 'TU_ANON_KEY';              // Se inyecta via build o config

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

### 2. `scripts/auth.js` (REFACTOR completo)
- Eliminar fetch a `/data/users.json` y localStorage auth
- Usar `supabase.auth.signUp({email, password})` → inserta en `public.users` via trigger
- Usar `supabase.auth.signInWithPassword({email, password})`
- Usar `supabase.auth.signOut()`
- Usar `supabase.auth.onAuthStateChange((event, session) => { ... })` para sincronizar estado
- `checkAuth()` lee sesión actual + role de `public.users` (cache en memoria o localStorage)
- Disparar evento `authchange` en login/logout/cambio sesión

### 3. `scripts/api.js` (REFACTOR completo)
- Eliminar fetch a `/data/contacts.json` y localStorage `admin_contacts`
- `fetchContacts()` → `supabase.from('contacts').select('*').order('date', {ascending: false})`
- `updateContactStatus(id, status)` → `supabase.from('contacts').update({status}).eq('id', id)`
- `createContact(data)` → `supabase.from('contacts').insert({...data, status: 'nuevo', date: new Date().toISOString()})`
- Manejar errores Supabase → mapear a error.status (401, 403, 404, 500, 0)
- `requireAdmin()` → verificar `checkAuth().role === 'admin'` (defensa en profundidad client-side)

### 4. `scripts/admin-dashboard.js` (ACTUALIZAR)
- Usar nuevos `auth.js` y `api.js` (misma interfaz, distinta implementación)
- `initAdminDashboard()` → `checkAuth()` + cargar contactos
- Manejar `onAuthStateChange` para login/logout automático
- Mantener: estados carga/vacío/error, modal detalle, anti-XSS, navbar dinámico

### 5. `scripts/contact-form.js` (ACTUALIZAR)
- Usar `api.createContact()` (ahora llama a Supabase)
- Mantener validación cliente, toast, loading

### 6. `index.html` (ACTUALIZAR)
- Añadir formulario de **signup** (registro) en login de admin o sección aparte
- Cargar `@supabase/supabase-js` desde CDN (ESM)
- Variables de config Supabase (URL, ANON_KEY) inyectadas o en script inline

### 7. `styles.css` (ACTUALIZAR si necesario)
- Estilos para formulario signup
- Badges de estado existentes funcionan

## Base de datos (SQL para usuario - ya lo tiene, pero documentado)

```sql
-- Tabla users (perfil extendido de auth.users)
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz default now()
);

-- Trigger para crear perfil al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email, role)
  values (new.id, new.email, 'user');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- RLS users
alter table public.users enable row level security;
create policy "Users can read own profile" on public.users
  for select using (auth.uid() = id);

-- Tabla contacts
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  date timestamptz not null default now(),
  status text not null default 'nuevo' check (status in ('nuevo', 'leido', 'archivado')),
  created_at timestamptz default now()
);

-- RLS contacts
alter table public.contacts enable row level security;

-- Público PUEDE insertar (formulario contacto)
create policy "Public can insert contacts" on public.contacts
  for insert with check (true);

-- Solo admin PUEDE leer
create policy "Admins can read contacts" on public.contacts
  for select using (
    exists (
      select 1 from public.users
      where id = auth.uid() and role = 'admin'
    )
  );

-- Solo admin PUEDE actualizar
create policy "Admins can update contacts" on public.contacts
  for update using (
    exists (
      select 1 from public.users
      where id = auth.uid() and role = 'admin'
    )
  );
```

## Variables de entorno / Config

El usuario debe proporcionar:
- `VITE_SUPABASE_URL` (o `SUPABASE_URL`)
- `VITE_SUPABASE_ANON_KEY` (o `SUPABASE_ANON_KEY`)

Se inyectarán en build o se leerán desde `window.__SUPABASE_CONFIG__` en `index.html`.

## Flujo de datos

### Signup
```
Usuario rellena formulario → auth.signUp(email, pass)
  → Supabase Auth crea usuario en auth.users
  → Trigger crea fila en public.users (role='user')
  → Sesión iniciada automáticamente
  → authchange event → navbar actualizado
  → Redirige a inicio
```

### Login
```
Usuario rellena login → auth.signInWithPassword(email, pass)
  → Supabase valida credenciales
  → Sesión establecida (JWT en localStorage Supabase)
  → onAuthStateChange → fetch role de public.users
  → checkAuth() actualizado → authchange event
  → Si admin: navbar muestra botón, dashboard carga contactos
```

### Formulario público contacto
```
Visitante rellena formulario → api.createContact(data)
  → supabase.from('contacts').insert({...})
  → RLS policy "Public can insert" permite
  → Retorna contacto creado
  → Toast éxito, limpia formulario
```

### Admin dashboard
```
Admin navega a #admin-dashboard → checkAuth() role=admin
  → api.fetchContacts() → supabase.select() 
  → RLS policy "Admins can read" permite
  → Render tabla con textContent (anti-XSS)
  → Admin pulsa "Marcar como leído" → api.updateContactStatus()
  → supabase.update() → RLS policy "Admins can update" permite
  → Tabla y modal actualizados
```

## Seguridad

- **RLS en Postgres**: Única fuente de verdad para autorización
- **Client-side checkAuth()**: Defensa en profundidad (UX), no reemplaza RLS
- **Anti-XSS**: Mantenido `textContent` en todo renderizado
- **anon key**: Solo para insert contactos y auth (signup/login)
- **service_role key**: NUNCA en frontend

## Testing manual

1. **Signup**: Registrar `nuevo@test.com` / `pass123` → login automático → role='user' → sin botón admin
2. **Login admin**: `admin@colegiosanejemplo.edu` / `admin123` (cambiar role en Supabase dashboard) → botón admin visible → dashboard carga
3. **Contacto público**: Enviar formulario → aparece en Supabase table → admin lo ve
4. **RLS**: Login como user → intentar `fetchContacts()` en consola → 403
5. **Navbar**: Login/logout → botón aparece/desaparece sin recarga
6. **Anti-XSS**: `<script>alert(1)</script>` en nombre → se muestra como texto