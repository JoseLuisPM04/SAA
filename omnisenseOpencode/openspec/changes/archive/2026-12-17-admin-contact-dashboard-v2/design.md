# Design: Admin Contact Dashboard v2

## Context

Ver `proposal.md` (Why y What Changes) y los tres specs delta en `specs/`. La aplicación actual es un sitio estático con Bootstrap 5.3.3 que usa:
- `data/contacts.json` como almacenamiento de contactos (array de objetos)
- `scripts/auth.js` con login simple de contraseña (`colegio2026`) y flag `isAdmin` en localStorage
- `scripts/api.js` que protege `fetchContacts()` verificando `checkAdminRole()`
- `scripts/admin-dashboard.js` que renderiza login, tabla, modal y estados carga/vacío/error
- `index.html` con navbar, secciones públicas y dashboard oculto (`#admin-dashboard`)

La implementación debe respetar la arquitectura actual (sin backend real, todo client-side con JSON estático simulando tablas) y las reglas de `AGENTS.md` (anti-XSS con `textContent`, estados de UI, accesibilidad).

## Goals / Non-Goals

**Goals:**
- Sustituir autenticación por tabla `users` (email + password hash + role) con login/logout y verificación de sesión/rol
- Estructurar `contacts` como tabla formal con formulario público de envío y lectura solo para `role === 'admin'`
- Añadir botón en navbar visible solo para admins autenticados
- Mantener compatibilidad: estados carga/vacío/error, anti-XSS (`textContent`), Bootstrap 5.3.3, accesibilidad

**Non-Goals:**
- Backend real, base de datos, JWT, sesiones servidor, hash de contraseñas real (simulado en client-side)
- Envío de emails, notificaciones, CRM, flujos de respuesta a contactos
- Registro de nuevos usuarios (solo usuarios predefinidos en `data/users.json`)

## Decisions

- **Almacenamiento simulado en JSON estático**: `data/users.json` y `data/contacts.json` actúan como "tablas". En producción serían BD real; aquí se leen vía `fetch` y `localStorage` simula persistencia de sesión y estado `leido`. Alternativa: IndexedDB, descartada por complejidad innecesaria en demo.
- **Autenticación client-side con verificación de rol**: `scripts/auth.js` exporta `login(email, password)`, `logout()`, `checkAuth()` → `{ authenticated, role, userId }`. Valida contra `users.json` (password en texto plano para demo; en producción hash + servidor). Alternativa: mantener flag `isAdmin`, descartada por no cumplir requisito de roles.
- **Protección de API por rol**: `scripts/api.js` expone `fetchContacts()`, `createContact()`, `updateContactStatus()` que llaman a `checkAuth()` y lanzan error 403 si `role !== 'admin'` (lectura/escritura admin) o si no autenticado. El formulario público usa `createContact()` sin autenticación (permite `status: 'nuevo'`).
- **Botón navbar condicional**: En `index.html` se añade `<li id="nav-admin" class="nav-item d-none">...</li>`. `scripts/admin-dashboard.js` (o nuevo `scripts/app.js`) llama a `checkAuth()` al cargar y muestra/oculta el botón según `role === 'admin'`. Alternativa: renderizar navbar dinámicamente, descartada por mantener HTML estático.
- **Formulario público de contacto**: Se añade en `#contacto` un `<form id="public-contact-form">` con campos nombre, email, asunto, mensaje. `scripts/contact-form.js` valida (required, email format), llama a `api.createContact()` y muestra toast de éxito/error. Alternativa: reutilizar dashboard, descartada por separación de responsabilidades.
- **Anti-XSS mantenido**: Todo renderizado usa `textContent` (ya implementado en `admin-dashboard.js`). Nuevos renderizados (formulario público, tabla contacts) siguen misma regla.
- **Estados de UI preservados**: Carga (spinner), vacío (inbox icon), error (alert + retry) se mantienen en dashboard. Formulario público añade loading en botón y toast Bootstrap.

## Risks / Trade-offs

- [Riesgo: Contraseñas en texto plano en JSON] → Mitigación: Documentar claramente que es demo; en producción usar hash (bcrypt/argon2) y validación en servidor.
- [Riesgo: localStorage no disponible (navegación privada)] → Mitigación: `auth.js` ya captura errores y retorna `false`/`null`; comportamiento consistente.
- [Riesgo: Desajuste entre `data/contacts.json` actual y nueva estructura] → Mitigación: Migrar campos (`nombre`→`name`, `asunto`→`subject`, `mensaje`→`message`, `fecha`→`date`, `estado`→`status`) y poblar con 5+ ejemplos realistas.
- [Riesgo: Botón navbar no se actualiza tras login/logout sin recarga] → Mitigación: `checkAuth()` expone evento `authchange` o función `updateNavVisibility()` llamada en `login()`, `logout()`, `initAdminDashboard()`.

## Migration Plan

1. `git-release` crea rama `feature/admin-contact-dashboard-v2` desde `main`.
2. `backend-dev`:
   - Crea `data/users.json` con 1 admin + 1 user (passwords en texto plano para demo)
   - Migra `data/contacts.json` a nueva estructura (`name`, `email`, `subject`, `message`, `date`, `status`) con 5+ ejemplos realistas
   - Actualiza `scripts/api.js`: `fetchContacts()` (solo admin), `createContact()` (público), `updateContactStatus()` (solo admin), todas usan `checkAuth()`
3. `frontend-dev`:
   - Actualiza `scripts/auth.js`: `login(email, password)`, `logout()`, `checkAuth()` → `{authenticated, role, userId}`, persiste en localStorage
   - Crea `scripts/contact-form.js`: valida y envía formulario público a `api.createContact()`
   - Actualiza `index.html`: añade formulario público en `#contacto`, botón navbar `#nav-admin` (oculto por defecto)
   - Actualiza `scripts/admin-dashboard.js`: usa nuevo `auth.js`, muestra/oculta botón navbar según `role`, login con email+password, mantiene estados UI y anti-XSS
4. `security-qa`:
   - Verifica control de acceso: admin ve botón y dashboard, user/no sesión no ve botón y recibe 403 en API
   - Verifica anti-XSS en renderizado de contactos (público y admin)
   - Valida escenarios de los 3 specs delta
5. `orchestrator`: `openspec validate admin-contact-dashboard-v2 --strict`, archiva cambio.