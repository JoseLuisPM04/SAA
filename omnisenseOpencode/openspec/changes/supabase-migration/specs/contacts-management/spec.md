# Spec Delta: contacts-management

## ADDED Requirements

### Requirement: Estructura de tabla contacts en Supabase
La tabla `public.contacts` DEBE tener la estructura: `id` (uuid, PK), `name` (text), `email` (text), `subject` (text), `message` (text), `date` (timestamptz), `status` (text, check: 'nuevo'|'leido'|'archivado'), `created_at` (timestamptz default now()).

#### Scenario: Tabla contacts existe con estructura correcta
- **WHEN** se inspecciona la tabla `public.contacts` en Supabase
- **THEN** tiene todas las columnas con tipos y constraints correctos

### Requirement: Envío de formulario público de contacto (anon insert)
El sistema DEBE permitir a usuarios anónimos (sin autenticar) insertar contactos mediante el formulario público. La operación DEBE usar la `anon key` de Supabase y respetar RLS `INSERT` policy.

#### Scenario: Visitante envía formulario de contacto válido
- **WHEN** un visitante completa nombre, email, asunto, mensaje y pulsa Enviar
- **THEN** se inserta fila en `public.contacts` con `status='nuevo'`, `date=now()`, retorna contacto creado, muestra toast éxito

#### Scenario: Visitante envía formulario con datos inválidos
- **WHEN** un visitante envía formulario con email inválido, campos vacíos o > límites
- **THEN** el sistema valida en cliente y muestra errores sin llamar a Supabase

### Requirement: Lectura de contactos solo para admin (RLS select)
El sistema DEBE permitir `SELECT` en `public.contacts` SOLO a usuarios autenticados con `role='admin'` en `public.users`. Usuarios con `role='user'` y anónimos DEBEN recibir error 403/401.

#### Scenario: Admin autenticado carga lista de contactos
- **WHEN** un usuario con `role='admin'` llama a `fetchContacts()`
- **THEN** retorna array de contactos ordenados por `date DESC`

#### Scenario: Usuario regular intenta leer contactos
- **WHEN** un usuario con `role='user'` llama a `fetchContacts()`
- **THEN** lanza error con `status=403` (RLS deniega select)

#### Scenario: Visitante anónimo intenta leer contactos
- **WHEN** un visitante sin sesión llama a `fetchContacts()`
- **THEN** lanza error con `status=401` o `403` (RLS deniega select)

### Requirement: Actualización de estado de contacto solo para admin (RLS update)
El sistema DEBE permitir `UPDATE` del campo `status` en `public.contacts` SOLO a usuarios autenticados con `role='admin'`.

#### Scenario: Admin marca contacto como leído
- **WHEN** un admin pulsa "Marcar como leído" en un contacto
- **THEN** se actualiza `status='leido'` en Supabase, tabla se refresca

#### Scenario: Admin archiva contacto
- **WHEN** un admin pulsa "Archivar" en un contacto
- **THEN** se actualiza `status='archivado'` en Supabase

#### Scenario: Usuario regular intenta actualizar estado
- **WHEN** un usuario con `role='user'` llama a `updateContactStatus()`
- **THEN** lanza error con `status=403` (RLS deniega update)

#### Scenario: Visitante anónimo intenta actualizar estado
- **WHEN** un visitante sin sesión llama a `updateContactStatus()`
- **THEN** lanza error con `status=401` o `403`