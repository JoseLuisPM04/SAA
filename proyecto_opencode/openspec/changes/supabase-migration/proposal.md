# Propuesta: Migración a Supabase

## Contexto
El proyecto actualmente usa una simulación client-side con `localStorage` y archivos JSON estáticos (`data/users.json`, `data/contacts.json`) para autenticación y gestión de contactos. El usuario ya tiene configurado Supabase con tablas y RLS, pero la integración en el frontend no funciona.

## Objetivo
Migrar toda la lógica de autenticación y datos a Supabase:
- **Auth**: Supabase Auth (email/password) con signup/login, guardando perfil en tabla `users` con `role` default `'user'`
- **Users**: Tabla `users` (id, email, role, created_at) con RLS
- **Contacts**: Tabla `contacts` (id, name, email, subject, message, date, status, created_at) con RLS
- **Admin dashboard**: Leer/escribir contactos vía Supabase client (solo admins)
- **Formulario público**: Insertar contactos vía Supabase (anon key, sin auth)

## Alcance
- Refactor `scripts/auth.js` → usar `supabase.auth.signInWithPassword`, `signUp`, `signOut`, `onAuthStateChange`
- Refactor `scripts/api.js` → usar `supabase.from('contacts').select/insert/update` con RLS
- Crear `scripts/supabase-client.js` → inicializar cliente Supabase
- Actualizar `scripts/admin-dashboard.js` → usar nueva API, manejar sesión Supabase
- Añadir formulario de **registro (signup)** en login de admin (o página aparte) para crear usuarios con role='user'
- Eliminar dependencia de `data/users.json`, `data/contacts.json`, `localStorage` para auth/contactos
- Mantener anti-XSS (`textContent`), estados carga/vacío/error, modal detalle, navbar dinámico

## Fuera de alcance
- Migración de datos históricos (el usuario los insertará manualmente en Supabase)
- Email confirmation / magic links (solo email/password)
- Recuperación de contraseña
- UI de gestión de usuarios (solo el admin cambia role manualmente en Supabase dashboard)

## Criterios de aceptación
1. **Signup**: Usuario se registra → se crea en `auth.users` + fila en `public.users` con `role='user'`
2. **Login**: Usuario hace login → sesión Supabase activa, `checkAuth()` retorna `{authenticated, role, userId}`
3. **Admin dashboard**: Solo usuarios con `role='admin'` en `public.users` pueden leer/escribir contactos
4. **Formulario público**: Usuario anónimo envía contacto → `insert` en `contacts` (RLS permite anon insert)
5. **RLS verificado**: User/no admin recibe 403 en `select/update` contacts; anon recibe 403 en `select/update`
6. **Navbar**: Botón admin aparece/desaparece según `role` en tiempo real (evento `authchange`)
7. **Anti-XSS**: Renderizado con `textContent` mantenido
8. **Estados**: Carga, vacío, error funcionando en dashboard