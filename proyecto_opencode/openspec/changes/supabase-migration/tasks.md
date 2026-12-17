# Tasks: Supabase Migration

## 1. Configuración y cliente Supabase

- [ ] 1.1 (`backend-dev`) Crear `scripts/supabase-client.js`: inicializar cliente Supabase con URL y ANON_KEY (leídos de `window.__SUPABASE_CONFIG__` o variables inyectadas); exportar `supabase` instance; verificar que carga sin errores en consola.
- [ ] 1.2 (`orchestrator`) Añadir en `index.html` script inline `window.__SUPABASE_CONFIG__ = { url: '...', anonKey: '...' }` antes de cargar módulos; cargar `@supabase/supabase-js` desde CDN ESM (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm`); verificar en Network tab que se descarga.

## 2. Autenticación (auth.js refactor)

- [ ] 2.1 (`backend-dev`) Refactor `scripts/auth.js`: eliminar `USERS_URL`, `AUTH_STORAGE_KEY`, fetch a `users.json`, localStorage auth; implementar `signUp(email, password)` usando `supabase.auth.signUp()` + trigger crea perfil en `public.users` con `role='user'`; implementar `signIn(email, password)` usando `supabase.auth.signInWithPassword()`; implementar `signOut()` usando `supabase.auth.signOut()`; implementar `checkAuth()` que lea `supabase.auth.getSession()` y `role` de `public.users` (cache en memoria + localStorage fallback); mantener evento `authchange`; verificar: signup crea usuario en Auth + tabla users, login inicia sesión, logout limpia.
- [ ] 2.2 (`backend-dev`) Añadir listener `supabase.auth.onAuthStateChange((event, session) => { ... })` en `auth.js` que actualice cache de role y dispare `authchange`; manejar eventos `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `USER_UPDATED`; verificar: recarga página mantiene sesión, login/logout actualiza navbar sin recarga.

## 3. API Contactos (api.js refactor)

- [ ] 3.1 (`backend-dev`) Refactor `scripts/api.js`: eliminar `CONTACTS_URL`, `ADMIN_CONTACTS_KEY`, fetch a `contacts.json`, localStorage contactos; implementar `fetchContacts()` → `supabase.from('contacts').select('*').order('date', {ascending: false})`; implementar `updateContactStatus(id, status)` → `supabase.from('contacts').update({status}).eq('id', id).select().single()`; implementar `createContact(data)` → `supabase.from('contacts').insert({...data, status: 'nuevo', date: new Date().toISOString()}).select().single()`; mapear errores Supabase a `error.status` (401, 403, 404, 500, 0); mantener `requireAdmin()` client-side; verificar: admin lee contactos, user/anon reciben 403, público inserta.

## 4. Frontend: Dashboard, Signup, Formulario

- [ ] 4.1 (`frontend-dev`) Actualizar `scripts/admin-dashboard.js`: usar nuevos `auth.js` y `api.js` (misma interfaz); `initAdminDashboard()` llama `checkAuth()` y `loadContacts()`; manejar `authchange` para login/logout automático; mantener estados carga/vacío/error, modal detalle, anti-XSS (`textContent`), navbar dinámico; verificar: admin ve dashboard con contactos Supabase, marcar leído persiste en BD.
- [ ] 4.2 (`frontend-dev`) Actualizar `scripts/contact-form.js`: usar `api.createContact()` (ahora Supabase); mantener validación cliente, toast, loading, limpieza; verificar: envío público inserta en Supabase, aparece en dashboard admin.
- [ ] 4.3 (`frontend-dev`) Actualizar `index.html`: añadir formulario **signup** (registro) en sección login de admin (`#admin-login`) o modal aparte; campos: email, password, confirm password; botón "Registrarse"; link "¿No tienes cuenta? Regístrate" en login; cargar supabase-js CDN ESM; inyectar `window.__SUPABASE_CONFIG__`; verificar visualmente: signup form funciona, crea usuario role='user', login automático.

## 5. Verificación y validación

- [ ] 5.1 (`security-qa`) Auditar RLS y seguridad: verificar políticas en Supabase dashboard (users: select own; contacts: insert anon, select/update admin); probar: admin lee/escribe contactos, user recibe 403 en select/update, anon recibe 403 en select/update pero 200 en insert; anti-XSS en renderizado (textContent); sin secretos en frontend (anon key es pública); emitir informe `docs/evidencias/security-qa/supabase-migration-report.md`.
- [ ] 5.2 (`orchestrator`) Ejecutar `openspec validate supabase-migration --strict` y revisar que todas las casillas de `tasks.md` estén marcadas; verificar validación sin errores.
- [ ] 5.3 (`git-release`) Commit y push rama `feature/supabase-migration`; preparar PR description.

## Workflow follow-up

- Archivar el cambio con `openspec archive supabase-migration` una vez completada la implementación y verificación.
- Actualizar documentación y evidencias del proyecto según corresponda.